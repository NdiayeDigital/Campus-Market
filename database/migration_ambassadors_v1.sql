-- ====================================================================================
-- Campus Market — Migration Additive : Module Ambassadeurs V1
-- Fichier : database/migration_ambassadors_v1.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible et idempotent.
-- 2. Colonnes ajoutées sur `public.profiles` :
--    - `ambassador_status` ('none' | 'pending' | 'approved' | 'rejected', défaut 'none')
--    - `ambassador_code` (TEXT UNIQUE, format 'AMB-[PRENOM_MAJ][2_CHIFFRES]')
--    - `referred_by_code` (TEXT, code utilisé à l'inscription)
-- 3. Table `public.ambassador_payouts` (suivi mensuel des versements, SuperAdmin only).
-- 4. Protection RLS & Trigger : un utilisateur peut demander 'pending' sur son profil,
--    mais seul un SuperAdmin peut approuver/refuser, générer le code ou gérer les paiements.
-- ====================================================================================

-- 1. Colonnes Ambassadeurs sur `public.profiles`
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS ambassador_status TEXT NOT NULL DEFAULT 'none',
    ADD COLUMN IF NOT EXISTS ambassador_code TEXT,
    ADD COLUMN IF NOT EXISTS referred_by_code TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'profiles_ambassador_status_check'
    ) THEN
        ALTER TABLE public.profiles
            ADD CONSTRAINT profiles_ambassador_status_check
            CHECK (ambassador_status IN ('none', 'pending', 'approved', 'rejected'));
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_ambassador_code_unique
    ON public.profiles (ambassador_code)
    WHERE ambassador_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_referred_by_code
    ON public.profiles (referred_by_code)
    WHERE referred_by_code IS NOT NULL;

-- 2. Table `public.ambassador_payouts`
CREATE TABLE IF NOT EXISTS public.ambassador_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ambassador_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    period_month TEXT NOT NULL CHECK (period_month ~ '^\d{4}-\d{2}$'),
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT ambassador_payouts_unique_period UNIQUE (ambassador_id, period_month)
);

ALTER TABLE public.ambassador_payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Superadmin manage ambassador payouts" ON public.ambassador_payouts;
CREATE POLICY "Superadmin manage ambassador payouts"
ON public.ambassador_payouts FOR ALL
TO authenticated
USING (public.is_super_admin(auth.uid()))
WITH CHECK (public.is_super_admin(auth.uid()));

-- 3. Trigger de protection des champs ambassadeur sur `public.profiles`
CREATE OR REPLACE FUNCTION public.protect_profile_ambassador_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL OR public.is_super_admin(auth.uid()) THEN
        RETURN NEW;
    END IF;

    IF NEW.ambassador_code IS DISTINCT FROM OLD.ambassador_code THEN
        RAISE EXCEPTION 'Seul un SuperAdmin peut attribuer ou modifier un code ambassadeur.';
    END IF;

    IF NEW.referred_by_code IS DISTINCT FROM OLD.referred_by_code THEN
        RAISE EXCEPTION 'Le code de parrainage ne peut pas être modifié après inscription.';
    END IF;

    IF NEW.ambassador_status IS DISTINCT FROM OLD.ambassador_status THEN
        IF NOT (COALESCE(OLD.ambassador_status, 'none') = 'none' AND NEW.ambassador_status = 'pending') THEN
            RAISE EXCEPTION 'Transition de statut ambassadeur non autorisée.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_protect_profile_ambassador_fields ON public.profiles;
CREATE TRIGGER tr_protect_profile_ambassador_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_ambassador_fields();

-- 4. Mise à jour rétrocompatible de `handle_new_user()` pour stocker `referred_by_code`
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    assigned_role TEXT;
    chosen_plan TEXT;
    prod_limit INTEGER;
    user_shop_name TEXT;
    user_shop_cat TEXT;
    clean_ref_code TEXT;
    valid_ref_code TEXT;
BEGIN
    IF NEW.raw_user_meta_data->>'role' = 'vendeur_pending' THEN
        assigned_role := 'vendeur_pending';
    ELSE
        assigned_role := 'acheteur';
    END IF;

    chosen_plan := COALESCE(NEW.raw_user_meta_data->>'subscription_plan', 'starter');
    prod_limit := CASE WHEN chosen_plan = 'pro' THEN 10 ELSE 5 END;
    user_shop_name := COALESCE(NEW.raw_user_meta_data->>'shop_name', (COALESCE(NEW.raw_user_meta_data->>'prenom', 'Étudiant') || ' Shop'));
    user_shop_cat := COALESCE(NEW.raw_user_meta_data->>'shop_category', 'autres');

    clean_ref_code := NULLIF(UPPER(TRIM(COALESCE(NEW.raw_user_meta_data->>'referred_by_code', ''))), '');
    valid_ref_code := NULL;

    IF clean_ref_code IS NOT NULL THEN
        SELECT p.ambassador_code INTO valid_ref_code
        FROM public.profiles p
        WHERE p.ambassador_code = clean_ref_code
          AND p.ambassador_status = 'approved'
          AND LOWER(COALESCE(p.email, '')) <> LOWER(COALESCE(NEW.email, ''))
          AND (
              COALESCE(NEW.raw_user_meta_data->>'telephone', '') = ''
              OR RIGHT(REGEXP_REPLACE(COALESCE(p.telephone, ''), '[^0-9]', '', 'g'), 9)
                 <> RIGHT(REGEXP_REPLACE(COALESCE(NEW.raw_user_meta_data->>'telephone', ''), '[^0-9]', '', 'g'), 9)
          )
        LIMIT 1;
    END IF;

    INSERT INTO public.profiles (
        id,
        prenom,
        nom,
        telephone,
        email,
        pavillon,
        chambre,
        shop_name,
        shop_category,
        subscription_plan,
        max_products,
        role,
        is_open,
        referred_by_code
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'prenom', 'Étudiant'),
        COALESCE(NEW.raw_user_meta_data->>'nom', 'UIDT'),
        COALESCE(NEW.raw_user_meta_data->>'telephone', ''),
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'pavillon', ''),
        COALESCE(NEW.raw_user_meta_data->>'chambre', ''),
        user_shop_name,
        user_shop_cat,
        chosen_plan,
        prod_limit,
        assigned_role,
        true,
        valid_ref_code
    )
    ON CONFLICT (id) DO UPDATE
    SET
        prenom = EXCLUDED.prenom,
        nom = EXCLUDED.nom,
        email = COALESCE(EXCLUDED.email, public.profiles.email),
        pavillon = CASE WHEN COALESCE(EXCLUDED.pavillon, '') <> '' THEN EXCLUDED.pavillon ELSE public.profiles.pavillon END,
        chambre = CASE WHEN COALESCE(EXCLUDED.chambre, '') <> '' THEN EXCLUDED.chambre ELSE public.profiles.chambre END,
        telephone = CASE WHEN COALESCE(EXCLUDED.telephone, '') <> '' THEN EXCLUDED.telephone ELSE public.profiles.telephone END,
        referred_by_code = COALESCE(public.profiles.referred_by_code, EXCLUDED.referred_by_code),
        role = CASE
            WHEN public.profiles.role = 'superadmin' THEN 'superadmin'
            WHEN public.profiles.role = 'vendeur' THEN 'vendeur'
            ELSE assigned_role
        END;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. RPC Acheteur : demander le statut ambassadeur (`none` -> `pending`)
CREATE OR REPLACE FUNCTION public.request_ambassador_status()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    uid UUID := auth.uid();
    curr_status TEXT;
BEGIN
    IF uid IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT ambassador_status INTO curr_status
    FROM public.profiles
    WHERE id = uid;

    IF curr_status IS NULL THEN
        RAISE EXCEPTION 'Profil introuvable.';
    END IF;

    IF curr_status = 'none' THEN
        UPDATE public.profiles
        SET ambassador_status = 'pending'
        WHERE id = uid;
        RETURN jsonb_build_object('success', true, 'ambassador_status', 'pending');
    END IF;

    RETURN jsonb_build_object('success', false, 'ambassador_status', curr_status);
END;
$$;

REVOKE ALL ON FUNCTION public.request_ambassador_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_ambassador_status() TO authenticated;

-- 6. RPC Inscription : valider un code ambassadeur (anti-auto-parrainage)
CREATE OR REPLACE FUNCTION public.validate_ambassador_code(
    p_code TEXT,
    p_email TEXT DEFAULT '',
    p_phone TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    clean_code TEXT := UPPER(TRIM(COALESCE(p_code, '')));
    clean_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
    clean_phone TEXT := RIGHT(REGEXP_REPLACE(COALESCE(p_phone, ''), '[^0-9]', '', 'g'), 9);
    amb_rec RECORD;
BEGIN
    IF clean_code = '' THEN
        RETURN jsonb_build_object('valid', true, 'code', NULL);
    END IF;

    SELECT id, ambassador_code, email, telephone
    INTO amb_rec
    FROM public.profiles
    WHERE ambassador_code = clean_code
      AND ambassador_status = 'approved'
    LIMIT 1;

    IF amb_rec IS NULL THEN
        RETURN jsonb_build_object(
            'valid', false,
            'message', 'Code ambassadeur invalide ou non approuvé. Vérifiez le code ou laissez le champ vide.'
        );
    END IF;

    IF clean_email <> '' AND LOWER(COALESCE(amb_rec.email, '')) = clean_email THEN
        RETURN jsonb_build_object(
            'valid', false,
            'message', 'Vous ne pouvez pas utiliser votre propre code ambassadeur.'
        );
    END IF;

    IF clean_phone <> '' AND LENGTH(clean_phone) = 9
       AND RIGHT(REGEXP_REPLACE(COALESCE(amb_rec.telephone, ''), '[^0-9]', '', 'g'), 9) = clean_phone THEN
        RETURN jsonb_build_object(
            'valid', false,
            'message', 'Auto-parrainage interdit : ce numéro correspond déjà à cet ambassadeur.'
        );
    END IF;

    RETURN jsonb_build_object(
        'valid', true,
        'code', amb_rec.ambassador_code
    );
END;
$$;

REVOKE ALL ON FUNCTION public.validate_ambassador_code(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_ambassador_code(TEXT, TEXT, TEXT) TO anon, authenticated;

-- 7. RPC SuperAdmin : valider ou refuser une demande ambassadeur
CREATE OR REPLACE FUNCTION public.admin_review_ambassador(
    p_user_id UUID,
    p_decision TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    caller_uid UUID := auth.uid();
    target_rec RECORD;
    base_prefix TEXT;
    candidate_code TEXT;
    attempts INTEGER := 0;
BEGIN
    IF caller_uid IS NULL OR NOT public.is_super_admin(caller_uid) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    IF p_decision NOT IN ('approved', 'rejected', 'none') THEN
        RAISE EXCEPTION 'Décision invalide (approved, rejected ou none attendu).';
    END IF;

    SELECT id, prenom, ambassador_status, ambassador_code
    INTO target_rec
    FROM public.profiles
    WHERE id = p_user_id;

    IF target_rec IS NULL THEN
        RAISE EXCEPTION 'Profil utilisateur introuvable.';
    END IF;

    IF p_decision = 'none' THEN
        UPDATE public.profiles
        SET ambassador_status = 'none'
        WHERE id = p_user_id;

        RETURN jsonb_build_object(
            'success', true,
            'ambassador_status', 'none',
            'ambassador_code', target_rec.ambassador_code
        );
    END IF;

    IF p_decision = 'rejected' THEN
        UPDATE public.profiles
        SET ambassador_status = 'rejected'
        WHERE id = p_user_id;

        RETURN jsonb_build_object(
            'success', true,
            'ambassador_status', 'rejected',
            'ambassador_code', target_rec.ambassador_code
        );
    END IF;

    IF target_rec.ambassador_code IS NOT NULL AND TRIM(target_rec.ambassador_code) <> '' THEN
        UPDATE public.profiles
        SET ambassador_status = 'approved'
        WHERE id = p_user_id;

        RETURN jsonb_build_object(
            'success', true,
            'ambassador_status', 'approved',
            'ambassador_code', target_rec.ambassador_code
        );
    END IF;

    base_prefix := UPPER(REGEXP_REPLACE(
        TRANSLATE(COALESCE(target_rec.prenom, ''), 'ÀÁÂÃÄÅÈÉÊËÌÍÎÏÒÓÔÕÖÙÚÛÜÝÇàáâãäåèéêëìíîïòóôõöùúûüýç', 'AAAAAAEEEEIIIIOOOOOUUUUYCaaaaaaeeeeiiiiooooouuuuyc'),
        '[^A-Za-z]',
        '',
        'g'
    ));
    IF base_prefix = '' THEN
        base_prefix := 'UIDT';
    END IF;
    base_prefix := LEFT(base_prefix, 12);

    LOOP
        attempts := attempts + 1;
        candidate_code := 'AMB-' || base_prefix || LPAD((FLOOR(RANDOM() * 90) + 10)::TEXT, 2, '0');
        EXIT WHEN NOT EXISTS (
            SELECT 1 FROM public.profiles WHERE ambassador_code = candidate_code
        );
        IF attempts >= 50 THEN
            candidate_code := 'AMB-' || base_prefix || LPAD((FLOOR(RANDOM() * 9000) + 1000)::TEXT, 4, '0');
            EXIT;
        END IF;
    END LOOP;

    UPDATE public.profiles
    SET
        ambassador_status = 'approved',
        ambassador_code = candidate_code
    WHERE id = p_user_id;

    RETURN jsonb_build_object(
        'success', true,
        'ambassador_status', 'approved',
        'ambassador_code', candidate_code
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_review_ambassador(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_review_ambassador(UUID, TEXT) TO authenticated;

-- 8. RPC SuperAdmin : rapport mensuel des ambassadeurs (inscrits, acheteurs actifs, vendeurs payants, versements)
CREATE OR REPLACE FUNCTION public.admin_get_ambassadors_report(p_period_month TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    caller_uid UUID := auth.uid();
    target_month TEXT := COALESCE(NULLIF(TRIM(p_period_month), ''), TO_CHAR(NOW() AT TIME ZONE 'Africa/Dakar', 'YYYY-MM'));
    pending_json JSONB;
    rejected_json JSONB;
    ambassadors_json JSONB;
BEGIN
    IF caller_uid IS NULL OR NOT public.is_super_admin(caller_uid) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'prenom', p.prenom,
        'nom', p.nom,
        'email', p.email,
        'telephone', p.telephone,
        'pavillon', p.pavillon,
        'chambre', p.chambre,
        'role', p.role,
        'created_at', p.created_at
    ) ORDER BY p.created_at ASC), '[]'::jsonb)
    INTO pending_json
    FROM public.profiles p
    WHERE p.ambassador_status = 'pending';

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'prenom', p.prenom,
        'nom', p.nom,
        'email', p.email,
        'telephone', p.telephone,
        'pavillon', p.pavillon,
        'chambre', p.chambre,
        'role', p.role,
        'created_at', p.created_at
    ) ORDER BY p.created_at DESC), '[]'::jsonb)
    INTO rejected_json
    FROM public.profiles p
    WHERE p.ambassador_status = 'rejected';

    WITH referrals AS (
        SELECT
            ref.id AS referral_id,
            ref.referred_by_code AS ref_code,
            TO_CHAR(ref.created_at AT TIME ZONE 'Africa/Dakar', 'YYYY-MM') AS signup_month,
            (
                SELECT TO_CHAR(MIN(o.created_at) AT TIME ZONE 'Africa/Dakar', 'YYYY-MM')
                FROM public.orders o
                WHERE o.buyer_id = ref.id
                  AND o.status = 'delivered'
                  AND o.buyer_confirmed_at IS NOT NULL
                  AND COALESCE(o.price, 0) >= 1000
            ) AS first_active_order_month,
            (
                SELECT TO_CHAR(MIN(sp.created_at) AT TIME ZONE 'Africa/Dakar', 'YYYY-MM')
                FROM public.seller_payments sp
                WHERE sp.seller_id = ref.id
                  AND sp.status = 'success'
            ) AS first_paid_sub_month
        FROM public.profiles ref
        WHERE ref.referred_by_code IS NOT NULL
    ),
    amb_stats AS (
        SELECT
            a.id,
            a.prenom,
            a.nom,
            a.email,
            a.telephone,
            a.pavillon,
            a.chambre,
            a.role,
            a.created_at,
            a.ambassador_code,
            COUNT(*) FILTER (WHERE r.signup_month = target_month)::INTEGER AS inscrits_count,
            COUNT(*) FILTER (
                WHERE r.first_active_order_month = target_month
                  AND (r.first_paid_sub_month IS NULL OR r.first_paid_sub_month > target_month)
            )::INTEGER AS active_buyers_count,
            COUNT(*) FILTER (WHERE r.first_paid_sub_month = target_month)::INTEGER AS paid_sellers_count,
            COUNT(*) FILTER (
                WHERE r.first_paid_sub_month = target_month
                  AND r.first_active_order_month IS NOT NULL
                  AND r.first_active_order_month < target_month
            )::INTEGER AS upgraded_from_active_buyer_count
        FROM public.profiles a
        LEFT JOIN referrals r ON r.ref_code = a.ambassador_code
        WHERE a.ambassador_status = 'approved'
          AND a.ambassador_code IS NOT NULL
        GROUP BY a.id, a.prenom, a.nom, a.email, a.telephone, a.pavillon, a.chambre, a.role, a.created_at, a.ambassador_code
    )
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'id', s.id,
        'prenom', s.prenom,
        'nom', s.nom,
        'email', s.email,
        'telephone', s.telephone,
        'pavillon', s.pavillon,
        'chambre', s.chambre,
        'role', s.role,
        'created_at', s.created_at,
        'ambassador_code', s.ambassador_code,
        'inscrits_count', s.inscrits_count,
        'active_buyers_count', s.active_buyers_count,
        'paid_sellers_count', s.paid_sellers_count,
        'upgraded_from_active_buyer_count', s.upgraded_from_active_buyer_count,
        'points_sargal', GREATEST(0, (s.active_buyers_count * 10) + (s.paid_sellers_count * 30) - (s.upgraded_from_active_buyer_count * 10)),
        'bonus_label', CASE
            WHEN s.paid_sellers_count >= 6 THEN '1 mois Business offert'
            WHEN s.paid_sellers_count >= 3 THEN '1 mois Pro offert'
            ELSE NULL
        END,
        'is_paid', COALESCE(pay.is_paid, FALSE),
        'paid_at', pay.paid_at
    ) ORDER BY
        GREATEST(0, (s.active_buyers_count * 10) + (s.paid_sellers_count * 30) - (s.upgraded_from_active_buyer_count * 10)) DESC,
        s.inscrits_count DESC,
        s.prenom ASC
    ), '[]'::jsonb)
    INTO ambassadors_json
    FROM amb_stats s
    LEFT JOIN public.ambassador_payouts pay
        ON pay.ambassador_id = s.id
       AND pay.period_month = target_month;

    RETURN jsonb_build_object(
        'period_month', target_month,
        'pending_requests', pending_json,
        'rejected_requests', rejected_json,
        'ambassadors', ambassadors_json
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_ambassadors_report(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_ambassadors_report(TEXT) TO authenticated;

-- 9. RPC SuperAdmin : cocher/décocher le versement mensuel
CREATE OR REPLACE FUNCTION public.admin_toggle_ambassador_payout(
    p_ambassador_id UUID,
    p_period_month TEXT,
    p_is_paid BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    caller_uid UUID := auth.uid();
    clean_month TEXT := TRIM(COALESCE(p_period_month, ''));
    paid_ts TIMESTAMP WITH TIME ZONE := CASE WHEN p_is_paid THEN NOW() ELSE NULL END;
BEGIN
    IF caller_uid IS NULL OR NOT public.is_super_admin(caller_uid) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    IF clean_month !~ '^\d{4}-\d{2}$' THEN
        RAISE EXCEPTION 'Format de mois invalide (YYYY-MM attendu).';
    END IF;

    INSERT INTO public.ambassador_payouts (ambassador_id, period_month, is_paid, paid_at, updated_at)
    VALUES (p_ambassador_id, clean_month, p_is_paid, paid_ts, NOW())
    ON CONFLICT (ambassador_id, period_month) DO UPDATE
    SET
        is_paid = EXCLUDED.is_paid,
        paid_at = EXCLUDED.paid_at,
        updated_at = NOW();

    RETURN jsonb_build_object(
        'success', true,
        'ambassador_id', p_ambassador_id,
        'period_month', clean_month,
        'is_paid', p_is_paid,
        'paid_at', paid_ts
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_toggle_ambassador_payout(UUID, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_toggle_ambassador_payout(UUID, TEXT, BOOLEAN) TO authenticated;

-- 10. RPC Ambassadeur : statistiques personnelles du mois en cours
CREATE OR REPLACE FUNCTION public.get_my_ambassador_stats(p_period_month TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    uid UUID := auth.uid();
    target_month TEXT := COALESCE(NULLIF(TRIM(p_period_month), ''), TO_CHAR(NOW() AT TIME ZONE 'Africa/Dakar', 'YYYY-MM'));
    amb_code TEXT;
    inscrits_cnt INTEGER := 0;
    active_buyers_cnt INTEGER := 0;
    paid_sellers_cnt INTEGER := 0;
    upgraded_cnt INTEGER := 0;
    points_val INTEGER := 0;
    bonus_txt TEXT := NULL;
    payout_paid BOOLEAN := FALSE;
    payout_ts TIMESTAMP WITH TIME ZONE := NULL;
BEGIN
    IF uid IS NULL THEN
        RAISE EXCEPTION 'Authentification requise.';
    END IF;

    SELECT ambassador_code INTO amb_code
    FROM public.profiles
    WHERE id = uid
      AND ambassador_status = 'approved'
      AND ambassador_code IS NOT NULL;

    IF amb_code IS NULL THEN
        RETURN jsonb_build_object('approved', false);
    END IF;

    WITH referrals AS (
        SELECT
            ref.id AS referral_id,
            TO_CHAR(ref.created_at AT TIME ZONE 'Africa/Dakar', 'YYYY-MM') AS signup_month,
            (
                SELECT TO_CHAR(MIN(o.created_at) AT TIME ZONE 'Africa/Dakar', 'YYYY-MM')
                FROM public.orders o
                WHERE o.buyer_id = ref.id
                  AND o.status = 'delivered'
                  AND o.buyer_confirmed_at IS NOT NULL
                  AND COALESCE(o.price, 0) >= 1000
            ) AS first_active_order_month,
            (
                SELECT TO_CHAR(MIN(sp.created_at) AT TIME ZONE 'Africa/Dakar', 'YYYY-MM')
                FROM public.seller_payments sp
                WHERE sp.seller_id = ref.id
                  AND sp.status = 'success'
            ) AS first_paid_sub_month
        FROM public.profiles ref
        WHERE ref.referred_by_code = amb_code
    )
    SELECT
        COUNT(*) FILTER (WHERE r.signup_month = target_month)::INTEGER,
        COUNT(*) FILTER (
            WHERE r.first_active_order_month = target_month
              AND (r.first_paid_sub_month IS NULL OR r.first_paid_sub_month > target_month)
        )::INTEGER,
        COUNT(*) FILTER (WHERE r.first_paid_sub_month = target_month)::INTEGER,
        COUNT(*) FILTER (
            WHERE r.first_paid_sub_month = target_month
              AND r.first_active_order_month IS NOT NULL
              AND r.first_active_order_month < target_month
        )::INTEGER
    INTO inscrits_cnt, active_buyers_cnt, paid_sellers_cnt, upgraded_cnt
    FROM referrals r;

    points_val := GREATEST(0, (active_buyers_cnt * 10) + (paid_sellers_cnt * 30) - (upgraded_cnt * 10));
    bonus_txt := CASE
        WHEN paid_sellers_cnt >= 6 THEN '1 mois Business offert'
        WHEN paid_sellers_cnt >= 3 THEN '1 mois Pro offert'
        ELSE NULL
    END;

    SELECT pay.is_paid, pay.paid_at
    INTO payout_paid, payout_ts
    FROM public.ambassador_payouts pay
    WHERE pay.ambassador_id = uid
      AND pay.period_month = target_month;

    RETURN jsonb_build_object(
        'approved', true,
        'period_month', target_month,
        'ambassador_code', amb_code,
        'inscrits_count', inscrits_cnt,
        'active_buyers_count', active_buyers_cnt,
        'paid_sellers_count', paid_sellers_cnt,
        'points_sargal', points_val,
        'bonus_label', bonus_txt,
        'is_paid', COALESCE(payout_paid, FALSE),
        'paid_at', payout_ts
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_ambassador_stats(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_ambassador_stats(TEXT) TO authenticated;

-- 11. RPC SuperAdmin : supprimer / retirer le statut ambassadeur d'un utilisateur
CREATE OR REPLACE FUNCTION public.admin_remove_ambassador(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    caller_uid UUID := auth.uid();
    prev_code TEXT;
BEGIN
    IF caller_uid IS NULL OR NOT public.is_super_admin(caller_uid) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    SELECT ambassador_code INTO prev_code
    FROM public.profiles
    WHERE id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Profil utilisateur introuvable.';
    END IF;

    UPDATE public.profiles
    SET
        ambassador_status = 'none',
        ambassador_code = NULL
    WHERE id = p_user_id;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (
            caller_uid,
            'ADMIN_REMOVE_AMBASSADOR',
            'profiles',
            p_user_id::TEXT,
            jsonb_build_object('previous_code', prev_code)
        );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN jsonb_build_object(
        'success', true,
        'ambassador_status', 'none',
        'ambassador_code', NULL
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_remove_ambassador(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_remove_ambassador(UUID) TO authenticated;
