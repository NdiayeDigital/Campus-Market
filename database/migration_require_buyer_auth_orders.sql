-- ====================================================================================
-- Campus Market — Migration Additive : Inscription / Authentification Acheteur Obligatoire
-- Fichier : database/migration_require_buyer_auth_orders.sql
-- ====================================================================================
-- RÈGLES DE PRODUCTION & SÉCURITÉ :
-- 1. Script strictement rétrocompatible et idempotent : les commandes historiques
--    existantes avec `buyer_id IS NULL` restent intactes et consultables par les
--    vendeurs et le superadmin.
-- 2. Désormais, toute NOUVELLE commande (`INSERT` sur `public.orders`) exige un
--    utilisateur authentifié (`TO authenticated`) avec `auth.uid() = buyer_id`.
-- 3. Le trigger `handle_new_user()` conserve le rôle `'acheteur'` par défaut et
--    enregistre les coordonnées de campus (`pavillon`, `chambre`) si fournies.
-- ====================================================================================

-- 1. Sécurisation de la politique d'insertion sur `public.orders`
DROP POLICY IF EXISTS "Les acheteurs créent des commandes" ON public.orders;

CREATE POLICY "Les acheteurs créent des commandes"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = buyer_id
);

-- 2. Mise à jour rétrocompatible de `handle_new_user()` pour inclure pavillon/chambre si présents
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pavillon TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS chambre TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    assigned_role TEXT;
    chosen_plan TEXT;
    prod_limit INTEGER;
    user_shop_name TEXT;
    user_shop_cat TEXT;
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
        is_open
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
        true
    )
    ON CONFLICT (id) DO UPDATE
    SET
        prenom = EXCLUDED.prenom,
        nom = EXCLUDED.nom,
        email = COALESCE(EXCLUDED.email, public.profiles.email),
        pavillon = CASE WHEN COALESCE(EXCLUDED.pavillon, '') <> '' THEN EXCLUDED.pavillon ELSE public.profiles.pavillon END,
        chambre = CASE WHEN COALESCE(EXCLUDED.chambre, '') <> '' THEN EXCLUDED.chambre ELSE public.profiles.chambre END,
        telephone = CASE WHEN COALESCE(EXCLUDED.telephone, '') <> '' THEN EXCLUDED.telephone ELSE public.profiles.telephone END,
        role = CASE
            WHEN public.profiles.role = 'superadmin' THEN 'superadmin'
            WHEN public.profiles.role = 'vendeur' THEN 'vendeur'
            ELSE assigned_role
        END;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
