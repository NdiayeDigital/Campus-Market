-- ====================================================================================
-- CAMPUS MARKET — MIGRATION ADDITIVE : CORRECTIF CLASSEMENT & PRIX BARRÉ PRODUITS
-- Fichier : database/migration_fix_ranking_and_products_v1.sql
-- ====================================================================================
-- 100% idempotent et rétrocompatible (production campusmarket-uidt.com) :
-- 1. Ajoute les colonnes manquantes sur profiles (logo_url, is_suspended) et products (old_price).
-- 2. Met à jour la RPC SECURITY DEFINER get_superadmin_seller_ranking() sans erreur SQL 42703.
-- ====================================================================================

-- 1. Colonnes additives manquantes sur public.profiles (Classement & Modération)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN DEFAULT false;

-- 2. Colonne additive manquante sur public.products (Prix barré / Promotion)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS old_price NUMERIC;

-- 3. Mise à jour tolérante de get_superadmin_seller_ranking() (fallback logo_url -> avatar_url)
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
) LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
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
            p.chambre,
            COALESCE(p.is_open, true) AS is_open,
            p.role,
            COALESCE(p.subscription_plan, 'starter') AS subscription_plan,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) AS delivered_count,
            COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) AS cancelled_by_seller_count,
            COALESCE(COUNT(DISTINCT prod.id) FILTER (WHERE COALESCE(prod.is_active, true) = true AND prod.stock <> 0), 0) AS active_products_count,
            -- Calcul méritocratique strict des points (+10 livrée, -5 annulation vendeur, +5 profil, +5 boutique active)
            GREATEST(0, (
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered'), 0) * 10) -
                (COALESCE(COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'cancelled' AND o.cancelled_by = 'seller'), 0) * 5) +
                (CASE WHEN NULLIF(TRIM(COALESCE(p.shop_name, '')), '') IS NOT NULL
                           AND NULLIF(TRIM(COALESCE(p.pavillon, '')), '') IS NOT NULL
                           AND NULLIF(TRIM(COALESCE(p.chambre, '')), '') IS NOT NULL THEN 5 ELSE 0 END) +
                (CASE WHEN COALESCE(p.is_open, true)
                           AND COUNT(DISTINCT prod.id) FILTER (WHERE COALESCE(prod.is_active, true) = true AND prod.stock <> 0) > 0 THEN 5 ELSE 0 END)
            )) AS points
        FROM public.profiles p
        LEFT JOIN public.orders o ON o.seller_id = p.id
        LEFT JOIN public.products prod ON prod.seller_id = p.id
        WHERE p.role IN ('vendeur', 'superadmin')
          AND COALESCE(p.is_suspended, false) = false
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

GRANT EXECUTE ON FUNCTION public.get_superadmin_seller_ranking() TO anon, authenticated;

COMMENT ON FUNCTION public.get_superadmin_seller_ranking() IS 'Autorité de calcul officielle du classement des vendeurs Campus Market UIDT (compatible avec avatar_url et logo_url).';

NOTIFY pgrst, 'reload config';
