-- ====================================================================================
-- Campus Market — Migration Additive P0 : Correctifs RPC Admin & Classement + Sécurité
-- Fichier : database/migration_audit_fixes_p0_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Strictement additif, idempotent (relançable sans erreur) et rétrocompatible.
-- 2. Aucun compte superadmin modifié ni supprimé (gouvernance SQL Editor uniquement).
-- 3. Durcissement des droits EXECUTE sur SECURITY DEFINER (REVOKE PUBLIC explicite).
-- 4. Protection PII : la chambre des vendeurs n'est plus exposée aux appels publics.
-- ====================================================================================

-- 1. Colonnes additives de compatibilité (évite les erreurs HTTP 400 / SQL 42703)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT FALSE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS old_price NUMERIC;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS is_same_room BOOLEAN DEFAULT FALSE;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS cancelled_by TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_status_price ON public.orders (status, price);
CREATE INDEX IF NOT EXISTS idx_orders_same_room ON public.orders (is_same_room);

-- 2. RPC Stats Admin V2 (corrige le HTTP 404 dans Vue d'ensemble)
CREATE OR REPLACE FUNCTION public.get_admin_global_stats_v2()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
DECLARE
    caller_id UUID := auth.uid();
    is_admin BOOLEAN;
    stats_result JSONB;
BEGIN
    IF caller_id IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT (role = 'superadmin') INTO is_admin
    FROM public.profiles
    WHERE id = caller_id;

    IF is_admin IS NOT TRUE THEN
        RAISE EXCEPTION 'Action non autorisée. Réservé aux Super Administrateurs.';
    END IF;

    SELECT jsonb_build_object(
        'total_count', COUNT(*),
        'total_amount', COALESCE(SUM(price), 0),
        'delivered_count', COUNT(*) FILTER (WHERE status = 'delivered'),
        'delivered_amount', COALESCE(SUM(price) FILTER (WHERE status = 'delivered'), 0),
        'undelivered_count', COUNT(*) FILTER (WHERE status IN ('pending', 'confirmed', 'processing', 'shipped')),
        'undelivered_amount', COALESCE(SUM(price) FILTER (WHERE status IN ('pending', 'confirmed', 'processing', 'shipped')), 0),
        'pending_count', COUNT(*) FILTER (WHERE status = 'pending'),
        'pending_amount', COALESCE(SUM(price) FILTER (WHERE status = 'pending'), 0),
        'confirmed_count', COUNT(*) FILTER (WHERE status = 'confirmed'),
        'confirmed_amount', COALESCE(SUM(price) FILTER (WHERE status = 'confirmed'), 0),
        'processing_count', COUNT(*) FILTER (WHERE status = 'processing'),
        'processing_amount', COALESCE(SUM(price) FILTER (WHERE status = 'processing'), 0),
        'shipped_count', COUNT(*) FILTER (WHERE status = 'shipped'),
        'shipped_amount', COALESCE(SUM(price) FILTER (WHERE status = 'shipped'), 0),
        'cancelled_count', COUNT(*) FILTER (WHERE status = 'cancelled'),
        'cancelled_amount', COALESCE(SUM(price) FILTER (WHERE status = 'cancelled'), 0),
        'cancellation_rate', CASE
            WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE status = 'cancelled')::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
            ELSE 0
        END,
        'delivery_rate', CASE
            WHEN COUNT(*) > 0 THEN ROUND((COUNT(*) FILTER (WHERE status = 'delivered')::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
            ELSE 0
        END,
        'same_room_count', COUNT(*) FILTER (WHERE is_same_room IS TRUE)
    ) INTO stats_result
    FROM public.orders;

    RETURN stats_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_global_stats_v2() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_global_stats_v2() TO authenticated, service_role;

COMMENT ON FUNCTION public.get_admin_global_stats_v2() IS 'Agrégation serveur des statistiques commandes réservée aux Super Administrateurs.';

-- 3. RPC Classement Vendeurs (corrige le HTTP 400 + masque chambre aux non-SuperAdmins)
-- DROP requis pour éviter 42P13 si la signature RETURNS TABLE précédente diffère en prod
DROP FUNCTION IF EXISTS public.get_superadmin_seller_ranking();
CREATE OR REPLACE FUNCTION public.get_superadmin_seller_ranking()
RETURNS TABLE (
    id UUID,
    rank BIGINT,
    shop_name TEXT,
    prenom TEXT,
    nom TEXT,
    avatar_url TEXT,
    logo_url TEXT,
    pavillon TEXT,
    chambre TEXT,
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
SET search_path = public, auth
AS $$
DECLARE
    caller_id UUID := auth.uid();
    caller_is_admin BOOLEAN := FALSE;
BEGIN
    IF caller_id IS NOT NULL THEN
        SELECT COALESCE(p.role = 'superadmin', FALSE) INTO caller_is_admin
        FROM public.profiles p
        WHERE p.id = caller_id;
    END IF;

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
            CASE WHEN caller_is_admin THEN p.chambre ELSE NULL::TEXT END AS chambre,
            COALESCE(p.is_open, TRUE) AS is_open,
            p.role,
            COALESCE(p.subscription_plan, 'starter') AS subscription_plan,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) AS delivered_count,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) AS cancelled_by_seller_count,
            COALESCE(COUNT(DISTINCT prod.id) FILTER (WHERE COALESCE(prod.is_active, TRUE) = TRUE AND COALESCE(prod.stock, 1) <> 0), 0) AS active_products_count,
            GREATEST(0, (
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) * 10) -
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) * 5) +
                (CASE WHEN NULLIF(TRIM(COALESCE(p.shop_name, '')), '') IS NOT NULL
                           AND NULLIF(TRIM(COALESCE(p.pavillon, '')), '') IS NOT NULL
                           AND NULLIF(TRIM(COALESCE(p.chambre, '')), '') IS NOT NULL THEN 5 ELSE 0 END) +
                (CASE WHEN COALESCE(p.is_open, TRUE)
                           AND COUNT(DISTINCT prod.id) FILTER (WHERE COALESCE(prod.is_active, TRUE) = TRUE AND COALESCE(prod.stock, 1) <> 0) > 0 THEN 5 ELSE 0 END)
            )) AS points
        FROM public.profiles p
        LEFT JOIN public.orders o ON o.seller_id = p.id
        LEFT JOIN public.products prod ON prod.seller_id = p.id
        WHERE p.role IN ('vendeur', 'superadmin')
          AND COALESCE(p.is_suspended, FALSE) = FALSE
          AND p.role NOT IN ('vendeur_desactive', 'suspendu')
        GROUP BY p.id, p.shop_name, p.prenom, p.nom, p.avatar_url, p.logo_url, p.pavillon, p.chambre, p.is_open, p.role, p.subscription_plan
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
        sm.chambre,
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
    ORDER BY rank ASC, sm.points DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_superadmin_seller_ranking() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_superadmin_seller_ranking() TO anon, authenticated;

COMMENT ON FUNCTION public.get_superadmin_seller_ranking() IS 'Classement officiel vendeurs (chambre masquée hors SuperAdmin, colonnes additives tolérantes).';

-- 4. Rechargement immédiat du cache schéma PostgREST
NOTIFY pgrst, 'reload config';

-- ====================================================================================
-- REQUÊTES DE DIAGNOSTIC (LECTURE SEULE) — À lancer séparément dans le SQL Editor :
--
-- -- A. Doublons / comptes de test / rôle amicale :
-- SELECT id, prenom, nom, email, role, shop_name, is_suspended, created_at
-- FROM public.profiles
-- WHERE role = 'superadmin'
--    OR email IN ('a@univ-thies.sn', 'ae-ufrset@univ-thies.sn')
--    OR LOWER(COALESCE(shop_name, '')) LIKE '%test%'
-- ORDER BY role, created_at;
--
-- -- B. Avis de test / spam :
-- SELECT id, seller_id, rating, comment, created_at
-- FROM public.reviews
-- WHERE LOWER(COALESCE(comment, '')) LIKE '%test%' OR LENGTH(TRIM(COALESCE(comment, ''))) < 8
-- ORDER BY created_at DESC;
--
-- -- C. Produits à prix barré inversé ou sans image :
-- SELECT id, title, category, price, old_price, image_url, stock
-- FROM public.products
-- WHERE (old_price IS NOT NULL AND old_price <= price)
--    OR image_url IS NULL OR TRIM(image_url) = ''
-- ORDER BY created_at DESC;
--
-- -- D. Références de commandes dupliquées :
-- SELECT reference, COUNT(*) AS nb
-- FROM public.orders
-- GROUP BY reference
-- HAVING COUNT(*) > 1;
--
-- -- E. Vérifier la table des visites journalières :
-- SELECT * FROM public.daily_site_visits ORDER BY visit_date DESC LIMIT 14;
-- ====================================================================================
