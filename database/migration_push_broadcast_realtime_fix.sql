-- ============================================================================
-- MIGRATION ADDITIVE : Activation Realtime & Permissions sur push_broadcasts
-- ============================================================================
-- Objectif :
--   1. Activer REPLICA IDENTITY FULL et la publication supabase_realtime sur
--      public.push_broadcasts pour la synchronisation temps réel du dashboard.
--   2. Garantir les permissions GRANT SELECT, INSERT pour le rôle authenticated
--      (la restriction stricte SuperAdmin reste assurée par les politiques RLS).
-- ============================================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = 'push_broadcasts'
    ) THEN
        ALTER TABLE public.push_broadcasts REPLICA IDENTITY FULL;

        GRANT SELECT, INSERT ON public.push_broadcasts TO authenticated;

        IF NOT EXISTS (
            SELECT 1
            FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'push_broadcasts'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.push_broadcasts;
        END IF;
    END IF;
END $$;
