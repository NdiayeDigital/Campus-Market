-- ====================================================================================
-- CAMPUS MARKET — AUDIT & ALIGNEMENT FORMULES / ABONNEMENTS SUPABASE (V1)
-- Fichier : database/migration_formules_audit_fix_v1.sql
-- ====================================================================================
-- RÈGLES :
-- 1. Migration strictement additive, idempotente et rétrocompatible (production live).
-- 2. Aligne 100 % la base sur src/config/subscription.js :
--    - 'decouverte' : 0 FCFA     | 1 produit actif | 5 ventes validées/mois | 0 promo
--    - 'starter'    : 1 000 FCFA | 5 produits      | illimité               | 1 promo/mois  (Pack Pro)
--    - 'pro'        : 2 000 FCFA | 10 produits     | illimité               | 1 promo/sem.  (Pack Business)
-- 3. Corrige :
--    - Prix obsolètes 1 500 / 2 500 F dans submit_subscription_payment
--    - Oubli de mise à jour pack_actuel dans admin_approve_subscription_payment
--    - Non-idempotence et écrasement des jours restants lors d'un renouvellement
--    - Contournement possible de subscription_plan / pack_actuel / promotions_used_this_period
--    - Valeurs par défaut obsolètes sur profiles ('starter'/5 -> 'decouverte'/1)
--    - Droits EXECUTE publics sur SECURITY DEFINER (notamment mask_excess_products_for_sellers)
-- ====================================================================================

-- 1. VALEURS PAR DÉFAUT ALIGNÉES SUR PACK DÉCOUVERTE (0 FCFA / 1 ARTICLE)
ALTER TABLE public.profiles ALTER COLUMN subscription_plan SET DEFAULT 'decouverte';
ALTER TABLE public.profiles ALTER COLUMN max_products SET DEFAULT 1;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'pack_actuel'
    ) THEN
        ALTER TABLE public.profiles ALTER COLUMN pack_actuel SET DEFAULT 'decouverte';
    END IF;
END $$;

-- 2. HELPER DE NORMALISATION DES CLÉS TECHNIQUES DE FORMULE
CREATE OR REPLACE FUNCTION public.resolve_plan_key(p_raw_plan TEXT, p_amount NUMERIC DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
    v_clean TEXT := LOWER(TRIM(COALESCE(p_raw_plan, '')));
BEGIN
    IF p_amount IS NOT NULL AND p_amount >= 2000 THEN
        RETURN 'pro';      -- Pack Business (2 000 F, compatible ancien 2 500 F)
    ELSIF p_amount IS NOT NULL AND p_amount >= 1000 THEN
        RETURN 'starter';  -- Pack Pro (1 000 F, compatible ancien 1 500 F)
    END IF;

    IF v_clean IN ('business', 'pack_business', 'pro_business') THEN
        RETURN 'pro';
    ELSIF v_clean IN ('starter', 'pack_starter', 'pack_pro', 'pro_legacy') THEN
        RETURN 'starter';
    ELSIF v_clean = 'pro' THEN
        -- En base, la clé historique 'pro' représente Pack Business
        RETURN 'pro';
    ELSIF v_clean IN ('decouverte', 'free') THEN
        RETURN 'decouverte';
    END IF;

    RETURN 'starter';
END;
$$;

-- 3. RENFORCEMENT DU TRIGGER DE PROTECTION DES CHAMPS D'ABONNEMENT & PROMOTIONS
CREATE OR REPLACE FUNCTION public.protect_profile_subscription_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_uid UUID;
    caller_is_admin BOOLEAN := FALSE;
BEGIN
    caller_uid := auth.uid();

    -- Les appels service_role / SQL Editor (auth.uid() IS NULL) restent autorisés
    IF caller_uid IS NOT NULL THEN
        SELECT public.is_super_admin(caller_uid) INTO caller_is_admin;

        IF caller_is_admin IS NOT TRUE THEN
            -- Bloquer toute escalade directe de formule, statut, quota ou compteurs promo
            IF (NEW.subscription_status IS DISTINCT FROM OLD.subscription_status AND NEW.subscription_status = 'active')
               OR (NEW.subscription_plan IS DISTINCT FROM OLD.subscription_plan)
               OR (NEW.pack_actuel IS DISTINCT FROM OLD.pack_actuel)
               OR (NEW.subscription_expires_at IS DISTINCT FROM OLD.subscription_expires_at
                   AND COALESCE(NEW.subscription_expires_at, '-infinity'::TIMESTAMPTZ) > COALESCE(OLD.subscription_expires_at, NOW()))
               OR (NEW.max_products IS DISTINCT FROM OLD.max_products
                   AND COALESCE(NEW.max_products, 1) > COALESCE(OLD.max_products, 1))
               OR (NEW.promotions_used_this_period IS DISTINCT FROM OLD.promotions_used_this_period)
               OR (NEW.promotions_period_start IS DISTINCT FROM OLD.promotions_period_start)
               OR (NEW.last_payment_date IS DISTINCT FROM OLD.last_payment_date)
               OR (NEW.last_payment_id IS DISTINCT FROM OLD.last_payment_id)
            THEN
                RAISE EXCEPTION 'Action interdite : Seule l''administration ou la passerelle de paiement certifiée peut modifier un abonnement marchand ou ses quotas.';
            END IF;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_subscription ON public.profiles;
CREATE TRIGGER trg_protect_profile_subscription
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_subscription_fields();

-- 4. SOUMISSION DE PREUVE DE PAIEMENT : PRIX OFFICIELS 1 000 / 2 000 FCFA
CREATE OR REPLACE FUNCTION public.submit_subscription_payment(
    p_plan TEXT,
    p_operator TEXT,
    p_transaction_ref TEXT,
    p_phone TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    current_user_id UUID;
    payment_amount NUMERIC(10, 2);
    new_payment_id UUID;
    clean_plan TEXT;
    clean_operator TEXT;
    clean_ref TEXT;
BEGIN
    current_user_id := auth.uid();
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Vous devez être connecté pour soumettre un paiement.';
    END IF;

    clean_ref := TRIM(COALESCE(p_transaction_ref, ''));
    IF clean_ref = '' THEN
        RAISE EXCEPTION 'La référence de transaction ou le numéro payeur est obligatoire.';
    END IF;

    clean_plan := public.resolve_plan_key(p_plan, NULL);
    IF clean_plan NOT IN ('starter', 'pro') THEN
        clean_plan := 'starter';
    END IF;

    clean_operator := LOWER(TRIM(COALESCE(p_operator, 'wave')));
    IF clean_operator NOT IN ('wave', 'om', 'card', 'cash') THEN
        clean_operator := 'wave';
    END IF;

    -- Tarifs officiels actuels (Pack Pro = 1 000 F, Pack Business = 2 000 F)
    IF clean_plan = 'pro' THEN
        payment_amount := 2000.00;
    ELSE
        payment_amount := 1000.00;
    END IF;

    INSERT INTO public.seller_payments (
        seller_id,
        amount,
        currency,
        plan,
        operator,
        provider,
        provider_session_id,
        status,
        metadata,
        created_at,
        updated_at
    )
    VALUES (
        current_user_id,
        payment_amount,
        'XOF',
        clean_plan,
        clean_operator,
        'saspay',
        clean_ref,
        'pending',
        jsonb_build_object(
            'transaction_ref', clean_ref,
            'payer_phone', TRIM(COALESCE(p_phone, '')),
            'submitted_at', NOW()
        ),
        NOW(),
        NOW()
    )
    RETURNING id INTO new_payment_id;

    RETURN new_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_subscription_payment(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_subscription_payment(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 5. APPROBATION ADMIN : IDEMPOTENTE, SYNCHRONISE pack_actuel, CUMULE LES JOURS RESTANTS
CREATE OR REPLACE FUNCTION public.admin_approve_subscription_payment(
    target_payment_id UUID,
    duration_days INT DEFAULT 30
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_uid UUID;
    is_admin BOOLEAN;
    pay_record RECORD;
    v_plan TEXT;
    v_days INT;
    v_quota INT;
    v_base_ts TIMESTAMPTZ;
    v_new_expiry TIMESTAMPTZ;
BEGIN
    caller_uid := auth.uid();
    SELECT public.is_super_admin(caller_uid) INTO is_admin;

    IF is_admin IS NOT TRUE THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    SELECT * INTO pay_record
    FROM public.seller_payments
    WHERE id = target_payment_id
    FOR UPDATE;

    IF pay_record IS NULL THEN
        RAISE EXCEPTION 'Paiement introuvable.';
    END IF;

    -- Idempotence : ne jamais prolonger deux fois le même paiement déjà validé
    IF pay_record.status = 'success' THEN
        RETURN TRUE;
    END IF;

    v_plan := public.resolve_plan_key(pay_record.plan, pay_record.amount);
    IF v_plan = 'pro' THEN
        v_quota := 10; -- Pack Business
    ELSE
        v_plan := 'starter';
        v_quota := 5;  -- Pack Pro
    END IF;

    v_days := GREATEST(1, LEAST(COALESCE(duration_days, 30), 365));

    -- Cumul des jours restants si l'abonnement est déjà actif
    SELECT GREATEST(COALESCE(subscription_expires_at, NOW()), NOW())
    INTO v_base_ts
    FROM public.profiles
    WHERE id = pay_record.seller_id;

    v_new_expiry := COALESCE(v_base_ts, NOW()) + make_interval(days => v_days);

    UPDATE public.profiles
    SET
        subscription_status = 'active',
        subscription_plan = v_plan,
        pack_actuel = v_plan,
        max_products = v_quota,
        subscription_expires_at = v_new_expiry,
        last_payment_date = NOW(),
        last_payment_id = pay_record.provider_session_id,
        is_open = TRUE
    WHERE id = pay_record.seller_id;

    UPDATE public.seller_payments
    SET
        status = 'success',
        plan = v_plan,
        metadata = COALESCE(pay_record.metadata, '{}'::JSONB)
                   || jsonb_build_object('approved_at', NOW(), 'approved_by', caller_uid, 'expires_at', v_new_expiry),
        updated_at = NOW()
    WHERE id = target_payment_id;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (
            caller_uid,
            'ADMIN_APPROVE_SUBSCRIPTION_PAYMENT',
            'seller_payments',
            target_payment_id::TEXT,
            jsonb_build_object('seller_id', pay_record.seller_id, 'plan', v_plan, 'duration_days', v_days, 'expires_at', v_new_expiry)
        );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_approve_subscription_payment(UUID, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_approve_subscription_payment(UUID, INT) TO authenticated;

-- 6. REJET ADMIN : CRÉATION IDEMPOTENTE + RESTRICTION EXECUTE PUBLIC
CREATE OR REPLACE FUNCTION public.admin_reject_subscription_payment(
    target_payment_id UUID,
    rejection_reason TEXT DEFAULT 'Paiement non constaté ou référence invalide.'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    caller_uid UUID;
    is_admin BOOLEAN;
    pay_record RECORD;
BEGIN
    caller_uid := auth.uid();
    SELECT public.is_super_admin(caller_uid) INTO is_admin;

    IF is_admin IS NOT TRUE THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    SELECT * INTO pay_record
    FROM public.seller_payments
    WHERE id = target_payment_id;

    IF pay_record IS NULL THEN
        RAISE EXCEPTION 'Paiement introuvable.';
    END IF;

    UPDATE public.seller_payments
    SET
        status = 'failed',
        metadata = COALESCE(pay_record.metadata, '{}'::JSONB)
                   || jsonb_build_object(
                       'rejected_at', NOW(),
                       'rejection_reason', COALESCE(rejection_reason, 'Paiement non constaté ou référence invalide.'),
                       'rejected_by', caller_uid
                   ),
        updated_at = NOW()
    WHERE id = target_payment_id;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (
            caller_uid,
            'ADMIN_REJECT_SUBSCRIPTION_PAYMENT',
            'seller_payments',
            target_payment_id::TEXT,
            jsonb_build_object('seller_id', pay_record.seller_id, 'reason', rejection_reason)
        );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_reject_subscription_payment(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_reject_subscription_payment(UUID, TEXT) TO authenticated;

-- 7. ACTIVATION MANUELLE ADMIN : CUMUL DES JOURS RESTANTS + SYNCHRO pack_actuel
CREATE OR REPLACE FUNCTION public.admin_activate_subscription(
    p_seller_id UUID,
    p_plan TEXT DEFAULT 'starter',
    p_duration_days INT DEFAULT 30,
    p_max_products INT DEFAULT 5
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_plan TEXT := public.resolve_plan_key(p_plan, NULL);
    v_days INT := GREATEST(1, LEAST(COALESCE(p_duration_days, 30), 365));
    v_max INT;
    v_base_ts TIMESTAMPTZ;
    v_row public.profiles;
BEGIN
    IF NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    SELECT role, GREATEST(COALESCE(subscription_expires_at, NOW()), NOW())
    INTO v_target_role, v_base_ts
    FROM public.profiles
    WHERE id = p_seller_id;

    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil vendeur introuvable.';
    END IF;
    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action sans objet sur un compte SuperAdmin.';
    END IF;

    IF v_plan = 'pro' THEN
        v_max := 10;
    ELSE
        v_plan := 'starter';
        v_max := GREATEST(1, LEAST(COALESCE(p_max_products, 5), 20));
    END IF;

    UPDATE public.profiles
    SET
        subscription_status = 'active',
        subscription_plan = v_plan,
        pack_actuel = v_plan,
        max_products = v_max,
        subscription_expires_at = COALESCE(v_base_ts, NOW()) + make_interval(days => v_days),
        last_payment_date = NOW(),
        last_payment_id = 'manual_admin',
        is_open = TRUE,
        is_suspended = FALSE
    WHERE id = p_seller_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (
            v_caller,
            'ADMIN_ACTIVATE_SUBSCRIPTION',
            'profiles',
            p_seller_id::TEXT,
            jsonb_build_object('plan', v_plan, 'duration_days', v_days, 'max_products', v_max)
        );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_activate_subscription(UUID, TEXT, INT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_activate_subscription(UUID, TEXT, INT, INT) TO authenticated;

-- 8. SÉCURISATION DE mask_excess_products_for_sellers (SUPERADMIN UNIQUEMENT)
CREATE OR REPLACE FUNCTION public.mask_excess_products_for_sellers()
RETURNS TABLE (
    seller_id UUID,
    masked_product_id UUID,
    product_title TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_seller RECORD;
    v_max_allowed INT;
    v_prod RECORD;
    v_count INT;
BEGIN
    IF v_caller IS NOT NULL AND NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action réservée aux Super Administrateurs.';
    END IF;

    FOR v_seller IN
        SELECT id, subscription_plan, subscription_status, subscription_expires_at, pack_actuel, role
        FROM public.profiles
        WHERE role = 'vendeur'
    LOOP
        IF v_seller.subscription_expires_at IS NOT NULL AND v_seller.subscription_expires_at > NOW() THEN
            IF COALESCE(v_seller.subscription_plan, v_seller.pack_actuel) IN ('pro', 'business') THEN
                v_max_allowed := 10;
            ELSE
                v_max_allowed := 5;
            END IF;
        ELSE
            v_max_allowed := 1;
        END IF;

        v_count := 0;
        FOR v_prod IN
            SELECT id, title, is_active, stock
            FROM public.products
            WHERE products.seller_id = v_seller.id
              AND is_active IS NOT FALSE
              AND stock != 0
            ORDER BY created_at DESC
        LOOP
            v_count := v_count + 1;
            IF v_count > v_max_allowed THEN
                UPDATE public.products
                SET is_active = FALSE,
                    quota_status = 'masqué_quota'
                WHERE id = v_prod.id;

                INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
                VALUES (v_seller.id, 'MASQUAGE_PRODUIT_EXCEDENTAIRE_OFFRES', 'products', v_prod.id::TEXT,
                        jsonb_build_object('max_allowed', v_max_allowed, 'title', v_prod.title));

                seller_id := v_seller.id;
                masked_product_id := v_prod.id;
                product_title := v_prod.title;
                RETURN NEXT;
            END IF;
        END LOOP;
    END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.mask_excess_products_for_sellers() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mask_excess_products_for_sellers() TO authenticated;

-- 9. ALIGNEMENT DU TRIGGER QUOTA PRODUITS (UTILISE subscription_plan EN PRIORITÉ, PUIS pack_actuel)
CREATE OR REPLACE FUNCTION public.check_product_quota_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_seller RECORD;
    v_max_products INT := 1;
    v_current_count INT := 0;
BEGIN
    SELECT id, role, subscription_plan, subscription_expires_at, pack_actuel
    INTO v_seller
    FROM public.profiles
    WHERE id = NEW.seller_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Vendeur introuvable pour la création de produit.';
    END IF;

    IF v_seller.role = 'superadmin' THEN
        RETURN NEW;
    END IF;

    IF v_seller.subscription_expires_at IS NOT NULL AND v_seller.subscription_expires_at > NOW() THEN
        IF COALESCE(v_seller.subscription_plan, v_seller.pack_actuel) IN ('pro', 'business') THEN
            v_max_products := 10;
        ELSE
            v_max_products := 5;
        END IF;
    ELSE
        v_max_products := 1;
    END IF;

    SELECT COUNT(*) INTO v_current_count
    FROM public.products
    WHERE seller_id = NEW.seller_id
      AND is_active IS NOT FALSE
      AND stock != 0;

    IF v_current_count >= v_max_products THEN
        RAISE EXCEPTION 'Limite atteinte : Votre formule autorise un maximum de % produit(s) actif(s). Veuillez masquer ou supprimer un produit existant pour en ajouter un nouveau.', v_max_products;
    END IF;

    RETURN NEW;
END;
$$;

-- 10. RESTRICTION DES AUTRES RPC FORMULES (SI PRÉSENTES)
DO $$
BEGIN
    IF to_regprocedure('public.use_product_promotion(uuid)') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.use_product_promotion(UUID) FROM PUBLIC';
        EXECUTE 'GRANT EXECUTE ON FUNCTION public.use_product_promotion(UUID) TO authenticated';
    END IF;
END $$;

-- 11. RÉPARATION UNIQUE : SYNCHRONISER pack_actuel = subscription_plan POUR LES PROFILS DÉSYNCHRONISÉS
UPDATE public.profiles
SET pack_actuel = CASE
    WHEN subscription_expires_at IS NULL OR subscription_expires_at <= NOW() THEN 'decouverte'
    WHEN subscription_plan IN ('pro', 'business') THEN 'pro'
    WHEN subscription_plan = 'starter' THEN 'starter'
    ELSE 'decouverte'
END
WHERE role IN ('vendeur', 'vendeur_pending')
  AND pack_actuel IS DISTINCT FROM CASE
      WHEN subscription_expires_at IS NULL OR subscription_expires_at <= NOW() THEN 'decouverte'
      WHEN subscription_plan IN ('pro', 'business') THEN 'pro'
      WHEN subscription_plan = 'starter' THEN 'starter'
      ELSE 'decouverte'
  END;

NOTIFY pgrst, 'reload schema';
