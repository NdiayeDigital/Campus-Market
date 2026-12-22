-- ====================================================================================
-- Campus Market — Migration Additive : Optimisation Postgres, Index & RLS (Supabase Best Practices)
-- Fichier : database/migration_postgres_perf_optimization_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Strictement additif et idempotent (aucune suppression de données ni d'index existant).
-- 2. Aligne les index sur les vraies requêtes frontend/RPC/RLS de Campus Market.
-- 3. Optimise les politiques RLS en encapsulant auth.uid() dans (select auth.uid())
--    pour éviter l'évaluation ligne par ligne (initPlan caching).
-- 4. NOTE PRODUCTION : sur des tables très volumineuses (> 100k lignes), exécuter les
--    CREATE INDEX séparément avec CONCURRENTLY hors transaction.
-- ====================================================================================

-- ------------------------------------------------------------------------------------
-- 1. INDEX DE CLÉS ÉTRANGÈRES, RECHERCHE ET TRI (query-missing-indexes / schema-foreign-key-indexes)
-- ------------------------------------------------------------------------------------

-- Commandes (orders) : lookups acheteur, référence, produit, tri admin
CREATE INDEX IF NOT EXISTS idx_orders_buyer_created
    ON public.orders (buyer_id, created_at DESC)
    WHERE buyer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_product_id
    ON public.orders (product_id);

CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc
    ON public.orders (created_at DESC);

-- Colonne reference ajoutée en migration additive : garde defensive
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'reference'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_orders_reference
            ON public.orders (reference)
            WHERE reference IS NOT NULL;
    END IF;
END $$;

-- Produits (products) : tri catalogue global & filtres par catégorie
CREATE INDEX IF NOT EXISTS idx_products_created_at_desc
    ON public.products (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_category_created
    ON public.products (category, created_at DESC);

-- Avis (reviews) : chargement vitrine vendeur, agrégation classement, clés étrangères
CREATE INDEX IF NOT EXISTS idx_reviews_seller_created
    ON public.reviews (seller_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_buyer_id
    ON public.reviews (buyer_id)
    WHERE buyer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_order_id
    ON public.reviews (order_id)
    WHERE order_id IS NOT NULL;

-- Profils (profiles) : filtrage par rôle / comptes vendeurs publics actifs
CREATE INDEX IF NOT EXISTS idx_profiles_role
    ON public.profiles (role);

-- Journaux d'audit (audit_logs)
DO $$
BEGIN
    IF to_regclass('public.audit_logs') IS NOT NULL THEN
        CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at_desc
            ON public.audit_logs (created_at DESC);
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'audit_logs' AND column_name = 'actor_id'
        ) THEN
            CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id
                ON public.audit_logs (actor_id)
                WHERE actor_id IS NOT NULL;
        END IF;
    END IF;
END $$;

-- Annonces étudiantes (student_announcements)
DO $$
BEGIN
    IF to_regclass('public.student_announcements') IS NOT NULL THEN
        CREATE INDEX IF NOT EXISTS idx_student_announcements_status_created
            ON public.student_announcements (status, created_at DESC);
    END IF;
END $$;

-- ------------------------------------------------------------------------------------
-- 2. INDEX PARTIELS CIBLÉS (query-partial-indexes — plus petits, écritures plus rapides)
-- ------------------------------------------------------------------------------------

-- Commandes actives en attente (tableaux de bord vendeur/admin & alertes push)
CREATE INDEX IF NOT EXISTS idx_orders_pending_created
    ON public.orders (created_at DESC)
    WHERE status = 'pending';

-- Catalogue public : uniquement les articles actifs
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'is_active'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_products_active_created
            ON public.products (created_at DESC)
            WHERE COALESCE(is_active, TRUE) = TRUE;
    END IF;
END $$;

-- Vendeurs publics non suspendus (get_public_sellers & get_superadmin_seller_ranking)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'is_suspended'
    ) THEN
        CREATE INDEX IF NOT EXISTS idx_profiles_public_sellers
            ON public.profiles (role, is_open)
            WHERE role IN ('vendeur', 'superadmin') AND COALESCE(is_suspended, FALSE) = FALSE;
    END IF;
END $$;

-- Paiements en attente de validation SuperAdmin (badge temps réel)
DO $$
BEGIN
    IF to_regclass('public.seller_payments') IS NOT NULL THEN
        CREATE INDEX IF NOT EXISTS idx_seller_payments_pending
            ON public.seller_payments (created_at DESC)
            WHERE status = 'pending';
    END IF;
END $$;

-- ------------------------------------------------------------------------------------
-- 3. OPTIMISATION DES POLITIQUES RLS (security-rls-performance : (select auth.uid()))
-- ------------------------------------------------------------------------------------

-- push_subscriptions : mêmes droits stricts, auth.uid() mis en cache par requête
DO $$
BEGIN
    IF to_regclass('public.push_subscriptions') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Push subscriptions strict owner select" ON public.push_subscriptions;
        DROP POLICY IF EXISTS "Push subscriptions strict owner insert" ON public.push_subscriptions;
        DROP POLICY IF EXISTS "Push subscriptions strict owner update" ON public.push_subscriptions;
        DROP POLICY IF EXISTS "Push subscriptions strict owner delete" ON public.push_subscriptions;

        CREATE POLICY "Push subscriptions strict owner select"
            ON public.push_subscriptions FOR SELECT
            TO authenticated
            USING (
                (select auth.uid()) = user_id
                OR (select public.is_super_admin((select auth.uid())))
            );

        CREATE POLICY "Push subscriptions strict owner insert"
            ON public.push_subscriptions FOR INSERT
            TO authenticated
            WITH CHECK ((select auth.uid()) = user_id);

        CREATE POLICY "Push subscriptions strict owner update"
            ON public.push_subscriptions FOR UPDATE
            TO authenticated
            USING ((select auth.uid()) = user_id)
            WITH CHECK ((select auth.uid()) = user_id);

        CREATE POLICY "Push subscriptions strict owner delete"
            ON public.push_subscriptions FOR DELETE
            TO authenticated
            USING (
                (select auth.uid()) = user_id
                OR (select public.is_super_admin((select auth.uid())))
            );
    END IF;
END $$;

-- seller_push_subscriptions : mêmes droits stricts, auth.uid() mis en cache par requête
DO $$
BEGIN
    IF to_regclass('public.seller_push_subscriptions') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Seller push strict owner select" ON public.seller_push_subscriptions;
        DROP POLICY IF EXISTS "Seller push strict owner insert" ON public.seller_push_subscriptions;
        DROP POLICY IF EXISTS "Seller push strict owner update" ON public.seller_push_subscriptions;
        DROP POLICY IF EXISTS "Seller push strict owner delete" ON public.seller_push_subscriptions;

        CREATE POLICY "Seller push strict owner select"
            ON public.seller_push_subscriptions FOR SELECT
            TO authenticated
            USING (
                (select auth.uid()) = seller_id
                OR (select public.is_super_admin((select auth.uid())))
            );

        CREATE POLICY "Seller push strict owner insert"
            ON public.seller_push_subscriptions FOR INSERT
            TO authenticated
            WITH CHECK ((select auth.uid()) = seller_id);

        CREATE POLICY "Seller push strict owner update"
            ON public.seller_push_subscriptions FOR UPDATE
            TO authenticated
            USING ((select auth.uid()) = seller_id)
            WITH CHECK ((select auth.uid()) = seller_id);

        CREATE POLICY "Seller push strict owner delete"
            ON public.seller_push_subscriptions FOR DELETE
            TO authenticated
            USING (
                (select auth.uid()) = seller_id
                OR (select public.is_super_admin((select auth.uid())))
            );
    END IF;
END $$;

-- Mise à jour des statistiques du planificateur Postgres
ANALYZE public.profiles;
ANALYZE public.products;
ANALYZE public.orders;
ANALYZE public.reviews;

-- ====================================================================================
-- DIAGNOSTICS & VÉRIFICATION (à exécuter séparément dans le SQL Editor)
-- ====================================================================================
-- 1. Index inutilisés ou redondants (ex. idx_orders_seller_status est un préfixe gauche
--    de idx_orders_cancelled_by (seller_id, status, cancelled_by)) :
-- SELECT schemaname, relname AS table_name, indexrelname AS index_name, idx_scan,
--        pg_size_pretty(pg_relation_size(indexrelid)) AS index_size
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
-- ORDER BY idx_scan ASC, pg_relation_size(indexrelid) DESC;
--
-- 2. Requêtes les plus lentes / coûteuses (pg_stat_statements) :
-- SELECT calls, round(mean_exec_time::numeric, 2) AS mean_ms,
--        round(total_exec_time::numeric, 2) AS total_ms, left(query, 120) AS query
-- FROM pg_stat_statements
-- ORDER BY total_exec_time DESC
-- LIMIT 15;
--
-- 3. Vérifier l'usage d'index sur les requêtes clés :
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT id, title, price, category, seller_id, created_at
-- FROM public.products
-- WHERE COALESCE(is_active, TRUE) = TRUE
-- ORDER BY created_at DESC
-- LIMIT 60;
--
-- EXPLAIN (ANALYZE, BUFFERS)
-- SELECT id, reference, status, price, created_at
-- FROM public.orders
-- WHERE status = 'pending'
-- ORDER BY created_at DESC
-- LIMIT 30;
-- ====================================================================================
