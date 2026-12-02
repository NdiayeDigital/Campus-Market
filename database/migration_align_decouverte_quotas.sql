-- ====================================================================================
-- Campus Market — Migration Additive : Alignement des Quotas Pack Découverte (1 article)
-- Fichier : database/migration_align_decouverte_quotas.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible, idempotent et sans suppression de données.
-- 2. Met à jour `max_products = 1` pour les vendeurs en Pack Découverte (sans abonnement
--    payant actif, hors `superadmin`).
-- 3. Pour ceux ayant plus d'1 produit actif (`stock <> 0`), conserve uniquement le
--    produit prioritaire (le plus récemment vendu, sinon le plus récemment créé)
--    et met les autres en pause (`stock = 0`).
-- ====================================================================================

-- 1. Alignement de `max_products = 1` sur les profils Découverte
UPDATE public.profiles
SET
    max_products = 1,
    pack_actuel = 'decouverte'
WHERE role IN ('vendeur', 'vendeur_pending')
  AND (subscription_expires_at IS NULL OR subscription_expires_at <= NOW())
  AND COALESCE(max_products, 5) <> 1;

-- 2. Mise en pause (`stock = 0`) des produits actifs excédentaires au-delà du 1er produit
WITH decouverte_sellers AS (
    SELECT id
    FROM public.profiles
    WHERE role = 'vendeur'
      AND (subscription_expires_at IS NULL OR subscription_expires_at <= NOW())
),
ranked_products AS (
    SELECT
        p.id,
        p.seller_id,
        ROW_NUMBER() OVER (
            PARTITION BY p.seller_id
            ORDER BY
                (
                    SELECT MAX(o.created_at)
                    FROM public.orders o
                    WHERE o.product_id = p.id
                      AND o.status = 'delivered'
                ) DESC NULLS LAST,
                p.created_at DESC
        ) AS rn
    FROM public.products p
    INNER JOIN decouverte_sellers ds ON ds.id = p.seller_id
    WHERE COALESCE(p.stock, 1) <> 0
)
UPDATE public.products p
SET stock = 0
FROM ranked_products rp
WHERE p.id = rp.id
  AND rp.rn > 1;
