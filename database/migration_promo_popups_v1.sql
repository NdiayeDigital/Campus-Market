-- ====================================================================================
-- Campus Market — Migration Additive : Pop-ups Spotlight / Nouveautés (V1)
-- Fichier : database/migration_promo_popups_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement additif et idempotent (aucun DROP TABLE ni perte de données).
-- 2. Lecture publique uniquement des pop-ups actives et dans leur fenêtre de dates.
-- 3. Création / modification / suppression réservées au rôle 'superadmin'.
-- ====================================================================================

CREATE TABLE IF NOT EXISTS public.promo_popups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    eyebrow TEXT DEFAULT 'NOUVEAU SUR CAMPUS MARKET',
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    bullets JSONB DEFAULT '[]'::jsonb,
    cta_label TEXT DEFAULT 'Découvrir',
    cta_url TEXT DEFAULT '/',
    secondary_label TEXT DEFAULT 'Plus tard',
    image_url TEXT DEFAULT '',
    artwork_variant TEXT DEFAULT 'poster-fan' CHECK (artwork_variant IN ('poster-fan', 'image')),
    audience TEXT DEFAULT 'all' CHECK (audience IN ('all', 'authenticated', 'sellers', 'buyers')),
    is_active BOOLEAN DEFAULT TRUE,
    priority INTEGER DEFAULT 10,
    starts_at TIMESTAMP WITH TIME ZONE,
    ends_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_promo_popups_active_priority
    ON public.promo_popups (is_active, priority DESC, created_at DESC);

ALTER TABLE public.promo_popups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public Read Active Promo Popups" ON public.promo_popups;
CREATE POLICY "Public Read Active Promo Popups"
ON public.promo_popups FOR SELECT
USING (
    is_active = TRUE
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now())
);

DROP POLICY IF EXISTS "SuperAdmin Manage Promo Popups" ON public.promo_popups;
CREATE POLICY "SuperAdmin Manage Promo Popups"
ON public.promo_popups FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.role = 'superadmin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.role = 'superadmin'
    )
);

-- Exemple par défaut : mise en avant du Studio d'affiches WhatsApp + QR code
INSERT INTO public.promo_popups (
    slug,
    eyebrow,
    title,
    description,
    bullets,
    cta_label,
    cta_url,
    secondary_label,
    artwork_variant,
    audience,
    is_active,
    priority
)
VALUES (
    'poster-studio-v1',
    'NOUVEAU SUR CAMPUS MARKET',
    'Tes produits, en affiches',
    'Publie un article ou ouvre ta boutique : son affiche WhatsApp + QR code est prête en un tap.',
    '["6 thèmes créés pour l''UIDT", "Prêt pour ton statut WhatsApp (9:16)", "QR code direct vers ta fiche produit"]'::jsonb,
    'Créer une affiche',
    '/seller',
    'Plus tard',
    'poster-fan',
    'all',
    TRUE,
    100
)
ON CONFLICT (slug) DO NOTHING;
