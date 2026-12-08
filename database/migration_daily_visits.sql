-- ====================================================================================
-- Campus Market — Migration Additive : Suivi des Visites Journalières
-- Fichier : database/migration_daily_visits.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible et idempotent.
-- 2. Aucune PII stockée (uniquement des compteurs agrégés par date, fuseau Africa/Dakar).
-- 3. Lecture réservée au SuperAdmin ; incrémentation atomique via RPC SECURITY DEFINER.
-- ====================================================================================

CREATE TABLE IF NOT EXISTS public.daily_site_visits (
    visit_date DATE PRIMARY KEY,
    visits_count INTEGER NOT NULL DEFAULT 0,
    unique_visitors_count INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

ALTER TABLE public.daily_site_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmin read daily visits" ON public.daily_site_visits;
CREATE POLICY "Superadmin read daily visits"
ON public.daily_site_visits FOR SELECT
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- RPC publique (anon + authenticated) pour enregistrer une visite de session sans PII
CREATE OR REPLACE FUNCTION public.record_site_visit(p_is_unique_today BOOLEAN DEFAULT FALSE)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    dakar_today DATE := (NOW() AT TIME ZONE 'Africa/Dakar')::DATE;
    inc_unique INTEGER := CASE WHEN COALESCE(p_is_unique_today, FALSE) THEN 1 ELSE 0 END;
BEGIN
    INSERT INTO public.daily_site_visits (visit_date, visits_count, unique_visitors_count, updated_at)
    VALUES (dakar_today, 1, inc_unique, NOW())
    ON CONFLICT (visit_date) DO UPDATE
    SET
        visits_count = public.daily_site_visits.visits_count + 1,
        unique_visitors_count = public.daily_site_visits.unique_visitors_count + inc_unique,
        updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.record_site_visit(BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_site_visit(BOOLEAN) TO anon, authenticated;

-- RPC SuperAdmin : statistiques des visites journalières
CREATE OR REPLACE FUNCTION public.admin_get_daily_visits(p_days INTEGER DEFAULT 7)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    caller_uid UUID := auth.uid();
    dakar_today DATE := (NOW() AT TIME ZONE 'Africa/Dakar')::DATE;
    safe_days INTEGER := LEAST(30, GREATEST(1, COALESCE(p_days, 7)));
    v_today_visits INTEGER := 0;
    v_today_unique INTEGER := 0;
    v_yesterday_visits INTEGER := 0;
    v_last_7_visits INTEGER := 0;
    v_history JSONB := '[]'::jsonb;
BEGIN
    IF caller_uid IS NULL OR NOT public.is_super_admin(caller_uid) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    SELECT COALESCE(visits_count, 0), COALESCE(unique_visitors_count, 0)
    INTO v_today_visits, v_today_unique
    FROM public.daily_site_visits
    WHERE visit_date = dakar_today;

    SELECT COALESCE(visits_count, 0)
    INTO v_yesterday_visits
    FROM public.daily_site_visits
    WHERE visit_date = dakar_today - 1;

    SELECT COALESCE(SUM(visits_count), 0)::INTEGER
    INTO v_last_7_visits
    FROM public.daily_site_visits
    WHERE visit_date >= dakar_today - (safe_days - 1);

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'visit_date', d.visit_date,
        'visits_count', d.visits_count,
        'unique_visitors_count', d.unique_visitors_count
    ) ORDER BY d.visit_date DESC), '[]'::jsonb)
    INTO v_history
    FROM public.daily_site_visits d
    WHERE d.visit_date >= dakar_today - (safe_days - 1);

    RETURN jsonb_build_object(
        'today_visits', COALESCE(v_today_visits, 0),
        'today_unique', COALESCE(v_today_unique, 0),
        'yesterday_visits', COALESCE(v_yesterday_visits, 0),
        'last_7_days_visits', COALESCE(v_last_7_visits, 0),
        'history', v_history
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_daily_visits(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_daily_visits(INTEGER) TO authenticated;
