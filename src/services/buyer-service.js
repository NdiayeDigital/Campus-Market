/**
 * Service d'authentification et de profil pour les étudiants acheteurs (Campus Market).
 * Garantit que chaque commande est passée par un étudiant authentifié avec son email
 * institutionnel (@univ-thies.sn), tout en restant compatible avec les comptes vendeurs/superadmins.
 */

import { supabase } from './supabase.js';
import {
    assertLoginNotLocked,
    recordFailedLogin,
    clearFailedLogins,
    formatFailedLoginMessage,
} from '../utils/login-rate-limit.js';
import { isUniversityEmail, isValidSenegalPhone, assertStrongPassword } from '../utils/security.js';
import { SUPPORT_CONFIG } from '../config/support.js';
import { SUBSCRIPTION_PLANS, getMaxProductsForPlan } from '../config/subscription.js';
import { normalizeAmbassadorCode, validateAmbassadorCode } from './ambassador-service.js';

export const LOCAL_USER_CACHE_KEY = 'campus_market_cached_user';
export const LOCAL_BUYER_KEY = 'campus_market_last_buyer';

/**
 * Enregistre les coordonnées de l'acheteur dans le cache local pour pré-remplir le checkout.
 * @param {Object} profile
 */
function syncBuyerLocalPrefs(profile) {
    if (!profile || typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(LOCAL_USER_CACHE_KEY, JSON.stringify(profile));
        const buyerPrefs = {
            prenom: profile.prenom || '',
            nom: profile.nom || '',
            telephone: profile.telephone || '',
            pavillon: profile.pavillon || '',
            chambre: profile.chambre || '',
        };
        localStorage.setItem(LOCAL_BUYER_KEY, JSON.stringify(buyerPrefs));
    } catch {}
}

/**
 * Initie l'inscription d'un étudiant acheteur par code OTP à 6 chiffres (@univ-thies.sn).
 *
 * @param {Object} params
 * @param {string} params.email
 * @param {string} params.password
 * @param {string} params.prenom
 * @param {string} params.nom
 * @param {string} params.telephone
 * @param {string} [params.pavillon]
 * @param {string} [params.chambre]
 * @returns {Promise<{ email: string, status: 'otp_sent' }>}
 */
export async function registerBuyer({
    email,
    password,
    prenom,
    nom,
    telephone,
    pavillon = '',
    chambre = '',
    referredByCode = '',
}) {
    if (!email || !password || !prenom || !nom || !telephone) {
        throw new Error('Veuillez renseigner tous les champs obligatoires.');
    }

    if (!isUniversityEmail(email)) {
        throw new Error("L'adresse email doit obligatoirement se terminer par @univ-thies.sn");
    }

    if (!isValidSenegalPhone(telephone)) {
        throw new Error('Numéro de téléphone invalide. Renseignez un numéro sénégalais à 9 chiffres (ex: 77 123 45 67).');
    }

    assertStrongPassword(password);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPrenom = prenom.trim();
    const cleanNom = nom.trim();
    const cleanPhone = telephone.trim();
    const cleanPavillon = (pavillon && String(pavillon).trim()) || '';
    const cleanChambre = (chambre && String(chambre).trim()) || '';
    const cleanRefCode = normalizeAmbassadorCode(referredByCode);

    if (cleanRefCode) {
        const check = await validateAmbassadorCode({
            code: cleanRefCode,
            email: cleanEmail,
            phone: cleanPhone,
        });
        if (!check?.valid) {
            throw new Error(check?.message || 'Code ambassadeur invalide. Laissez le champ vide ou corrigez le code.');
        }
    }

    const { error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
            data: {
                prenom: cleanPrenom,
                nom: cleanNom,
                telephone: cleanPhone,
                pavillon: cleanPavillon,
                chambre: cleanChambre,
                role: 'acheteur',
                ...(cleanRefCode ? { referred_by_code: cleanRefCode } : {}),
            },
        },
    });

    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error(
                `Trop de demandes récentes. Veuillez patienter 60 secondes avant de redemander un code, ou contacter l'assistance au ${SUPPORT_CONFIG.phoneDisplay}.`
            );
        }
        throw new Error(otpError.message || "Erreur lors de l'envoi du code de confirmation.");
    }

    return {
        email: cleanEmail,
        status: 'otp_sent',
    };
}

/**
 * Vérifie le code OTP à 6 chiffres et finalise le compte acheteur (mot de passe + profil).
 * Préserve le rôle si le compte existe déjà en tant que vendeur ou superadmin.
 *
 * @param {Object} params
 * @param {string} params.email
 * @param {string} params.token
 * @param {string} [params.password]
 * @param {Object} [params.registrationData]
 * @returns {Promise<{ user: Object, profile: Object, session: Object }>}
 */
export async function verifyBuyerOtp({ email, token, password = null, registrationData = null }) {
    if (!email || !token) {
        throw new Error('Email et code de confirmation requis.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, '');

    if (cleanToken.length !== 6 || !/^\d{6}$/.test(cleanToken)) {
        throw new Error('Le code de confirmation doit comporter exactement 6 chiffres.');
    }

    let authUser = null;
    let authSession = null;

    const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
    });

    if (!verifyError && verifyData?.user) {
        authUser = verifyData.user;
        authSession = verifyData.session;
    } else {
        const { data: retryData, error: retryError } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: cleanToken,
            type: 'signup',
        });

        if (!retryError && retryData?.user) {
            authUser = retryData.user;
            authSession = retryData.session;
        } else {
            const errMsg = (verifyError && verifyError.message) || (retryError && retryError.message) || '';
            if (errMsg.toLowerCase().includes('expired')) {
                throw new Error("Ce code de confirmation a expiré. Veuillez cliquer sur 'Renvoyer un nouveau code'.");
            }
            throw new Error('Code de confirmation incorrect. Veuillez vérifier les 6 chiffres reçus par email.');
        }
    }

    if (!authUser) {
        throw new Error("Échec de confirmation de l'adresse email.");
    }

    if (password) {
        assertStrongPassword(password);
        const { error: pwdErr } = await supabase.auth.updateUser({ password });
        if (pwdErr) {
            throw new Error(
                pwdErr.message || "Votre email est vérifié, mais le mot de passe n'a pas pu être enregistré. Veuillez réessayer."
            );
        }
    }

    // Préserver un éventuel rôle vendeur/superadmin existant
    let existingProfile = null;
    try {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authUser.id)
            .maybeSingle();
        existingProfile = data;
    } catch {}

    const preservedRole =
        existingProfile?.role === 'superadmin' ||
        existingProfile?.role === 'vendeur' ||
        existingProfile?.role === 'amicale'
            ? existingProfile.role
            : 'acheteur';

    const userMeta = authUser.user_metadata || {};
    const profilePayload = {
        id: authUser.id,
        prenom: registrationData?.prenom || existingProfile?.prenom || userMeta.prenom || 'Étudiant',
        nom: registrationData?.nom || existingProfile?.nom || userMeta.nom || 'UIDT',
        telephone: registrationData?.telephone || existingProfile?.telephone || userMeta.telephone || '',
        email: cleanEmail,
        pavillon: registrationData?.pavillon || existingProfile?.pavillon || userMeta.pavillon || '',
        chambre: registrationData?.chambre || existingProfile?.chambre || userMeta.chambre || '',
        role: preservedRole,
    };

    let updatedProfile = null;
    try {
        const { data: profData, error: profErr } = await supabase
            .from('profiles')
            .upsert(profilePayload, { onConflict: 'id' })
            .select()
            .single();

        if (!profErr && profData) {
            updatedProfile = profData;
        } else {
            const basePayload = {
                id: authUser.id,
                prenom: profilePayload.prenom,
                nom: profilePayload.nom,
                telephone: profilePayload.telephone,
                email: cleanEmail,
                role: preservedRole,
            };
            const { data: fallbackData } = await supabase
                .from('profiles')
                .upsert(basePayload, { onConflict: 'id' })
                .select()
                .single();
            updatedProfile = fallbackData || profilePayload;
        }
    } catch {
        updatedProfile = existingProfile || profilePayload;
    }

    syncBuyerLocalPrefs(updatedProfile);

    return {
        user: authUser,
        profile: updatedProfile,
        session: authSession,
    };
}

/**
 * Renvoie un code OTP à 6 chiffres pour la confirmation d'inscription acheteur.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function resendBuyerOtp(email) {
    if (!email) throw new Error('Adresse email requise.');
    const cleanEmail = email.trim().toLowerCase();

    const { error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
        },
    });

    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error('Trop de demandes récentes. Veuillez patienter 60 secondes avant de demander un nouveau code.');
        }
        throw new Error(otpError.message || "Impossible de renvoyer le code pour le moment.");
    }

    return true;
}

/**
 * Connecte un étudiant (acheteur, vendeur ou superadmin) via email institutionnel et mot de passe.
 *
 * @param {Object} credentials
 * @param {string} credentials.email
 * @param {string} credentials.password
 * @returns {Promise<{ status: 'authenticated'|'needs_confirmation', user?: Object, profile?: Object, email?: string }>}
 */
export async function loginBuyer({ email, password }) {
    if (!email || !password) {
        throw new Error('Veuillez saisir votre email et votre mot de passe.');
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!isUniversityEmail(cleanEmail)) {
        throw new Error("Utilisez votre adresse email institutionnelle (@univ-thies.sn).");
    }

    assertLoginNotLocked(cleanEmail);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
    });

    if (authError) {
        if (authError.message && authError.message.toLowerCase().includes('email not confirmed')) {
            try {
                await resendBuyerOtp(cleanEmail);
            } catch {}
            return {
                status: 'needs_confirmation',
                email: cleanEmail,
            };
        }
        const status = recordFailedLogin(cleanEmail);
        throw new Error(formatFailedLoginMessage('Identifiants incorrects ou compte inexistant.', status));
    }

    clearFailedLogins(cleanEmail);
    const user = authData.user;
    let profile = null;
    try {
        const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();
        profile = data;
    } catch {}

    if (!profile) {
        const meta = user.user_metadata || {};
        profile = {
            id: user.id,
            prenom: meta.prenom || 'Étudiant',
            nom: meta.nom || 'UIDT',
            telephone: meta.telephone || '',
            email: user.email || cleanEmail,
            pavillon: meta.pavillon || '',
            chambre: meta.chambre || '',
            role: meta.role === 'vendeur_pending' ? 'vendeur_pending' : 'acheteur',
        };
    }

    if (
        profile.role === 'vendeur_desactive' ||
        profile.role === 'amicale_suspendue' ||
        profile.role === 'suspendu' ||
        profile.is_suspended === true
    ) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        throw new Error(`Ce compte est suspendu. Veuillez contacter le support au ${SUPPORT_CONFIG.phoneDisplay}.`);
    }

    syncBuyerLocalPrefs(profile);

    return {
        status: 'authenticated',
        user,
        profile,
    };
}

/**
 * Envoie un lien de réinitialisation de mot de passe pour un compte acheteur.
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function requestBuyerPasswordReset(email) {
    if (!email || !isUniversityEmail(email)) {
        throw new Error("Veuillez saisir votre adresse email institutionnelle (@univ-thies.sn).");
    }
    const cleanEmail = email.trim().toLowerCase();
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    });

    if (error) {
        throw new Error(error.message || "Impossible d'envoyer l'email de réinitialisation.");
    }
    return true;
}

/**
 * Récupère la session et le profil de l'utilisateur connecté (tous rôles confondus).
 * @returns {Promise<{ user: Object, profile: Object }|null>}
 */
export async function getCurrentUserSession() {
    try {
        let { data: { session } } = await supabase.auth.getSession();

        if (!session?.user && session?.refresh_token) {
            try {
                const { data: refreshData, error: refreshErr } = await supabase.auth.refreshSession();
                if (refreshData?.session?.user) {
                    session = refreshData.session;
                } else if (refreshErr) {
                    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
                    if (typeof localStorage !== 'undefined') {
                        try {
                            localStorage.removeItem(LOCAL_USER_CACHE_KEY);
                        } catch {}
                    }
                    return null;
                }
            } catch {
                return null;
            }
        }

        if (!session?.user) return null;

        let profile = null;
        try {
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .maybeSingle();
            profile = data;
        } catch {}

        if (!profile && typeof localStorage !== 'undefined') {
            try {
                const raw = localStorage.getItem(LOCAL_USER_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.id === session.user.id) {
                        profile = parsed;
                    }
                }
            } catch {}
        }

        if (!profile) {
            const meta = session.user.user_metadata || {};
            profile = {
                id: session.user.id,
                prenom: meta.prenom || 'Étudiant',
                nom: meta.nom || 'UIDT',
                telephone: meta.telephone || '',
                email: session.user.email || '',
                pavillon: meta.pavillon || '',
                chambre: meta.chambre || '',
                role: meta.role || 'acheteur',
            };
        }

        syncBuyerLocalPrefs(profile);

        return {
            user: session.user,
            profile,
        };
    } catch {
        return null;
    }
}

/**
 * Met à jour les informations modifiables du profil acheteur (Prénom, Nom, Pavillon, Chambre).
 * RÈGLE STRICTE : L'adresse email et le numéro de téléphone ne sont jamais modifiables ici.
 *
 * @param {Object} params
 * @param {string} params.prenom
 * @param {string} params.nom
 * @param {string} [params.pavillon]
 * @param {string} [params.chambre]
 * @returns {Promise<Object>} Profil mis à jour
 */
export async function updateBuyerProfile({ prenom, nom, pavillon = '', chambre = '' }) {
    const cleanPrenom = (prenom || '').trim();
    const cleanNom = (nom || '').trim();
    const cleanPavillon = (pavillon || '').trim();
    const cleanChambre = (chambre || '').trim();

    if (!cleanPrenom || !cleanNom) {
        throw new Error('Le prénom et le nom sont obligatoires.');
    }

    const { data: authData, error: authErr } = await supabase.auth.getUser();
    const userId = authData?.user?.id;
    if (authErr || !userId) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    const { data: updated, error: updateErr } = await supabase
        .from('profiles')
        .update({
            prenom: cleanPrenom,
            nom: cleanNom,
            pavillon: cleanPavillon,
            chambre: cleanChambre,
        })
        .eq('id', userId)
        .select()
        .single();

    if (updateErr) {
        throw new Error(updateErr.message || 'Impossible de mettre à jour votre profil.');
    }

    syncBuyerLocalPrefs(updated);
    return updated;
}

/**
 * Permet à un étudiant acheteur déjà authentifié (@univ-thies.sn vérifié par OTP)
 * d'ouvrir sa boutique vendeur sur Campus Market.
 *
 * @param {Object} params
 * @param {string} params.shopName
 * @param {string} [params.category='autres']
 * @param {string} [params.plan='decouverte']
 * @param {string} [params.pavillon]
 * @param {string} [params.chambre]
 * @returns {Promise<Object>} Profil vendeur activé
 */
export async function upgradeBuyerToSeller({
    shopName,
    category = 'autres',
    plan = 'decouverte',
    pavillon = '',
    chambre = '',
}) {
    const cleanShopName = (shopName || '').trim();
    if (!cleanShopName || cleanShopName.length < 2) {
        throw new Error('Veuillez saisir un nom de boutique valide (min. 2 caractères).');
    }

    const { data: authData, error: authErr } = await supabase.auth.getUser();
    const user = authData?.user;
    if (authErr || !user?.id) {
        throw new Error('Veuillez vous connecter avec votre compte @univ-thies.sn.');
    }

    const { data: existingProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

    if (
        existingProfile?.role === 'vendeur_desactive' ||
        existingProfile?.role === 'amicale_suspendue' ||
        existingProfile?.role === 'suspendu' ||
        existingProfile?.is_suspended === true
    ) {
        throw new Error(`Ce compte est suspendu. Contactez le support au ${SUPPORT_CONFIG.phoneDisplay}.`);
    }

    if (existingProfile?.role === 'amicale') {
        throw new Error('Ce compte est dédié à une amicale étudiante et ne peut pas devenir vendeur.');
    }

    const validPlan = SUBSCRIPTION_PLANS[plan] ? plan : 'decouverte';
    const maxProducts = getMaxProductsForPlan(validPlan);
    const nextRole = existingProfile?.role === 'superadmin' ? 'superadmin' : 'vendeur';

    const updatePayload = {
        shop_name: cleanShopName,
        shop_category: category || 'autres',
        subscription_plan: validPlan,
        max_products: maxProducts,
        subscription_status: validPlan === 'decouverte' ? 'decouverte' : 'active',
        role: nextRole,
        is_open: true,
        updated_at: new Date().toISOString(),
    };

    if (pavillon && pavillon.trim()) updatePayload.pavillon = pavillon.trim();
    if (chambre && chambre.trim()) updatePayload.chambre = chambre.trim();

    const { data: updated, error: updateErr } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', user.id)
        .select()
        .single();

    if (updateErr) {
        throw new Error(updateErr.message || "Impossible d'activer votre boutique pour le moment.");
    }

    syncBuyerLocalPrefs(updated);
    if (typeof localStorage !== 'undefined') {
        try {
            localStorage.setItem('campus_market_cached_seller', JSON.stringify(updated));
        } catch {}
    }
    return updated;
}

/**
 * Déconnecte proprement l'utilisateur courant et nettoie le cache local.
 */
export async function logoutBuyer() {
    try {
        await supabase.auth.signOut();
    } catch {}
    if (typeof localStorage !== 'undefined') {
        try {
            localStorage.removeItem(LOCAL_USER_CACHE_KEY);
            localStorage.removeItem('campus_market_cached_seller');
        } catch {}
    }
}
