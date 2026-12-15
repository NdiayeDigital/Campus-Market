-- ====================================================================================
-- Campus Market — Migration Additive : Module Dons & Solidarité Amicale (V1)
-- Fichier : database/migration_amicale_donations_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement additif et idempotent (aucun DROP TABLE ni perte de données).
-- 2. Seules les amicales vérifiées (partners.is_verified = TRUE) ou le SuperAdmin
--    peuvent créer une campagne de don (`campus_donations`).
-- 3. Paiement direct Amicale <-> Donateur (Wave / OM) : le donateur déclare sa
--    promesse (`donation_pledges` en `pending`), l'amicale la confirme, et les
--    statistiques agrégées sont exposées via RPC sans jamais exposer les numéros.
-- ====================================================================================

-- 1. Table `campus_donations` (Campagnes de solidarité et projets d'amicales)
CREATE TABLE IF NOT EXISTS public.campus_donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    partner_id UUID NOT NULL REFERENCES public.partners(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'social' CHECK (category IN ('social', 'logement', 'academique', 'evenement', 'autre')),
    banner_url TEXT DEFAULT '',
    goal_amount_fcfa INTEGER DEFAULT 0 CHECK (goal_amount_fcfa >= 0),
    contact_name TEXT DEFAULT '',
    contact_whatsapp TEXT DEFAULT '',
    payment_wave_phone TEXT DEFAULT '',
    payment_om_phone TEXT DEFAULT '',
    payment_instructions TEXT DEFAULT '',
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
    ends_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_campus_donations_status ON public.campus_donations(status);
CREATE INDEX IF NOT EXISTS idx_campus_donations_partner_id ON public.campus_donations(partner_id);

-- 2. Table `donation_pledges` (Promesses & déclarations de dons)
CREATE TABLE IF NOT EXISTS public.donation_pledges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_id UUID NOT NULL REFERENCES public.campus_donations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reference TEXT NOT NULL,
    donor_name TEXT NOT NULL,
    donor_phone TEXT NOT NULL,
    amount_fcfa INTEGER NOT NULL CHECK (amount_fcfa > 0),
    is_anonymous BOOLEAN DEFAULT FALSE,
    payment_method TEXT DEFAULT 'wave' CHECK (payment_method IN ('wave', 'om', 'cash', 'autre')),
    message TEXT DEFAULT '',
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_donation_pledges_donation_id ON public.donation_pledges(donation_id);
CREATE INDEX IF NOT EXISTS idx_donation_pledges_status ON public.donation_pledges(status);

-- 3. RPC publique sécurisée : totaux confirmés par campagne sans exposer les téléphones
CREATE OR REPLACE FUNCTION public.get_campus_donation_stats()
RETURNS TABLE (
    donation_id UUID,
    confirmed_amount_fcfa BIGINT,
    confirmed_count BIGINT,
    pending_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        dp.donation_id,
        COALESCE(SUM(CASE WHEN dp.status = 'confirmed' THEN dp.amount_fcfa ELSE 0 END), 0)::BIGINT AS confirmed_amount_fcfa,
        COUNT(*) FILTER (WHERE dp.status = 'confirmed')::BIGINT AS confirmed_count,
        COUNT(*) FILTER (WHERE dp.status = 'pending')::BIGINT AS pending_count
    FROM public.donation_pledges dp
    JOIN public.campus_donations cd ON cd.id = dp.donation_id
    WHERE cd.status IN ('active', 'completed')
    GROUP BY dp.donation_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_campus_donation_stats() TO anon, authenticated;

-- 4. RPC publique sécurisée : derniers donateurs confirmés (respecte is_anonymous, sans téléphone)
CREATE OR REPLACE FUNCTION public.get_public_donation_donors(p_donation_id UUID)
RETURNS TABLE (
    display_name TEXT,
    amount_fcfa INTEGER,
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        CASE WHEN dp.is_anonymous THEN 'Donateur anonyme' ELSE dp.donor_name END AS display_name,
        dp.amount_fcfa,
        dp.message,
        dp.created_at
    FROM public.donation_pledges dp
    JOIN public.campus_donations cd ON cd.id = dp.donation_id
    WHERE dp.donation_id = p_donation_id
      AND dp.status = 'confirmed'
      AND cd.status IN ('active', 'completed')
    ORDER BY dp.created_at DESC
    LIMIT 12;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_donation_donors(UUID) TO anon, authenticated;

-- 5. Activation RLS
ALTER TABLE public.campus_donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donation_pledges ENABLE ROW LEVEL SECURITY;

-- --- Politiques `campus_donations` ---
DROP POLICY IF EXISTS "Public Read Active Donations" ON public.campus_donations;
CREATE POLICY "Public Read Active Donations"
ON public.campus_donations FOR SELECT
USING (
    status IN ('active', 'completed')
    OR public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

DROP POLICY IF EXISTS "Verified Amicale And SuperAdmin Insert Donations" ON public.campus_donations;
CREATE POLICY "Verified Amicale And SuperAdmin Insert Donations"
ON public.campus_donations FOR INSERT
TO authenticated
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR (
        partner_id IS NOT NULL
        AND partner_id = public.current_user_amicale_partner_id()
        AND EXISTS (
            SELECT 1 FROM public.partners p
            WHERE p.id = partner_id
              AND p.is_verified = TRUE
        )
    )
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Update Donations" ON public.campus_donations;
CREATE POLICY "Amicale And SuperAdmin Update Donations"
ON public.campus_donations FOR UPDATE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
)
WITH CHECK (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Delete Donations" ON public.campus_donations;
CREATE POLICY "Amicale And SuperAdmin Delete Donations"
ON public.campus_donations FOR DELETE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR (partner_id IS NOT NULL AND partner_id = public.current_user_amicale_partner_id())
);

-- --- Politiques `donation_pledges` ---
DROP POLICY IF EXISTS "Authorized Read Donation Pledges" ON public.donation_pledges;
CREATE POLICY "Authorized Read Donation Pledges"
ON public.donation_pledges FOR SELECT
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR user_id = auth.uid()
    OR EXISTS (
        SELECT 1 FROM public.campus_donations cd
        WHERE cd.id = donation_pledges.donation_id
          AND cd.partner_id = public.current_user_amicale_partner_id()
    )
);

DROP POLICY IF EXISTS "Public Submit Donation Pledge" ON public.donation_pledges;
CREATE POLICY "Public Submit Donation Pledge"
ON public.donation_pledges FOR INSERT
TO anon, authenticated
WITH CHECK (
    status = 'pending'
    AND amount_fcfa > 0
    AND EXISTS (
        SELECT 1 FROM public.campus_donations cd
        WHERE cd.id = donation_pledges.donation_id
          AND cd.status = 'active'
    )
);

DROP POLICY IF EXISTS "Amicale And SuperAdmin Manage Donation Pledges" ON public.donation_pledges;
CREATE POLICY "Amicale And SuperAdmin Manage Donation Pledges"
ON public.donation_pledges FOR UPDATE
TO authenticated
USING (
    public.is_super_admin(auth.uid())
    OR EXISTS (
        SELECT 1 FROM public.campus_donations cd
        WHERE cd.id = donation_pledges.donation_id
          AND cd.partner_id = public.current_user_amicale_partner_id()
    )
);

-- 6. Activation Realtime (idempotente)
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.campus_donations;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.donation_pledges;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
END $$;
