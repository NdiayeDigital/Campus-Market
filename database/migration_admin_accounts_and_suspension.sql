-- ====================================================================================
-- Campus Market — Migration Additive : Suspension de Comptes & Sécurité Profils
-- Fichier : database/migration_admin_accounts_and_suspension.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible et idempotent.
-- 2. Garantit que la contrainte `profiles_role_check` accepte tous les rôles légitimes
--    y compris `vendeur_desactive` et `suspendu`.
-- 3. Met à jour `admin_set_seller_suspension` pour suspendre/réactiver aussi bien
--    un compte acheteur (`acheteur` <-> `suspendu`) qu'un compte vendeur
--    (`vendeur` <-> `vendeur_desactive`), tout en protégeant les `superadmin`.
-- 4. Assure la politique RLS `UPDATE` sur `public.profiles` pour le SuperAdmin.
-- ====================================================================================

-- 1. Contrainte de rôle étendue (idempotente)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check'
    ) THEN
        ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
    END IF;

    ALTER TABLE public.profiles
        ADD CONSTRAINT profiles_role_check
        CHECK (role IN ('acheteur', 'vendeur_pending', 'vendeur', 'vendeur_desactive', 'suspendu', 'superadmin'));
END $$;

-- 2. Mise à jour sécurisée de `admin_set_seller_suspension` (comptes acheteurs + vendeurs)
CREATE OR REPLACE FUNCTION public.admin_set_seller_suspension(
    p_seller_id UUID,
    p_suspend BOOLEAN DEFAULT TRUE
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller UUID := auth.uid();
    v_target_role TEXT;
    v_shop_name TEXT;
    v_should_suspend BOOLEAN := COALESCE(p_suspend, TRUE);
    v_next_role TEXT;
    v_row public.profiles;
BEGIN
    IF v_caller IS NULL OR NOT public.is_super_admin(v_caller) THEN
        RAISE EXCEPTION 'Action non autorisée. Privilèges Super Administrateur requis.';
    END IF;

    SELECT role, shop_name
    INTO v_target_role, v_shop_name
    FROM public.profiles
    WHERE id = p_seller_id;

    IF v_target_role IS NULL THEN
        RAISE EXCEPTION 'Profil utilisateur introuvable.';
    END IF;

    IF v_target_role = 'superadmin' THEN
        RAISE EXCEPTION 'Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être suspendus.';
    END IF;

    IF v_should_suspend THEN
        v_next_role := CASE
            WHEN v_target_role IN ('vendeur', 'vendeur_desactive', 'vendeur_pending') THEN 'vendeur_desactive'
            ELSE 'suspendu'
        END;
    ELSE
        v_next_role := CASE
            WHEN v_target_role IN ('vendeur', 'vendeur_desactive') OR COALESCE(TRIM(v_shop_name), '') <> '' THEN 'vendeur'
            ELSE 'acheteur'
        END;
    END IF;

    UPDATE public.profiles
    SET
        is_suspended = v_should_suspend,
        role = v_next_role,
        is_open = CASE WHEN v_next_role = 'vendeur' THEN TRUE ELSE FALSE END
    WHERE id = p_seller_id
    RETURNING * INTO v_row;

    BEGIN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, details)
        VALUES (
            v_caller,
            CASE WHEN v_should_suspend THEN 'ADMIN_SUSPEND_ACCOUNT' ELSE 'ADMIN_REACTIVATE_ACCOUNT' END,
            'profiles',
            p_seller_id::TEXT,
            jsonb_build_object('previous_role', v_target_role, 'next_role', v_next_role)
        );
    EXCEPTION WHEN OTHERS THEN NULL;
    END;

    RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_seller_suspension(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_seller_suspension(UUID, BOOLEAN) TO authenticated;

-- 3. Politique RLS UPDATE sur `public.profiles` (propriétaire ou SuperAdmin, sans auto-élévation)
DROP POLICY IF EXISTS "Modification profil propriétaire ou superadmin" ON public.profiles;
CREATE POLICY "Modification profil propriétaire ou superadmin"
ON public.profiles FOR UPDATE
TO authenticated
USING (
    auth.uid() = id
    OR public.is_super_admin(auth.uid())
)
WITH CHECK (
    (
        auth.uid() = id
        AND role <> 'superadmin'
    )
    OR (
        public.is_super_admin(auth.uid())
        AND role <> 'superadmin'
    )
);
