-- ====================================================================================
-- CAMPUS MARKET — MIGRATION ADDITIVE DE DURCISSEMENT RLS & WEB PUSH
-- Fichier : database/migration_security_hardening_rls_and_push.sql
-- Objectif :
--   1. Supprimer les politiques RLS permissives USING (true) / WITH CHECK (true)
--      sur push_subscriptions et seller_push_subscriptions (exposition des clés p256dh/auth).
--   2. Restreindre SELECT / UPDATE / DELETE aux seuls propriétaires authentifiés et SuperAdmin.
--   3. Fournir une RPC SECURITY DEFINER `upsert_push_subscription` permettant aux visiteurs
--      et vendeurs d'enregistrer leur terminal sans jamais lire les abonnements d'autrui.
-- ====================================================================================

-- 1. Durcissement RLS sur public.push_subscriptions
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enregistrement public des abonnements push" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Mise à jour des abonnements push" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Suppression des abonnements push" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Lecture des abonnements push" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Push subscriptions strict owner select" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Push subscriptions strict owner insert" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Push subscriptions strict owner update" ON public.push_subscriptions;
DROP POLICY IF EXISTS "Push subscriptions strict owner delete" ON public.push_subscriptions;

CREATE POLICY "Push subscriptions strict owner select"
    ON public.push_subscriptions FOR SELECT
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.is_super_admin(auth.uid())
    );

CREATE POLICY "Push subscriptions strict owner insert"
    ON public.push_subscriptions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Push subscriptions strict owner update"
    ON public.push_subscriptions FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Push subscriptions strict owner delete"
    ON public.push_subscriptions FOR DELETE
    TO authenticated
    USING (
        auth.uid() = user_id
        OR public.is_super_admin(auth.uid())
    );

-- 2. Durcissement RLS sur public.seller_push_subscriptions
ALTER TABLE public.seller_push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Les vendeurs peuvent enregistrer leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Les vendeurs peuvent mettre à jour leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Les vendeurs peuvent supprimer leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Lecture des abonnements push pour envoi de notification" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Seller push strict owner select" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Seller push strict owner insert" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Seller push strict owner update" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Seller push strict owner delete" ON public.seller_push_subscriptions;

CREATE POLICY "Seller push strict owner select"
    ON public.seller_push_subscriptions FOR SELECT
    TO authenticated
    USING (
        auth.uid() = seller_id
        OR public.is_super_admin(auth.uid())
    );

CREATE POLICY "Seller push strict owner insert"
    ON public.seller_push_subscriptions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Seller push strict owner update"
    ON public.seller_push_subscriptions FOR UPDATE
    TO authenticated
    USING (auth.uid() = seller_id)
    WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Seller push strict owner delete"
    ON public.seller_push_subscriptions FOR DELETE
    TO authenticated
    USING (
        auth.uid() = seller_id
        OR public.is_super_admin(auth.uid())
    );

-- 3. RPC sécurisée d'enregistrement d'abonnement push (anonyme ou connecté)
CREATE OR REPLACE FUNCTION public.upsert_push_subscription(
    p_endpoint TEXT,
    p_p256dh TEXT,
    p_auth TEXT,
    p_role TEXT DEFAULT 'visitor',
    p_user_agent TEXT DEFAULT 'Inconnu'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_uid UUID;
    v_role TEXT := 'visitor';
    v_profile_role TEXT;
BEGIN
    IF NULLIF(TRIM(COALESCE(p_endpoint, '')), '') IS NULL
       OR NULLIF(TRIM(COALESCE(p_p256dh, '')), '') IS NULL
       OR NULLIF(TRIM(COALESCE(p_auth, '')), '') IS NULL THEN
        RAISE EXCEPTION 'Données de souscription Web Push incomplètes.';
    END IF;

    v_uid := auth.uid();

    IF v_uid IS NOT NULL THEN
        SELECT role INTO v_profile_role FROM public.profiles WHERE id = v_uid;
        IF v_profile_role IN ('acheteur', 'vendeur', 'superadmin') THEN
            v_role := v_profile_role;
        ELSIF p_role = 'acheteur' THEN
            v_role := 'acheteur';
        END IF;
    ELSE
        -- Un visiteur anonyme ne peut jamais s'attribuer un rôle privilégié
        v_role := 'visitor';
    END IF;

    INSERT INTO public.push_subscriptions (
        user_id,
        role,
        endpoint,
        p256dh,
        auth,
        user_agent,
        updated_at
    )
    VALUES (
        v_uid,
        v_role,
        TRIM(p_endpoint),
        TRIM(p_p256dh),
        TRIM(p_auth),
        LEFT(COALESCE(p_user_agent, 'Inconnu'), 300),
        NOW()
    )
    ON CONFLICT (endpoint) DO UPDATE
    SET user_id = COALESCE(EXCLUDED.user_id, public.push_subscriptions.user_id),
        role = EXCLUDED.role,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth,
        user_agent = EXCLUDED.user_agent,
        updated_at = NOW();

    IF v_uid IS NOT NULL AND v_role IN ('vendeur', 'superadmin') THEN
        INSERT INTO public.seller_push_subscriptions (
            seller_id,
            endpoint,
            p256dh,
            auth,
            user_agent,
            updated_at
        )
        VALUES (
            v_uid,
            TRIM(p_endpoint),
            TRIM(p_p256dh),
            TRIM(p_auth),
            LEFT(COALESCE(p_user_agent, 'Inconnu'), 300),
            NOW()
        )
        ON CONFLICT (endpoint) DO UPDATE
        SET seller_id = EXCLUDED.seller_id,
            p256dh = EXCLUDED.p256dh,
            auth = EXCLUDED.auth,
            user_agent = EXCLUDED.user_agent,
            updated_at = NOW();
    END IF;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_push_subscription(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_push_subscription(TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
