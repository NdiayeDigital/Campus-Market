-- ====================================================================================
-- Campus Market — Migration Additive : Amicales, Logements & Événements Campus (V1)
-- Fichier : database/migration_amicales_and_events_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement additif et idempotent (aucun DROP TABLE ni perte de données).
-- 2. Ajoute le rôle dédié `amicale` (ni acheteur, ni vendeur) dans `profiles` + `partner_id`.
-- 3. Crée `amicale_housings`, `campus_events` et `event_registrations` avec RLS strict :
--    - Étudiant : soumission de logement en `pending` (validation Admin requise).
--    - Amicale connectée : publication directe pour son propre `partner_id`.
--    - SuperAdmin : supervision et modération totale en temps réel.
--    - Données personnelles des inscrits protégées (non exposées publiquement).
-- ====================================================================================

-- 0. S'assurer que `public.partners(id)` possède une contrainte UNIQUE ou PRIMARY KEY (requis pour les FK)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
        WHERE c.conrelid = 'public.partners'::regclass
          AND c.contype IN ('p', 'u')
          AND a.attname = 'id'
    ) THEN
        ALTER TABLE public.partners ADD CONSTRAINT partners_id_unique UNIQUE (id);
    END IF;
END $$;

-- 1. Extension idempotente de `profiles` (rôle `amicale` + lien `partner_id`)
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_partner_id ON public.profiles(partner_id);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
    ) THEN
        ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
    END IF;

    ALTER TABLE public.profiles
        ADD CONSTRAINT profiles_role_check
        CHECK (role IN (
            'acheteur',
            'vendeur_pending',
            'vendeur',
            'vendeur_desactive',
            'amicale',
            'amicale_suspendue',
            'suspendu',
            'superadmin'
        ));
END $$;

-- 2. Extension idempotente de `partners` pour les fiches Amicales
ALTER TABLE public.partners
    ADD COLUMN IF NOT EXISTS region_or_ufr TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS wave_phone TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS om_phone TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS bureau_location TEXT DEFAULT '';

-- 3. Helper RLS : retourne le `partner_id` de l'amicale connectée (ou NULL)
CREATE OR REPLACE FUNCTION public.current_user_amicale_partner_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT p.partner_id
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'amicale'
      AND p.partner_id IS NOT NULL
    LIMIT 1;
$$;

-- 4. Table `amicale_housings` (Maisons d'amicales, chambres, colocations)
CREATE TABLE IF NOT EXISTS public.amicale_housings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
    submitted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    amicale_name TEXT DEFAULT '',
    title TEXT NOT NULL,
    neighborhood TEXT NOT NULL,
    housing_type TEXT DEFAULT 'maison_amicale' CHECK (housing_type IN ('maison_amicale', 'chambre', 'colocation', 'autre')),
    price_fcfa INTEGER DEFAULT 0 CHECK (price_fcfa >= 0),
    available_spots INTEGER DEFAULT 1 CHECK (available_spots >= 0),
    description TEXT DEFAULT '',
    contact_name TEXT DEFAULT '',
    contact_phone TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'available', 'full', 'paused', 'rejected')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_amicale_housings_status ON public.amicale_housings(status);
CREATE INDEX IF NOT EXISTS idx_amicale_housings_partner_id ON public.amicale_housings(partner_id);

-- 5. Table `campus_events` (Événements Campus & Billetterie directe)
CREATE TABLE IF NOT EXISTS public.campus_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID REFERENCES public.partners(id) ON DELETE SET NULL,
    submitted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    organizer_name TEXT DEFAULT '',
    title TEXT NOT NULL,
    category TEXT DEFAULT 'autre' CHECK (category IN ('tournoi', 'soiree', 'conference', 'sortie', 'culture', 'autre')),
    description TEXT DEFAULT '',
    banner_url TEXT DEFAULT '',
    location TEXT NOT NULL,
    starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
    price_fcfa INTEGER DEFAULT 0 CHECK (price_fcfa >= 0),
    max_capacity INTEGER DEFAULT 0 CHECK (max_capacity >= 0),
    contact_name TEXT DEFAULT '',
    contact_whatsapp TEXT DEFAULT '',
    payment_wave_phone TEXT DEFAULT '',
    payment_om_phone TEXT DEFAULT '',
    payment_instructions TEXT DEFAULT '',
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_campus_events_status_starts ON public.campus_events(status, starts_at);
CREATE INDEX IF NOT EXISTS idx_campus_events_partner_id ON public.campus_events(partner_id);

-- 6. Table `event_registrations` (Inscriptions & Pré-réservations)
CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.campus_events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reference TEXT NOT NULL,
    student_name TEXT NOT NULL,
    student_phone TEXT NOT NULL,
    pavilion_or_address TEXT DEFAULT '',
    status TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'pending_payment', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id ON public.event_registrations(event_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_unique_phone_active
    ON public.event_registrations(event_id, student_phone)
    WHERE status <> 'cancelled';

-- 7. RPC publique sécurisée : compteurs d'inscrits sans exposer les téléphones
CREATE OR REPLACE FUNCTION public.get_campus_event_registration_counts()
RETURNS TABLE (event_id UUID, active_count BIGINT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT er.event_id, COUNT(*)::BIGINT AS active_count
    FROM public.event_registrations er
    JOIN public.campus_events ce ON ce.id = er.event_id
    WHERE er.status IN ('confirmed', 'pending_payment')
      AND ce.status = 'approved'
    GROUP BY er.event_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_campus_event_registration_counts() TO anon, authenticated;

-- 8. Activation RLS
ALTER TABLE public.amicale_housings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- --- Politiques `partners` (mise à jour des coordonnées par l'Amicale propriétaire) ---
DROP POLICY IF EXISTS "Amicale Update Own Partner" ON public.partners;
CREATE POLICY "Amicale Update Own Partner"
ON public.partners FOR UPDATE
TO authenticated
USING (id = public.current_user_amicale_partner_id())
WITH CHECK (id = public.current_user_amicale_partner_id());

-- --- Politiques `amicale_housings` ---
DROP POLICY IF EXISTS "Public Read Published Housings" ON public.amicale_housings;
CREATE POLICY "Public Read Published Housings"
ON public.amicale_housings FOR SELECT
USING (
    status IN ('available', 'full')
    OR public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
    OR (submitted_by IS NOT NULL AND submitted_by = auth.uid())
);

DROP POLICY IF EXISTS "Student Submit Pending Housing" ON public.amicale_housings;
CREATE POLICY "Student Submit Pending Housing"
ON public.amicale_housings FOR INSERT
TO anon, authenticated
WITH CHECK (
    (
        status = 'pending'
        AND partner_id IS NULL
        AND housing_type IN ('chambre', 'colocation', 'autre')
    )
    OR public.is_super_admin(auth.uid())
    OR (
        partner_id IS NOT NULL
        AND partner_id = public.current_user_amicale_partner_id()
        AND status IN ('available', 'full', 'paused')
    )
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Update Housings" ON public.amicale_housings;
CREATE POLICY "Amicale And SuperAdmin Update Housings"
ON public.amicale_housings FOR UPDATE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
)
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Delete Housings" ON public.amicale_housings;
CREATE POLICY "Amicale And SuperAdmin Delete Housings"
ON public.amicale_housings FOR DELETE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

-- --- Politiques `campus_events` ---
DROP POLICY IF EXISTS "Public Read Approved Events" ON public.campus_events;
CREATE POLICY "Public Read Approved Events"
ON public.campus_events FOR SELECT
USING (
    status = 'approved'
    OR public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
    OR (submitted_by IS NOT NULL AND submitted_by = auth.uid())
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Insert Events" ON public.campus_events;
CREATE POLICY "Amicale And SuperAdmin Insert Events"
ON public.campus_events FOR INSERT
TO authenticated
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR (
        partner_id IS NOT NULL
        AND partner_id = public.current_user_amicale_partner_id()
        AND status IN ('approved', 'pending')
    )
    OR status = 'pending'
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Update Events" ON public.campus_events;
CREATE POLICY "Amicale And SuperAdmin Update Events"
ON public.campus_events FOR UPDATE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
)
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Delete Events" ON public.campus_events;
CREATE POLICY "Amicale And SuperAdmin Delete Events"
ON public.campus_events FOR DELETE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

-- --- Politiques `event_registrations` ---
DROP POLICY IF EXISTS "Authorized Read Event Registrations" ON public.event_registrations;
CREATE POLICY "Authorized Read Event Registrations"
ON public.event_registrations FOR SELECT
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR user_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM public.campus_events ce
        WHERE ce.id = event_registrations.event_id
          AND ce.partner_id IS NOT NULL
          AND ce.partner_id = public.current_user_amicale_partner_id()
    )
);

DROP POLICY IF EXISTS "Public Register To Approved Event" ON public.event_registrations;
CREATE POLICY "Public Register To Approved Event"
ON public.event_registrations FOR INSERT
TO anon, authenticated
WITH CHECK (
    status IN ('confirmed', 'pending_payment')
    AND EXISTS (
        SELECT 1 FROM public.campus_events ce
        WHERE ce.id = event_registrations.event_id
          AND ce.status = 'approved'
    )
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Manage Registrations" ON public.event_registrations;
CREATE POLICY "Amicale And SuperAdmin Manage Registrations"
ON public.event_registrations FOR UPDATE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.campus_events ce
        WHERE ce.id = event_registrations.event_id
          AND ce.partner_id IS NOT NULL
          AND ce.partner_id = public.current_user_amicale_partner_id()
    )
);

-- 9. Activation Realtime (idempotente) pour supervision SuperAdmin & Amicales
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.amicale_housings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.campus_events;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.event_registrations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
END $$;
