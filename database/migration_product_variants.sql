-- ====================================================================================
-- CAMPUS MARKET UIDT — MIGRATION ADDITIVE : VARIÉTÉS SELON LES CATÉGORIES
-- Fichier : database/migration_product_variants.sql
-- Script 100 % idempotent et rétrocompatible avec la production.
-- ====================================================================================

-- 1. Stockage des variétés configurées par le vendeur sur chaque produit
-- Exemple : [{"name": "Taille", "options": ["S", "M", "L"]}, {"name": "Couleur", "options": ["Noir", "Blanc"]}]
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS variants JSONB DEFAULT '[]'::jsonb;

-- 2. Stockage de la variété choisie par l'acheteur sur chaque commande
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS selected_variants JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS variant_label TEXT;

COMMENT ON COLUMN public.products.variants IS 'Variétés disponibles selon la catégorie (ex: Taille, Couleur, Portion, Contenance).';
COMMENT ON COLUMN public.orders.selected_variants IS 'Variété sélectionnée par l''acheteur au moment de la commande.';
COMMENT ON COLUMN public.orders.variant_label IS 'Libellé lisible de la variété choisie (ex: Taille: M • Couleur: Noir).';

NOTIFY pgrst, 'reload config';
