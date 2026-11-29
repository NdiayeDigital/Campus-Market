-- ====================================================================================
-- Campus Market — Migration Additive : Verrouillage Email & Téléphone sur `profiles`
-- Fichier : database/migration_lock_profile_contact_fields.sql
-- ====================================================================================
-- RÈGLE DE SÉCURITÉ :
-- 1. Un utilisateur (acheteur ou vendeur) peut modifier son prénom, nom, pavillon,
--    chambre, etc., mais ne doit JAMAIS pouvoir modifier son adresse email (@univ-thies.sn)
--    ni son numéro de téléphone une fois son compte créé.
-- 2. Seul un SuperAdmin (ou une opération système sans auth.uid() comme le trigger
--    d'inscription) peut modifier ces champs.
-- ====================================================================================

CREATE OR REPLACE FUNCTION public.protect_profile_contact_fields()
RETURNS TRIGGER AS $$
BEGIN
    -- Autoriser les opérations internes/admin (SQL Editor, triggers système, SuperAdmin)
    IF auth.uid() IS NULL OR public.is_super_admin(auth.uid()) THEN
        RETURN NEW;
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email THEN
        RAISE EXCEPTION 'Votre adresse email institutionnelle ne peut pas être modifiée.';
    END IF;

    IF OLD.telephone IS NOT NULL AND TRIM(OLD.telephone) <> '' AND NEW.telephone IS DISTINCT FROM OLD.telephone THEN
        RAISE EXCEPTION 'Votre numéro de téléphone ne peut pas être modifié.';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS tr_protect_profile_contact_fields ON public.profiles;
CREATE TRIGGER tr_protect_profile_contact_fields
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_contact_fields();
