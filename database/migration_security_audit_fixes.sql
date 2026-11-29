-- ====================================================================================
-- CAMPUS MARKET UIDT — MIGRATION ADDITIVE DE REMÉDIATION AUDIT SÉCURITÉ (CM-01 à CM-07)
-- Fichier : database/migration_security_audit_fixes.sql
-- À exécuter dans le "SQL Editor" de Supabase (100% idempotent et rétrocompatible).
-- ====================================================================================
-- Couvre :
--   1. CM-07 : Suppression de l'exposition publique anonyme des PII sur `profiles`
--              (téléphone, chambre, email) + création de la vue publique `public_seller_profiles`
--              et de la RPC authentifiée `get_seller_contact` + retrait de `chambre` du classement public.
--   2. CM-03 : Éradication du mot de passe statique 'campus1234!' dans `admin_reset_seller_password`.
--   3. CM-01 : Déport côté serveur (RPC SECURITY DEFINER + audit_logs + immunité SuperAdmin)
--              des mutations critiques d'administration sur `profiles`.
-- ====================================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ------------------------------------------------------------------------------------
-- 1. CM-07 : VERROUILLAGE LECTURE ANONYME DE `public.profiles` & VUE PUBLIQUE SANS PII
-- ------------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Les profils sont visibles par tous" ON public.profiles;
DROP POLICY IF EXISTS "Profils visibles par les membres" ON public.profiles;
DROP POLICY IF EXISTS "Profils visibles par propriétaire et superadmin" ON public.profiles;

CREATE POLICY "Profils visibles par propriétaire et superadmin"
ON public.profiles FOR SELECT
TO authenticated
USING (
    auth.uid() = id
    OR public.is_super_admin(auth.uid())
);

-- Vue publique vitrine : ne contient AUCUNE donnée personnelle sensible (ni email, ni telephone, ni chambre)
DROP VIEW IF EXISTS public.public_seller_profiles;
CREATE VIEW public.public_seller_profiles
WITH (security_barrier = true)
AS
SELECT
    p.id,
    p.prenom,
    p.nom,
    p.shop_name,
    p.shop_category,
    p.avatar_url,
    COALESCE(p.logo_url, p.avatar_url) AS logo_url,
    COALESCE(p.is_open, TRUE) AS is_open,
    p.role,
    COALESCE(p.is_suspended, FALSE) AS is_suspended,
    p.pavillon,
    p.subscription_plan,
    p.subscription_status,
    p.pack_actuel,
    p.subscription_expires_at,
    p.trial_started_at,
    p.trial_ends_at,
    p.created_at
FROM public.profiles p
WHERE p.role IN ('vendeur', 'superadmin')
  AND COALESCE(p.is_suspended, FALSE) = FALSE;

REVOKE ALL ON public.public_seller_profiles FROM PUBLIC;
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated;

COMMENT ON VIEW public.public_seller_profiles IS
    'Vue vitrine publique des boutiques actives sans données sensibles (exclut email, telephone et chambre).';

-- RPC authentifiée pour obtenir uniquement le téléphone de contact d'un vendeur actif
CREATE OR REPLACE FUNCTION public.get_seller_contact(p_seller_id UUID)
RETURNS TABLE (
    seller_id UUID,
    shop_name TEXT,
    prenom TEXT,
    nom TEXT,
    telephone TEXT,
    pavillon TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentification requise pour consulter le contact du vendeur.';
    END IF;

    RETURN QUERY
    SELECT
        p.id AS seller_id,
        p.shop_name,
        p.prenom,
        p.nom,
        p.telephone,
        p.pavillon
    FROM public.profiles p
    WHERE p.id = p_seller_id
      AND p.role IN ('vendeur', 'superadmin')
      AND COALESCE(p.is_suspended, FALSE) = FALSE;
END;
$$;

REVOKE ALL ON FUNCTION public.get_seller_contact(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_seller_contact(UUID) TO authenticated;

-- Retrait de la colonne `chambre` de la RPC publique de classement des vendeurs
DROP FUNCTION IF EXISTS public.get_superadmin_seller_ranking();
CREATE FUNCTION public.get_superadmin_seller_ranking()
RETURNS TABLE (
    id UUID,
    rank BIGINT,
    shop_name TEXT,
    prenom TEXT,
    nom TEXT,
    avatar_url TEXT,
    logo_url TEXT,
    pavillon TEXT,
    is_open BOOLEAN,
    role TEXT,
    subscription_plan TEXT,
    delivered_count BIGINT,
    cancelled_by_seller_count BIGINT,
    active_products_count BIGINT,
    points BIGINT,
    tier_id TEXT,
    tier_name TEXT,
    tier_icon TEXT,
    tier_color TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH seller_metrics AS (
        SELECT
            p.id,
            COALESCE(NULLIF(p.shop_name, ''), 'Boutique ' || COALESCE(p.prenom, 'Marchand')) AS shop_name,
            p.prenom,
            p.nom,
            p.avatar_url,
            COALESCE(p.logo_url, p.avatar_url) AS logo_url,
            p.pavillon,
            COALESCE(p.is_open, TRUE) AS is_open,
            p.role,
            COALESCE(p.subscription_plan, 'starter') AS subscription_plan,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) AS delivered_count,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) AS cancelled_by_seller_count,
            COALESCE(COUNT(DISTINCT prod.id) FILTER (WHERE prod.is_active = TRUE), 0) AS active_products_count,
            GREATEST(0, (
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) * 10) -
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) * 5) +
                (CASE WHEN p.shop_name IS NOT NULL AND p.pavillon IS NOT NULL AND p.chambre IS NOT NULL THEN 5 ELSE 0 END) +
                (CASE WHEN COALESCE(p.is_open, TRUE) AND COUNT(DISTINCT prod.id) FILTER (WHERE prod.is_active = TRUE) > 0 THEN 5 ELSE 0 END)
            )) AS points
        FROM public.profiles p
        LEFT JOIN public.orders o ON o.seller_id = p.id
        LEFT JOIN public.products prod ON prod.seller_id = p.id
        WHERE p.role IN ('vendeur', 'superadmin')
          AND COALESCE(p.is_suspended, FALSE) = FALSE
          AND p.role NOT IN ('vendeur_desactive', 'suspendu')
        GROUP BY p.id, p.shop_name, p.prenom, p.nom, p.avatar_url, p.logo_url, p.pavillon, p.is_open, p.role, p.subscription_plan
    )
    SELECT
        sm.id,
        DENSE_RANK() OVER (ORDER BY sm.points DESC, sm.delivered_count DESC, sm.active_products_count DESC) AS rank,
        sm.shop_name,
        sm.prenom,
        sm.nom,
        sm.avatar_url,
        sm.logo_url,
        sm.pavillon,
        sm.is_open,
        sm.role,
        sm.subscription_plan,
        sm.delivered_count,
        sm.cancelled_by_seller_count,
        sm.active_products_count,
        sm.points,
        CASE
            WHEN sm.points >= 300 THEN 'diamant'
            WHEN sm.points >= 150 THEN 'or'
            WHEN sm.points >= 50 THEN 'argent'
            ELSE 'bronze'
        END AS tier_id,
        CASE
            WHEN sm.points >= 300 THEN 'Diamant'
            WHEN sm.points >= 150 THEN 'Or'
            WHEN sm.points >= 50 THEN 'Argent'
            ELSE 'Bronze'
        END AS tier_name,
        CASE
            WHEN sm.points >= 300 THEN '💎'
            WHEN sm.points >= 150 THEN '🥇'
            WHEN sm.points >= 50 THEN '🥈'
            ELSE '🥉'
        END AS tier_icon,
        CASE
            WHEN sm.points >= 300 THEN '#06b6d4'
            WHEN sm.points >= 150 THEN '#f59e0b'
            WHEN sm.points >= 50 THEN '#64748b'
            ELSE '#c2410c'
        END AS tier_color
    FROM seller_metrics sm
    ORDER BY rank ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_superadmin_seller_ranking() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_superadmin_seller_ranking() TO anon, authenticated;

-- ------------------------------------------------------------------------------------
-- 2. CM-03 : ÉRADICATION DU MOT DE PASSE STATIQUE DANS `admin_reset_seller_password`
-- ------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_reset_seller_password(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    caller_id UUID;
    target_role TEXT;
    random_secret TEXT;
BEGIN
    caller_id := auth.uid();

    IF NOT public.is_super_admin(caller_id) THEN
        RAISE EXCEPTION 'Action non autorisée. Seul un Super Administrateur peut réinitialiser ce mot de passe.';
    END IF;

    SELECT role INTO target_role FROM public.profiles WHERE id = target_user_id;
    IF target_role IS NULL THEN
        RAISE EXCEPTION 'Compte utilisateur introuvable.';
    END IF;

    IF target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action non autorisée : Un compte SuperAdmin ne peut pas être réinitialisé via cette interface.';
    END IF;

    -- Génération d'un secret aléatoire unique (zéro mot de passe fixe en base)
    random_secret := encode(extensions.gen_random_bytes(18), 'base64');

    UPDATE auth.users
    SET
        encrypted_password = extensions.crypt(random_secret, extensions.gen_salt('bf', 10)),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        updated_at = NOW()
    WHERE id = target_user_id;

    UPDATE public.profiles
    SET must_change_password = TRUE
    WHERE id = target_user_id;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_reset_seller_password(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_reset_seller_password(UUID) TO authenticated;

-- ------------------------------------------------------------------------------------
-- 3. CM-01 : RPC SÉCURISÉES CÔTÉ SERVEUR POUR LES MUTATIONS ADMIN SUR `profiles`
-- ------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_update_user_role(
    p_target_user_id UUID,
    p_new_role TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_row public.profiles;
BEGIN
    IF NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    IF p_new_role NOT IN ('acheteur', 'vendeur_pending', 'vendeur', 'vendeur_desactive', 'suspendu') THEN
        RAISE EXCEPTION 'Rôle invalide ou nomination SuperAdmin interdite depuis l''application web.';
    END IF;

    SELECT role INTO v_target_role FROM public.profiles WHERE id = p_target_user_id;
    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil cible introuvable.';
    END IF;
    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action non autorisée : Immunité mutuelle des comptes SuperAdmin.';
    END IF;

    UPDATE public.profiles
    SET
        role = p_new_role,
        is_open = CASE WHEN p_new_role IN ('acheteur', 'vendeur_desactive', 'suspendu') THEN FALSE ELSE is_open END,
        is_suspended = CASE WHEN p_new_role IN ('vendeur_desactive', 'suspendu') THEN TRUE ELSE FALSE END
    WHERE id = p_target_user_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (v_caller, 'ADMIN_UPDATE_USER_ROLE', 'profiles', p_target_user_id::TEXT, jsonb_build_object('new_role', p_new_role));
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_user_role(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_user_role(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_seller_suspension(
    p_seller_id UUID,
    p_suspend BOOLEAN DEFAULT TRUE
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_row public.profiles;
BEGIN
    IF NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    SELECT role INTO v_target_role FROM public.profiles WHERE id = p_seller_id;
    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil vendeur introuvable.';
    END IF;
    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action non autorisée : Les comptes SuperAdmin ne peuvent pas être suspendus.';
    END IF;

    UPDATE public.profiles
    SET
        is_suspended = COALESCE(p_suspend, TRUE),
        role = CASE WHEN COALESCE(p_suspend, TRUE) THEN 'vendeur_desactive' ELSE 'vendeur' END,
        is_open = NOT COALESCE(p_suspend, TRUE)
    WHERE id = p_seller_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (v_caller, CASE WHEN COALESCE(p_suspend, TRUE) THEN 'ADMIN_SUSPEND_SELLER' ELSE 'ADMIN_REACTIVATE_SELLER' END, 'profiles', p_seller_id::TEXT, '{}'::jsonb);
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_seller_suspension(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_seller_suspension(UUID, BOOLEAN) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_grant_trial_extension(
    p_seller_id UUID,
    p_extra_days INT DEFAULT 7
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_days INT := GREATEST(1, LEAST(COALESCE(p_extra_days, 7), 90));
    v_row public.profiles;
BEGIN
    IF NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    SELECT role INTO v_target_role FROM public.profiles WHERE id = p_seller_id;
    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil vendeur introuvable.';
    END IF;
    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action sans objet sur un compte SuperAdmin.';
    END IF;

    UPDATE public.profiles
    SET
        subscription_status = 'trial',
        trial_ends_at = NOW() + make_interval(days => v_days),
        is_open = TRUE
    WHERE id = p_seller_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (v_caller, 'ADMIN_GRANT_TRIAL_EXTENSION', 'profiles', p_seller_id::TEXT, jsonb_build_object('extra_days', v_days));
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_grant_trial_extension(UUID, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_grant_trial_extension(UUID, INT) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_activate_subscription(
    p_seller_id UUID,
    p_plan TEXT DEFAULT 'starter',
    p_duration_days INT DEFAULT 30,
    p_max_products INT DEFAULT 5
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_plan TEXT := CASE WHEN p_plan IN ('pro', 'starter') THEN p_plan ELSE 'starter' END;
    v_days INT := GREATEST(1, LEAST(COALESCE(p_duration_days, 30), 365));
    v_max INT := CASE WHEN v_plan = 'pro' THEN 10 ELSE GREATEST(1, LEAST(COALESCE(p_max_products, 5), 20)) END;
    v_row public.profiles;
BEGIN
    IF NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    SELECT role INTO v_target_role FROM public.profiles WHERE id = p_seller_id;
    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil vendeur introuvable.';
    END IF;
    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action sans objet sur un compte SuperAdmin.';
    END IF;

    UPDATE public.profiles
    SET
        subscription_status = 'active',
        subscription_plan = v_plan,
        pack_actuel = v_plan,
        max_products = v_max,
        subscription_expires_at = NOW() + make_interval(days => v_days),
        last_payment_date = NOW(),
        last_payment_id = 'manual_admin',
        is_open = TRUE,
        is_suspended = FALSE
    WHERE id = p_seller_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (v_caller, 'ADMIN_ACTIVATE_SUBSCRIPTION', 'profiles', p_seller_id::TEXT, jsonb_build_object('plan', v_plan, 'duration_days', v_days));
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_activate_subscription(UUID, TEXT, INT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_activate_subscription(UUID, TEXT, INT, INT) TO authenticated;

NOTIFY pgrst, 'reload config';
