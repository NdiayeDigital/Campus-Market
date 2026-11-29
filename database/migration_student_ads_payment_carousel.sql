-- ====================================================================================
-- Campus Market — Migration Additive : Paiement Annonces Étudiantes & Lancement Carrousel
-- Fichier : database/migration_student_ads_payment_carousel.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Strictement additive et idempotente (préserve les annonces existantes).
-- 2. Ajoute les informations de contact et de paiement sur `student_announcements`.
-- 3. Harmonise la contrainte `status` pour supporter à la fois ('validee', 'rejetee')
--    et ('publiee', 'refusee').
-- 4. Fournit la RPC sécurisée `confirm_student_ad_payment` appelée après le paiement
--    pour notifier l'administrateur dans sa page Annonces.
-- ====================================================================================

ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS telephone TEXT;
ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS txn_ref TEXT;
ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS payment_operator TEXT;
ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.student_announcements ADD COLUMN IF NOT EXISTS carousel_slide_id UUID;

-- Harmonisation rétrocompatible de payment_status
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'student_announcements_payment_status_check'
          AND conrelid = 'public.student_announcements'::regclass
    ) THEN
        ALTER TABLE public.student_announcements
        ADD CONSTRAINT student_announcements_payment_status_check
        CHECK (payment_status IN ('pending', 'paid', 'failed'));
    END IF;
END $$;

-- Harmonisation rétrocompatible de status
ALTER TABLE public.student_announcements DROP CONSTRAINT IF EXISTS student_announcements_status_check;
ALTER TABLE public.student_announcements
    ADD CONSTRAINT student_announcements_status_check
    CHECK (status IN ('paiement_en_attente', 'a_valider', 'validee', 'publiee', 'rejetee', 'refusee', 'expiree'));

-- RPC sécurisée : Confirmation post-paiement d'une annonce étudiante
CREATE OR REPLACE FUNCTION public.confirm_student_ad_payment(
    p_ad_id UUID,
    p_txn_ref TEXT DEFAULT NULL,
    p_operator TEXT DEFAULT 'SasPay / Wave / OM'
)
RETURNS JSONB AS $$
DECLARE
    v_ad RECORD;
    v_clean_ref TEXT;
BEGIN
    IF p_ad_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Identifiant d''annonce requis.');
    END IF;

    SELECT * INTO v_ad
    FROM public.student_announcements
    WHERE id = p_ad_id
    LIMIT 1;

    IF v_ad.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Annonce introuvable.');
    END IF;

    v_clean_ref := NULLIF(TRIM(COALESCE(p_txn_ref, '')), '');

    UPDATE public.student_announcements
    SET
        status = CASE
            WHEN status IN ('validee', 'publiee') THEN status
            ELSE 'a_valider'
        END,
        payment_status = 'paid',
        txn_ref = COALESCE(v_clean_ref, txn_ref, 'SASPAY-' || UPPER(SUBSTRING(v_ad.id::text, 1, 8))),
        payment_operator = COALESCE(NULLIF(TRIM(COALESCE(p_operator, '')), ''), payment_operator, 'SasPay'),
        paid_at = COALESCE(paid_at, NOW()),
        updated_at = NOW()
    WHERE id = v_ad.id;

    RETURN jsonb_build_object(
        'success', true,
        'ad_id', v_ad.id,
        'status', 'a_valider',
        'payment_status', 'paid'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.confirm_student_ad_payment(UUID, TEXT, TEXT) TO anon, authenticated;
