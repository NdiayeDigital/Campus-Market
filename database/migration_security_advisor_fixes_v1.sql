-- ====================================================================================
-- CAMPUS MARKET — MIGRATION ADDITIVE DE CORRECTION DU SECURITY ADVISOR SUPABASE
-- Fichier : database/migration_security_advisor_fixes_v1.sql
-- Objectif (strictement rétrocompatible & sans coupure en production) :
--   1. Verrouiller `search_path = public, pg_temp` sur toutes les fonctions du schéma `public`
--      qui n'ont pas encore de search_path explicite (corrige "Function Search Path Mutable").
--   2. Révoquer `EXECUTE` de `PUBLIC` et `anon` sur les fonctions `SECURITY DEFINER`
--      sensibles (fonctions `admin_*` et fonctions triggers).
--   3. Durcir la politique RLS `INSERT` de `public.audit_logs` (suppression du
--      `TO authenticated, anon WITH CHECK (true)` qui permettait la pollution anonyme).
--   4. Nettoyer les éventuelles politiques RLS trop permissives héritées sur
--      `public.seller_push_subscriptions` (idempotent).
--
-- Exécution : Copier-coller dans le SQL Editor de Supabase et exécuter en une fois.
-- ====================================================================================

BEGIN;

-- ------------------------------------------------------------------------------------
-- 1. Verrouillage dynamique de search_path sur les fonctions `public`
--    (Corrige : "Function Search Path Mutable")
-- ------------------------------------------------------------------------------------
DO $$
DECLARE
    fn RECORD;
BEGIN
    FOR fn IN
        SELECT
            n.nspname AS schema_name,
            p.proname AS func_name,
            pg_get_function_identity_arguments(p.oid) AS identity_args
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
          AND (
              p.proconfig IS NULL
              OR NOT EXISTS (
                  SELECT 1
                  FROM unnest(p.proconfig) AS cfg
                  WHERE cfg LIKE 'search_path=%'
              )
          )
    LOOP
        EXECUTE format(
            'ALTER FUNCTION %I.%I(%s) SET search_path = public, pg_temp',
            fn.schema_name,
            fn.func_name,
            fn.identity_args
        );
    END LOOP;
END
$$;

-- ------------------------------------------------------------------------------------
-- 2. Révocation des droits EXECUTE excessifs sur les fonctions SECURITY DEFINER
--    - Fonctions `admin_*` : interdites à PUBLIC et anon (autorisées à authenticated,
--      qui est ensuite contrôlé par `is_super_admin(auth.uid())`, et à service_role).
--    - Fonctions trigger (`RETURNS trigger`) : interdites en appel RPC direct à PUBLIC,
--      anon et authenticated (PostgreSQL les exécute en interne via le trigger).
-- ------------------------------------------------------------------------------------
DO $$
DECLARE
    fn RECORD;
BEGIN
    -- 2a. Fonctions admin_* SECURITY DEFINER
    FOR fn IN
        SELECT
            n.nspname AS schema_name,
            p.proname AS func_name,
            pg_get_function_identity_arguments(p.oid) AS identity_args
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
          AND p.prosecdef = true
          AND p.proname LIKE 'admin\_%' ESCAPE '\'
    LOOP
        EXECUTE format(
            'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon',
            fn.schema_name,
            fn.func_name,
            fn.identity_args
        );
        EXECUTE format(
            'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated, service_role',
            fn.schema_name,
            fn.func_name,
            fn.identity_args
        );
    END LOOP;

    -- 2b. Fonctions trigger SECURITY DEFINER (jamais appelées directement par le client)
    FOR fn IN
        SELECT
            n.nspname AS schema_name,
            p.proname AS func_name,
            pg_get_function_identity_arguments(p.oid) AS identity_args
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND p.prokind = 'f'
          AND p.prosecdef = true
          AND p.prorettype = 'trigger'::regtype
    LOOP
        EXECUTE format(
            'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon, authenticated',
            fn.schema_name,
            fn.func_name,
            fn.identity_args
        );
        EXECUTE format(
            'GRANT EXECUTE ON FUNCTION %I.%I(%s) TO service_role',
            fn.schema_name,
            fn.func_name,
            fn.identity_args
        );
    END LOOP;
END
$$;

-- ------------------------------------------------------------------------------------
-- 3. Durcissement RLS sur public.audit_logs
--    Les routes API (/api/*) utilisent service_role (qui contourne RLS) et les RPC
--    SECURITY DEFINER s'exécutent en tant que propriétaire : aucune insertion directe
--    anonyme ne doit être autorisée.
-- ------------------------------------------------------------------------------------
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Insertion dans le journal d audit" ON public.audit_logs;
DROP POLICY IF EXISTS "Audit logs authenticated insert own" ON public.audit_logs;

CREATE POLICY "Audit logs authenticated insert own"
    ON public.audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        OR public.is_super_admin(auth.uid())
    );

-- ------------------------------------------------------------------------------------
-- 4. Nettoyage idempotent des éventuelles politiques permissives sur
--    public.seller_push_subscriptions (sécurité clés Web Push p256dh/auth)
-- ------------------------------------------------------------------------------------
ALTER TABLE public.seller_push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Les vendeurs peuvent enregistrer leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Les vendeurs peuvent mettre à jour leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Les vendeurs peuvent supprimer leurs abonnements push" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Lecture des abonnements push pour envoi de notification" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Allow public insert on seller_push_subscriptions" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Allow public update on seller_push_subscriptions" ON public.seller_push_subscriptions;
DROP POLICY IF EXISTS "Allow public select on seller_push_subscriptions" ON public.seller_push_subscriptions;

COMMIT;

-- ------------------------------------------------------------------------------------
-- 5. Requêtes de vérification (exécutables après la migration)
-- ------------------------------------------------------------------------------------
-- Fonctions public encore sans search_path explicite (attendu : 0 ligne) :
-- SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
-- FROM pg_proc p
-- JOIN pg_namespace n ON n.oid = p.pronamespace
-- WHERE n.nspname = 'public'
--   AND p.prokind = 'f'
--   AND (p.proconfig IS NULL OR NOT EXISTS (
--       SELECT 1 FROM unnest(p.proconfig) cfg WHERE cfg LIKE 'search_path=%'
--   ));
--
-- Politiques RLS sur audit_logs et seller_push_subscriptions :
-- SELECT tablename, policyname, cmd, roles, qual, with_check
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN ('audit_logs', 'seller_push_subscriptions')
-- ORDER BY tablename, policyname;
