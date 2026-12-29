-- ====================================================================================
-- CAMPUS MARKET — MIGRATION ADDITIVE : PROTECTION ANTI-SPAM SUR public.reviews
-- Fichier : database/migration_reviews_require_auth_v1.sql
-- Objectif :
--   1. Bloquer les avis anonymes (buyer_id IS NULL) qui permettaient de publier
--      des notes fictives en illimité sans compte étudiant.
--   2. Exiger un utilisateur authentifié (auth.uid() = buyer_id) et interdire
--      l'auto-évaluation (seller_id <> auth.uid()).
--   3. Conserver la lecture publique des avis (SELECT USING (true)) et la
--      suppression réservée au SuperAdmin ou à l'auteur.
--
-- Exécution : Copier-coller dans le SQL Editor de Supabase et exécuter en une fois.
-- ====================================================================================

BEGIN;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Nettoyage idempotent de toutes les anciennes politiques INSERT connues
DROP POLICY IF EXISTS "Ajout d'avis" ON public.reviews;
DROP POLICY IF EXISTS "Ajout d'avis authentifié" ON public.reviews;
DROP POLICY IF EXISTS "L'acheteur peut créer une review" ON public.reviews;
DROP POLICY IF EXISTS "Reviews authenticated insert own" ON public.reviews;

-- Seul un utilisateur connecté peut déposer un avis (et pas sur sa propre boutique)
CREATE POLICY "Reviews authenticated insert own"
    ON public.reviews
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = buyer_id
        AND seller_id <> auth.uid()
    );

-- Lecture publique préservée (tous les visiteurs voient les notes & commentaires)
DROP POLICY IF EXISTS "Avis visibles par tous" ON public.reviews;
CREATE POLICY "Avis visibles par tous"
    ON public.reviews
    FOR SELECT
    USING (true);

-- Nettoyage / modération réservée au SuperAdmin ou à l'auteur de l'avis
DROP POLICY IF EXISTS "Reviews owner or superadmin delete" ON public.reviews;
CREATE POLICY "Reviews owner or superadmin delete"
    ON public.reviews
    FOR DELETE
    TO authenticated
    USING (
        auth.uid() = buyer_id
        OR public.is_super_admin(auth.uid())
    );

COMMIT;

-- Requête de vérification (attendu : 3 politiques propres, aucune avec buyer_id IS NULL) :
-- SELECT policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public' AND tablename = 'reviews'
-- ORDER BY cmd, policyname;
