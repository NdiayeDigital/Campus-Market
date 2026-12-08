-- ====================================================================================
-- Campus Market — Migration Additive : Compte Acheteur Facultatif & Contact Vendeur
-- Fichier : database/migration_optional_buyer_auth_orders.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible et idempotent (exécutable sur staging & prod).
-- 2. Le compte acheteur devient facultatif pour passer commande :
--    - Un acheteur invité (anon) peut insérer une commande uniquement avec `buyer_id IS NULL`.
--    - Un acheteur connecté (authenticated) reste contraint à `auth.uid() = buyer_id`.
-- 3. `get_seller_contact(p_seller_id)` devient accessible aux invités (`anon, authenticated`)
--    tout en restant ciblée sur un vendeur actif/non-suspendu par UUID (anti-scraping CM-07),
--    et sans jamais exposer `email` ni `chambre`.
-- 4. `track_order_secure` retourne également `seller_shop_name` pour le suivi invité.
-- ====================================================================================

-- 1. Politique d'insertion sur `public.orders` (invités + connectés)
DROP POLICY IF EXISTS "Les acheteurs créent des commandes" ON public.orders;

CREATE POLICY "Les acheteurs créent des commandes"
ON public.orders FOR INSERT
TO anon, authenticated
WITH CHECK (
    (auth.uid() IS NULL AND buyer_id IS NULL)
    OR (auth.uid() IS NOT NULL AND auth.uid() = buyer_id)
);

-- 2. RPC ciblée `get_seller_contact` accessible aux acheteurs sans compte (nom boutique + téléphone)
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
    IF p_seller_id IS NULL THEN
        RETURN;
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
GRANT EXECUTE ON FUNCTION public.get_seller_contact(UUID) TO anon, authenticated;

-- 3. Enrichissement de `track_order_secure` avec `seller_shop_name` pour les commandes invitées
DROP FUNCTION IF EXISTS public.track_order_secure(TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.track_order_secure(p_reference TEXT, p_phone TEXT DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    reference TEXT,
    buyer_name TEXT,
    buyer_phone TEXT,
    delivery_address TEXT,
    status TEXT,
    price NUMERIC,
    quantity INTEGER,
    delivery_fee NUMERIC,
    payment_method TEXT,
    payment_status TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    product_id UUID,
    product_title TEXT,
    product_image TEXT,
    seller_id UUID,
    seller_name TEXT,
    seller_phone TEXT,
    seller_shop_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    clean_phone TEXT;
    clean_ref TEXT;
BEGIN
    clean_ref := TRIM(COALESCE(p_reference, ''));
    clean_phone := REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g');

    RETURN QUERY
    SELECT
        o.id,
        o.reference,
        o.buyer_name,
        o.buyer_phone,
        o.delivery_address,
        o.status,
        o.price,
        o.quantity,
        o.delivery_fee,
        o.payment_method,
        o.payment_status,
        o.created_at,
        p.id AS product_id,
        COALESCE(p.title, 'Article Campus Market') AS product_title,
        p.image_url AS product_image,
        o.seller_id,
        COALESCE(o.seller_name, (prof.prenom || ' ' || prof.nom)) AS seller_name,
        COALESCE(o.seller_phone, prof.telephone) AS seller_phone,
        prof.shop_name AS seller_shop_name
    FROM public.orders o
    LEFT JOIN public.products p ON p.id = o.product_id
    LEFT JOIN public.profiles prof ON prof.id = o.seller_id
    WHERE
        (
            o.reference ILIKE clean_ref
            OR o.id::text ILIKE clean_ref
            OR ('#CMD-' || UPPER(SUBSTRING(o.id::text, 1, 6))) ILIKE clean_ref
        )
        AND (
            clean_phone = ''
            OR REGEXP_REPLACE(COALESCE(o.buyer_phone, ''), '[^0-9]', '', 'g') LIKE ('%' || RIGHT(clean_phone, 9))
        )
    ORDER BY o.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.track_order_secure(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_order_secure(TEXT, TEXT) TO anon, authenticated;

-- 4. Vue publique vitrine sans PII (idempotente) + RPC de secours `get_public_sellers`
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

CREATE OR REPLACE FUNCTION public.get_public_sellers(p_seller_id UUID DEFAULT NULL)
RETURNS TABLE (
    id UUID,
    prenom TEXT,
    nom TEXT,
    shop_name TEXT,
    shop_category TEXT,
    avatar_url TEXT,
    logo_url TEXT,
    is_open BOOLEAN,
    role TEXT,
    is_suspended BOOLEAN,
    pavillon TEXT,
    subscription_plan TEXT,
    subscription_status TEXT,
    pack_actuel TEXT,
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    trial_started_at TIMESTAMP WITH TIME ZONE,
    trial_ends_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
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
      AND COALESCE(p.is_suspended, FALSE) = FALSE
      AND (p_seller_id IS NULL OR p.id = p_seller_id);
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_sellers(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_sellers(UUID) TO anon, authenticated;
