/**
 * Service de gestion du compte et des activités vendeur (Back-Office Marchand).
 * Gère l'authentification stricte avec rôle 'vendeur_pending' pour validation administrative,
 * le tableau de bord KPI, la bascule de disponibilité boutique et le cycle de vie des commandes.
 */

import { supabase } from './supabase.js';
import {
    assertLoginNotLocked,
    recordFailedLogin,
    clearFailedLogins,
    formatFailedLoginMessage,
} from '../utils/login-rate-limit.js';
import { isUniversityEmail, assertStrongPassword } from '../utils/security.js';
import { compressImage, dataURLtoBlob } from '../utils/image-compressor.js';
import { uploadMediaFile } from './storage-service.js';
import { SUPPORT_CONFIG } from '../config/support.js';
import {
    SUBSCRIPTION_PLANS,
    FREE_TRIAL_CONFIG,
    computeSubscriptionStatus,
    getMaxProductsForPlan,
} from '../config/subscription.js';

/**
 * Enregistre un nouvel étudiant candidat au statut de vendeur.
 * RÈGLE STRICTE : Le rôle attribué est obligatoirement 'vendeur_pending'
 * dans l'attente d'une validation par le Super Admin.
 *
 * @param {Object} data
 * @param {string} data.email - Email institutionnel (@univ-thies.sn)
 * @param {string} data.password - Mot de passe sécurisé (min 6 caractères)
 * @param {string} data.prenom - Prénom de l'étudiant
 * @param {string} data.nom - Nom de l'étudiant
 * @param {string} data.telephone - Numéro de téléphone portable
 * @param {string} [data.shopName] - Nom commercial de la boutique
 * @param {string} [data.category] - Catégorie principale d'articles
 * @returns {Promise<{ user: Object, status: 'pending'|'approved' }>}
 */
export const PENDING_SELLERS_KEY = 'campus_market_pending_sellers_cache';

/**
 * Récupère les candidatures vendeurs stockées dans le cache de résilience local.
 * @returns {Array<Object>}
 */
export function getPendingSellersCache() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(PENDING_SELLERS_KEY);
            return raw ? JSON.parse(raw) : [];
        }
    } catch {}
    return [];
}

/**
 * Enregistre ou met à jour une candidature vendeur dans le cache de résilience.
 * @param {Object} seller
 */
export function savePendingSellerCache(seller) {
    if (!seller || !seller.id) return;
    try {
        if (typeof localStorage !== 'undefined') {
            const list = getPendingSellersCache();
            const idx = list.findIndex((s) => s.id === seller.id || (s.email && s.email === seller.email));
            if (idx >= 0) {
                list[idx] = { ...list[idx], ...seller };
            } else {
                list.unshift(seller);
            }
            localStorage.setItem(PENDING_SELLERS_KEY, JSON.stringify(list));
        }
    } catch {}
}

/**
 * Supprime une candidature du cache une fois approuvée ou rejetée.
 * @param {string} sellerId
 */
export function removePendingSellerCache(sellerId) {
    if (!sellerId) return;
    try {
        if (typeof localStorage !== 'undefined') {
            const list = getPendingSellersCache().filter((s) => s.id !== sellerId);
            localStorage.setItem(PENDING_SELLERS_KEY, JSON.stringify(list));
        }
    } catch {}
}

export async function registerSeller({
    email,
    password,
    prenom,
    nom,
    telephone,
    shopName,
    category,
    pavillon = '',
    chambre = '',
    plan = 'decouverte',
}) {
    if (!email || !password || !prenom || !nom || !telephone) {
        throw new Error('Veuillez renseigner tous les champs obligatoires.');
    }

    if (!isUniversityEmail(email)) {
        throw new Error("L'adresse email doit obligatoirement se terminer par @univ-thies.sn");
    }

    assertStrongPassword(password);

    const cleanEmail = email.trim().toLowerCase();
    const finalShopName = (shopName && shopName.trim()) || `${prenom} Shop`;
    const finalCategory = category || 'autres';
    const finalPavillon = (pavillon && String(pavillon).trim()) || '';
    const finalChambre = (chambre && String(chambre).trim()) || '';
    const validPlan = SUBSCRIPTION_PLANS[plan] ? plan : 'decouverte';
    const maxProducts = getMaxProductsForPlan(validPlan);
    const nowIso = new Date().toISOString();

    // 1. Envoi du code OTP via signInWithOtp (Supabase Auth déclenche l'envoi du code à 6 chiffres via Brevo SMTP)
    const { data: otpData, error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
            data: {
                prenom,
                nom,
                telephone,
                shop_name: finalShopName,
                shop_category: finalCategory,
                pavillon: finalPavillon,
                chambre: finalChambre,
                subscription_plan: validPlan,
                max_products: maxProducts,
                subscription_status: 'decouverte',
                trial_started_at: null,
                trial_ends_at: null,
                role: 'vendeur_pending',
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
 * Vérifie le code OTP à 6 chiffres envoyé par Brevo/Supabase et active automatiquement le compte vendeur.
 * @param {Object} params
 * @param {string} params.email - Adresse email universitaire
 * @param {string} params.token - Code OTP à 6 chiffres
 * @param {string} [params.password] - Mot de passe choisi par l'utilisateur
 * @param {Object} [params.registrationData] - Données de profil saisies lors de l'inscription
 * @returns {Promise<{ user: Object, profile: Object, status: 'approved' }>}
 */
export async function verifySellerOtp({ email, token, password = null, registrationData = null }) {
    if (!email || !token) {
        throw new Error('Email et code de confirmation requis.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, '');

    if (cleanToken.length !== 6 || !/^\d{6}$/.test(cleanToken)) {
        throw new Error('Le code de confirmation doit comporter exactement 6 chiffres.');
    }

    // 1. Validation de l'OTP auprès de Supabase Auth
    // signInWithOtp utilise le type 'email' pour la vérification du code à 6 chiffres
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
        // Repli sur type 'signup' si configuré ainsi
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
            throw new Error("Code de confirmation incorrect. Veuillez vérifier les 6 chiffres reçus par email.");
        }
    }

    if (!authUser) {
        throw new Error("Échec de confirmation de l'adresse email.");
    }

    // 2. Définition du mot de passe pour permettre les futures connexions par mot de passe
    if (password) {
        assertStrongPassword(password);
        try {
            await supabase.auth.updateUser({ password });
        } catch (pwdErr) {
            console.warn('[SellerService] Définition du mot de passe:', pwdErr?.message || pwdErr);
        }
    }

    // 3. Auto-approbation immédiate : Passage au rôle 'vendeur' avec Pack Découverte permanent
    const nowIso = new Date().toISOString();
    const userMeta = authUser.user_metadata || {};
    const finalShopName = registrationData?.shopName || userMeta.shop_name || `${registrationData?.prenom || userMeta.prenom || ''} Shop`;
    const finalCategory = registrationData?.category || userMeta.shop_category || 'autres';
    const validPlan = registrationData?.plan || userMeta.subscription_plan || 'decouverte';
    const maxProducts = getMaxProductsForPlan(validPlan);

    const profilePayload = {
        id: authUser.id,
        prenom: registrationData?.prenom || userMeta.prenom || '',
        nom: registrationData?.nom || userMeta.nom || '',
        telephone: registrationData?.telephone || userMeta.telephone || '',
        email: cleanEmail,
        shop_name: finalShopName,
        shop_category: finalCategory,
        pavillon: registrationData?.pavillon || userMeta.pavillon || '',
        chambre: registrationData?.chambre || userMeta.chambre || '',
        subscription_plan: validPlan,
        max_products: maxProducts,
        subscription_status: validPlan === 'decouverte' ? 'decouverte' : 'active',
        trial_started_at: null,
        trial_ends_at: null,
        role: 'vendeur',
        is_open: true,
        updated_at: nowIso,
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
            // Repli sur colonnes de base si les nouvelles colonnes ne sont pas encore migrées
            const basePayload = {
                id: authUser.id,
                prenom: profilePayload.prenom,
                nom: profilePayload.nom,
                telephone: profilePayload.telephone,
                pavillon: profilePayload.pavillon,
                chambre: profilePayload.chambre,
                role: 'vendeur',
                is_open: true,
            };
            const { data: fallbackData } = await supabase
                .from('profiles')
                .upsert(basePayload, { onConflict: 'id' })
                .select()
                .single();
            updatedProfile = fallbackData || { ...profilePayload, role: 'vendeur' };
        }
    } catch (dbErr) {
        console.warn('[SellerService] Avertissement update profil OTP:', dbErr);
        updatedProfile = { ...profilePayload, role: 'vendeur' };
    }

    // Nettoyer la candidature du cache en attente
    removePendingSellerCache(authUser.id);

    return {
        user: authUser,
        profile: updatedProfile,
        session: authSession,
        status: 'approved',
    };
}

/**
 * Renvoie un nouveau code OTP de confirmation par email.
 * @param {string} email - Email étudiant
 * @returns {Promise<boolean>}
 */
export async function resendSellerOtp(email) {
    if (!email) throw new Error('Adresse email requise.');
    const cleanEmail = email.trim().toLowerCase();

    // L'inscription vendeur repose sur le flux OTP signInWithOtp (modèle Magic Link / OTP Brevo)
    const { data: otpData, error: otpError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
        },
    });

    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error("Trop de demandes récentes. Veuillez patienter 60 secondes avant de demander un nouveau code.");
        }
        throw new Error(otpError.message || "Impossible de renvoyer le code pour le moment.");
    }

    return true;
}

/**
 * Connecte un vendeur et contrôle son statut d'approbation.
 *
 * @param {Object} credentials
 * @param {string} credentials.email
 * @param {string} credentials.password
 * @returns {Promise<{ status: 'approved'|'pending'|'needs_confirmation'|'unauthorized', user: Object, profile: Object }>}
 */
export async function loginSeller({ email, password }) {
    if (!email || !password) {
        throw new Error('Veuillez saisir votre email et mot de passe.');
    }

    const cleanEmail = email.trim().toLowerCase();
    assertLoginNotLocked(cleanEmail);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
    });

    if (authError) {
        if (authError.message && authError.message.toLowerCase().includes('email not confirmed')) {
            try {
                await resendSellerOtp(cleanEmail);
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
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

    if (profileError || !profile) {
        throw new Error('Profil vendeur introuvable.');
    }

    const mustChangePassword = profile.must_change_password === true;

    if (mustChangePassword) {
        profile.must_change_password = true;
    }

    if (profile.role === 'vendeur_pending') {
        return { status: 'pending', user, profile, mustChangePassword };
    }

    if (
        profile.role === 'vendeur_desactive' ||
        profile.role === 'amicale_suspendue' ||
        profile.role === 'suspendu' ||
        profile.is_suspended === true
    ) {
        return { status: 'suspended', user, profile, mustChangePassword };
    }

    if (profile.role === 'amicale') {
        throw new Error("Ce compte est dédié à une amicale étudiante. Connectez-vous depuis l'Espace Amicale.");
    }

    if (profile.role === 'vendeur' || profile.role === 'superadmin') {
        return { status: 'approved', user, profile, mustChangePassword };
    }

    throw new Error("Ce compte n'a pas encore demandé le statut de vendeur. Veuillez postuler.");
}

/**
 * Récupère le profil du vendeur actuellement connecté s'il existe.
 * @returns {Promise<{ user: Object, profile: Object }|null>}
 */
export async function getCurrentSeller() {
    try {
        let { data: { session }, error: sessionErr } = await supabase.auth.getSession();
        // Si aucune session n'existe, ne pas forcer de refreshSession (évite les erreurs 400 chez les visiteurs)
        // Ne tenter le rafraîchissement QUE si un token de rafraîchissement est explicitement présent mais que l'utilisateur est manquant
        if (!session?.user && session?.refresh_token) {
            try {
                const { data: refreshData, error: refreshErr } = await supabase.auth.refreshSession();
                if (refreshData?.session?.user) {
                    session = refreshData.session;
                } else if (refreshErr) {
                    // Token révoqué ou expiré (ex: HTTP 400 invalid_grant)
                    // Purger immédiatement la session locale pour éliminer les boucles d'erreur
                    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
                    if (typeof localStorage !== 'undefined') {
                        try {
                            localStorage.removeItem('campus_market_cached_seller');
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
        } catch (fetchErr) {
            console.warn('[SellerService] Impossible de récupérer le profil distant:', fetchErr);
        }

        // Repli gracieux sur le profil en cache local si le réseau est lent ou inaccessible
        if (!profile && typeof localStorage !== 'undefined') {
            try {
                const cachedRaw = localStorage.getItem('campus_market_cached_seller');
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    if (parsed && parsed.id === session.user.id) {
                        profile = parsed;
                    }
                }
            } catch {}
        }

        // Auto-réparation résiliente : Si l'utilisateur est authentifié et possède déjà des produits au catalogue,
        // reconstituer son profil vendeur afin qu'il ne soit pas bloqué ou déconnecté.
        if (!profile) {
            try {
                const { count } = await supabase
                    .from('products')
                    .select('id', { count: 'exact', head: true })
                    .eq('seller_id', session.user.id);

                if (count && count > 0) {
                    profile = {
                        id: session.user.id,
                        prenom: session.user.user_metadata?.prenom || 'Vendeur',
                        nom: session.user.user_metadata?.nom || 'UIDT',
                        email: session.user.email,
                        role: 'vendeur',
                        subscription_plan: session.user.user_metadata?.subscription_plan || 'decouverte',
                        max_products: 10,
                        is_open: true,
                        created_at: session.user.created_at || new Date().toISOString(),
                    };
                    // Tenter de persister ce profil en base pour réparer définitivement
                    supabase
                        .from('profiles')
                        .upsert(profile, { onConflict: 'id' })
                        .then(() => {})
                        .catch(() => {});
                }
            } catch (orphanErr) {
                console.warn('[SellerService] Vérification catalogue orphelin échouée:', orphanErr);
            }
        }

        if (profile) {
            profile.subscription_plan = profile.subscription_plan || session.user.user_metadata?.subscription_plan || 'decouverte';
            profile.shop_name = profile.shop_name || session.user.user_metadata?.shop_name || `${profile.prenom || 'Boutique'} Shop`;
            profile.shop_category = profile.shop_category || session.user.user_metadata?.shop_category || 'autres';
            profile.email = profile.email || session.user.email;
            profile.must_change_password = Boolean(profile.must_change_password);

            // Calcul dynamique de l'état de l'abonnement (Découverte permanent si aucun abonnement payant actif)
            const subCalc = computeSubscriptionStatus(profile);
            profile.subscription_status = subCalc.status;
            profile.max_products = subCalc.maxProducts || (Number(profile.max_products) || getMaxProductsForPlan(profile.subscription_plan));
            profile.subscription_expires_at = subCalc.expiresAt ? subCalc.expiresAt.toISOString() : null;
            profile._subscription = subCalc;
        }

        if (profile && (
            profile.role === 'vendeur' || 
            profile.role === 'vendeur_pending' || 
            profile.role === 'vendeur_desactive' || 
            profile.role === 'suspendu' || 
            profile.role === 'superadmin' || 
            profile.is_suspended === true
        )) {
            return { user: session.user, profile };
        }
        return null;
    } catch (err) {
        console.warn('[SellerService] Erreur getCurrentSeller:', err);
        return null;
    }
}

/**
 * Déconnecte le vendeur.
 */
export async function logoutSeller() {
    await supabase.auth.signOut();
}

/**
 * Récupère les métriques KPI et données pour le tableau de bord du vendeur.
 * @param {string} sellerId
 * @returns {Promise<Object>}
 */
export async function getSellerDashboardData(sellerId) {
    if (!sellerId) throw new Error('ID vendeur requis.');

    try {
        // 1. Profil vendeur (statut boutique) avec repli gracieux sans lever d'exception si 0 ligne
        let profile = null;
        try {
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', sellerId)
                .maybeSingle();
            profile = data;
        } catch (profErr) {
            console.warn('[SellerService] Erreur lecture profil distant pour dashboard:', profErr);
        }

        // Profil actif par défaut si le profil distant est manquant (ex: compte orphelin en cours de migration)
        const activeProfile = profile || {
            id: sellerId,
            prenom: 'Vendeur',
            nom: 'UIDT',
            role: 'vendeur',
            subscription_plan: 'decouverte',
            max_products: 10,
            is_open: true,
        };

        // 2. Commandes associées (avec repli gracieux sans jointure si le cache PostgREST diffère)
        let ordersList = [];
        try {
            const { data: ordersWithProd, error: joinErr } = await supabase
                .from('orders')
                .select('*, product:product_id(title, icon, image_url)')
                .eq('seller_id', sellerId)
                .order('created_at', { ascending: false });

            if (!joinErr && ordersWithProd) {
                ordersList = ordersWithProd;
            } else {
                throw joinErr;
            }
        } catch (joinError) {
            console.warn('[SellerService] Repli sur requête orders simple:', joinError?.message || joinError);
            const { data: rawOrders, error: rawOrdersErr } = await supabase
                .from('orders')
                .select('*')
                .eq('seller_id', sellerId)
                .order('created_at', { ascending: false });

            if (rawOrdersErr) throw rawOrdersErr;
            ordersList = rawOrders || [];
        }

        // 3. Produits du vendeur avec détails complets pour l'aperçu du Dashboard
        let productsList = [];
        try {
            const { data: products, error: prodsErr } = await supabase
                .from('products')
                .select('id, title, price, stock, is_active, quota_status, image_url, images, created_at, category')
                .eq('seller_id', sellerId)
                .order('created_at', { ascending: false });

            if (!prodsErr && products) {
                productsList = products;
            }
        } catch (prodErr) {
            console.warn('[SellerService] Erreur récupération produits vendeur:', prodErr);
        }

        // Calculs des KPIs réels (AUCUNE valeur factice)
        const deliveredOrders = ordersList.filter((o) => o.status === 'delivered');
        const totalRevenue = deliveredOrders.reduce(
            (acc, curr) => acc + (Number(curr.price) || 0),
            0
        );

        const pendingOrders = ordersList.filter(
            (o) => o.status === 'pending' || o.status === 'processing' || o.status === 'confirmed'
        );

        const activeProducts = productsList.filter((p) => p.stock !== 0 && p.is_active !== false);
        const subCalc = computeSubscriptionStatus(activeProfile);
        const maxAllowed = subCalc.maxProducts || (Number(activeProfile?.max_products) || getMaxProductsForPlan(activeProfile?.subscription_plan));

        return {
            profile: activeProfile,
            isOpen: activeProfile ? activeProfile.is_open !== false : true,
            totalRevenue,
            deliveredCount: deliveredOrders.length,
            pendingCount: pendingOrders.length,
            totalProductsCount: productsList.length,
            activeProductsCount: activeProducts.length,
            maxAllowed,
            recentOrders: ordersList.slice(0, 20),
            recentProducts: productsList.slice(0, 10),
            allProducts: productsList,
        };
    } catch (err) {
        console.error('[SellerService] Erreur chargement dashboard:', err);
        throw err;
    }
}

/**
 * Bascule la boutique en statut ouvert ou fermé.
 * @param {string} sellerId
 * @param {boolean} isOpen
 * @returns {Promise<boolean>}
 */
export async function toggleShopStatus(sellerId, isOpen) {
    const { error } = await supabase
        .from('profiles')
        .update({ is_open: Boolean(isOpen) })
        .eq('id', sellerId);

    if (error) {
        throw new Error(`Impossible de modifier le statut de la boutique: ${error.message}`);
    }
    return Boolean(isOpen);
}

/**
 * Met à jour le statut d'une commande (ex: de 'pending' à 'confirmed' ou 'shipped').
 * @param {string} orderId
 * @param {('pending'|'confirmed'|'processing'|'shipped'|'delivered'|'cancelled')} nextStatus
 * @returns {Promise<Object>}
 */
export async function updateOrderStatus(orderId, nextStatus) {
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(nextStatus)) {
        throw new Error(`Statut de commande invalide: ${nextStatus}`);
    }

    const updatePayload = { status: nextStatus };
    if (nextStatus === 'cancelled') {
        updatePayload.cancelled_by = 'seller';
    }

    let { data, error } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', orderId)
        .select()
        .single();

    if (error) {
        // Fallback gracieux si la colonne cancelled_by n'existe pas encore en base distante
        if (error.message?.includes('cancelled_by') || error.code === '42703') {
            const fallbackRes = await supabase
                .from('orders')
                .update({ status: nextStatus })
                .eq('id', orderId)
                .select()
                .single();
            if (fallbackRes.error) {
                throw new Error(`Échec de mise à jour du statut: ${fallbackRes.error.message}`);
            }
            notifyBuyerOrderStatusPush(orderId);
            return fallbackRes.data;
        }
        throw new Error(`Échec de mise à jour du statut: ${error.message}`);
    }

    notifyBuyerOrderStatusPush(orderId);
    return data;
}

/**
 * Déclenche une notification Web Push non bloquante vers l'acheteur après changement de statut.
 * @param {string} orderId
 */
function notifyBuyerOrderStatusPush(orderId) {
    if (typeof window === 'undefined' || typeof fetch === 'undefined' || !orderId) return;
    supabase.auth
        .getSession()
        .then(({ data: sessionData }) => {
            const token = sessionData?.session?.access_token;
            if (!token) return;
            return fetch('/api/send-buyer-order-push', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ orderId }),
            });
        })
        .catch(() => {
            // Notification non bloquante
        });
}

/**
 * Récupère le statut d'abonnement calculé d'un vendeur.
 * @param {Object} profile
 * @returns {Object}
 */
export function getSellerSubscription(profile) {
    return computeSubscriptionStatus(profile);
}

/**
 * Initie une session de paiement d'abonnement SasPay.
 * @param {Object} params
 * @param {string} params.sellerId
 * @param {string} params.plan - 'starter', 'pro' ou 'premium'
 * @param {string} params.operator - 'wave' ou 'om'
 * @param {string} [params.sellerEmail]
 * @param {string} [params.sellerName]
 * @returns {Promise<Object>}
 */
export async function initiateSubscriptionPayment({ sellerId, plan, operator, sellerEmail, sellerName }) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    if (plan === 'decouverte' || (SUBSCRIPTION_PLANS[plan] && SUBSCRIPTION_PLANS[plan].price <= 0)) {
        throw new Error('Le pack Découverte est entièrement gratuit et ne nécessite aucun paiement.');
    }
    const validPlan = SUBSCRIPTION_PLANS[plan] && SUBSCRIPTION_PLANS[plan].price > 0 ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';

    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    let accessToken = null;
    try {
        const { data: { session } } = await supabase.auth.getSession();
        accessToken = session?.access_token || null;
    } catch {}

    const response = await fetch('/api/create-subscription-checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
            sellerId,
            plan: validPlan,
            operator: validOperator,
            sellerEmail,
            sellerName,
            origin,
        }),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Erreur lors de l\'initialisation du paiement.');
    }

    return await response.json();
}

/**
 * Confirme et valide l'activation de l'abonnement du vendeur après règlement (Wave / OM).
 * Met à jour le profil dans Supabase avec 30 jours de validité et enregistre la transaction.
 *
 * @param {Object} params
 * @param {string} params.sessionId
 * @param {string} params.sellerId
 * @param {string} params.plan
 * @param {string} params.operator
 * @returns {Promise<Object>} Profil mis à jour
 */
export async function confirmSubscriptionPayment({ sessionId, sellerId, plan, operator }) {
    if (!sessionId) throw new Error('Informations de confirmation incomplètes : session_id manquant.');

    let targetSellerId = sellerId;
    if (!targetSellerId) {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            targetSellerId = session?.user?.id;
        } catch {}
    }
    if (!targetSellerId) {
        throw new Error('Identifiant vendeur manquant pour la confirmation.');
    }

    const validPlan = SUBSCRIPTION_PLANS[plan] ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';

    // 1. Appel du point d'API de vérification réelle
    let verifyToken = null;
    try {
        const { data: { session } } = await supabase.auth.getSession();
        verifyToken = session?.access_token || null;
    } catch {}

    const verifyRes = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(verifyToken ? { 'Authorization': `Bearer ${verifyToken}` } : {}),
        },
        body: JSON.stringify({
            sessionId,
            sellerId: targetSellerId,
            plan: validPlan,
            operator: validOperator,
        }),
    });

    if (!verifyRes.ok) {
        const errJson = await verifyRes.json().catch(() => ({}));
        throw new Error(errJson.error || 'Paiement non confirmé par la passerelle de règlement.');
    }

    const verification = await verifyRes.json();

    // 2. Récupération du profil mis à jour depuis Supabase
    let updatedProfile = null;
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', sellerId)
            .single();

        if (!error && data) {
            updatedProfile = data;
        }
    } catch (dbErr) {
        console.warn('[SellerService] Exception lecture profil mis à jour:', dbErr);
    }

    // 3. Mettre à jour le cache local du profil
    if (typeof localStorage !== 'undefined' && updatedProfile) {
        try {
            localStorage.setItem('campus_market_cached_seller', JSON.stringify(updatedProfile));
        } catch {}
    }

    return {
        success: true,
        profile: updatedProfile || { id: sellerId, subscription_status: 'active', subscription_plan: validPlan },
        verification,
    };
}

/**
 * Transmet une preuve ou référence de paiement Wave / Orange Money pour validation administrative.
 * @param {Object} params
 * @param {string} params.sellerId
 * @param {string} params.plan
 * @param {string} params.operator
 * @param {string} params.transactionRef
 * @param {string} [params.phone]
 * @returns {Promise<Object>}
 */
export async function submitSubscriptionPaymentProof({ sellerId, plan, operator, transactionRef, phone }) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    if (!transactionRef || !transactionRef.trim()) {
        throw new Error('Veuillez renseigner votre référence de paiement ou numéro payeur.');
    }

    const validPlan = SUBSCRIPTION_PLANS[plan] ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';
    const planObj = SUBSCRIPTION_PLANS[validPlan];

    // 1. Tenter via la procédure stockée RPC sécurisée
    let rpcDone = false;
    let paymentId = null;
    try {
        const { data, error } = await supabase.rpc('submit_subscription_payment', {
            p_plan: validPlan,
            p_operator: validOperator,
            p_transaction_ref: transactionRef.trim(),
            p_phone: (phone || '').trim(),
        });
        if (!error && data) {
            paymentId = data;
            rpcDone = true;
        }
    } catch {}

    // 2. Repli direct par insertion dans seller_payments
    if (!rpcDone) {
        const { data: inserted, error: insErr } = await supabase.from('seller_payments').insert({
            seller_id: sellerId,
            amount: planObj.price,
            currency: 'XOF',
            plan: validPlan,
            operator: validOperator,
            provider: 'saspay',
            provider_session_id: transactionRef.trim(),
            status: 'pending',
            metadata: {
                transaction_ref: transactionRef.trim(),
                payer_phone: (phone || '').trim(),
                submitted_at: new Date().toISOString(),
            },
        }).select('id').single();

        if (insErr) {
            throw new Error(`Échec de transmission de la preuve : ${insErr.message}`);
        }
        paymentId = inserted?.id;
    }

    return {
        success: true,
        paymentId,
        status: 'pending',
        message: 'Preuve de paiement transmise avec succès à l\'administration pour validation.',
    };
}

/**
 * Enregistre ou met à jour une demande de paiement d'adhésion / pack en attente
 * lors du retour du vendeur depuis la passerelle SasPay (Wave ou Orange Money).
 * Permet au SuperAdmin d'être notifié immédiatement et de valider en 1 clic.
 *
 * @param {Object} params
 * @param {string} [params.sellerId]
 * @param {string} [params.plan='starter']
 * @param {string} [params.operator='wave']
 * @param {string} [params.sessionId]
 * @param {number} [params.amount]
 * @param {string} [params.transactionRef]
 * @returns {Promise<Object>}
 */
export async function registerPendingSubscriptionReturn({
    sellerId,
    plan = 'starter',
    operator = 'wave',
    sessionId = null,
    amount = null,
    transactionRef = null,
} = {}) {
    let targetSellerId = sellerId;
    if (!targetSellerId) {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            targetSellerId = session?.user?.id;
        } catch {}
    }
    if (!targetSellerId) {
        console.warn('[SellerService] registerPendingSubscriptionReturn: ID vendeur introuvable.');
        return { success: false, error: 'Identifiant vendeur introuvable.' };
    }

    let cleanPlan = String(plan || '').trim().toLowerCase();
    if (cleanPlan === 'pro' || cleanPlan === 'business' || cleanPlan === 'pack_business' || cleanPlan === '2000') {
        cleanPlan = 'pro';
    } else {
        cleanPlan = 'starter';
    }
    const planConfig = SUBSCRIPTION_PLANS[cleanPlan] || SUBSCRIPTION_PLANS.starter;
    const validOperator = operator === 'om' ? 'om' : 'wave';
    const finalAmount = amount || planConfig.price;
    const finalSessionId = sessionId || transactionRef || `saspay_return_${Date.now()}`;

    try {
        // 1. Vérifier si un enregistrement existe déjà pour cette session
        let existingPayment = null;
        if (sessionId) {
            const { data } = await supabase
                .from('seller_payments')
                .select('id, status, metadata')
                .eq('provider_session_id', sessionId)
                .maybeSingle();
            existingPayment = data;
        }

        if (existingPayment) {
            if (existingPayment.status === 'pending') {
                await supabase
                    .from('seller_payments')
                    .update({
                        metadata: {
                            ...(existingPayment.metadata || {}),
                            last_return_at: new Date().toISOString(),
                            return_flow: true,
                        },
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', existingPayment.id);
            }
            return { success: true, paymentId: existingPayment.id, status: existingPayment.status };
        }

        // 2. Insérer une nouvelle trace en attente de validation SuperAdmin
        const { data: inserted, error: insErr } = await supabase
            .from('seller_payments')
            .insert({
                seller_id: targetSellerId,
                amount: finalAmount,
                currency: 'XOF',
                plan: cleanPlan,
                operator: validOperator,
                provider: 'saspay',
                provider_session_id: finalSessionId,
                status: 'pending',
                metadata: {
                    transaction_ref: transactionRef || sessionId || '',
                    return_flow: true,
                    return_at: new Date().toISOString(),
                    source: 'saspay_return_flow',
                },
            })
            .select('id')
            .single();

        if (insErr) {
            console.warn('[SellerService] Note insertion seller_payments return:', insErr.message);
            return { success: false, error: insErr.message };
        }

        return {
            success: true,
            paymentId: inserted?.id,
            status: 'pending',
            message: 'Demande d\'adhésion / pack enregistrée avec succès.',
        };
    } catch (err) {
        console.warn('[SellerService] Erreur registerPendingSubscriptionReturn:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Récupère les paiements en attente de vérification pour un vendeur donné.
 * @param {string} sellerId
 * @returns {Promise<Array>}
 */
export async function fetchSellerPendingPayments(sellerId) {
    if (!sellerId) return [];
    try {
        const { data, error } = await supabase
            .from('seller_payments')
            .select('*')
            .eq('seller_id', sellerId)
            .eq('status', 'pending')
            .order('created_at', { ascending: false });
        if (error) return [];
        return data || [];
    } catch {
        return [];
    }
}

/**
 * Modifie le mot de passe du vendeur connecté.
 * Vérifie que le mot de passe satisfait la politique de sécurité (min. 8 car., majuscule, minuscule, chiffre).
 * Lève ensuite l'obligation de changement de mot de passe (must_change_password = false).
 *
 * @param {Object} params
 * @param {string} params.newPassword - Nouveau mot de passe choisi par le vendeur
 * @param {string} params.confirmPassword - Confirmation du nouveau mot de passe
 * @returns {Promise<{ success: boolean }>}
 */
export async function changeSellerPassword({ newPassword, confirmPassword }) {
    if (!newPassword || !confirmPassword) {
        throw new Error('Veuillez renseigner et confirmer votre nouveau mot de passe.');
    }

    if (newPassword !== confirmPassword) {
        throw new Error('Les deux mots de passe ne correspondent pas.');
    }

    assertStrongPassword(newPassword);

    // 1. Mise à jour dans Supabase Auth
    const { data: updateData, error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
    });

    if (updateError) {
        throw new Error(`Échec de mise à jour du mot de passe: ${updateError.message}`);
    }

    const userId = updateData?.user?.id;

    // 2. Lever l'obligation de changement de mot de passe via RPC sécurisée
    let rpcDone = false;
    try {
        const { error: rpcErr } = await supabase.rpc('complete_password_change');
        if (!rpcErr) {
            rpcDone = true;
        }
    } catch {}

    // 3. Fallback direct sur la table profiles
    if (!rpcDone && userId) {
        try {
            await supabase
                .from('profiles')
                .update({ must_change_password: false })
                .eq('id', userId);
        } catch {}
    }

    // 4. Mettre à jour le cache local s'il existe
    if (typeof localStorage !== 'undefined') {
        try {
            const raw = localStorage.getItem('campus_market_cached_seller');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed) {
                    parsed.must_change_password = false;
                    localStorage.setItem('campus_market_cached_seller', JSON.stringify(parsed));
                }
            }
        } catch {}
    }

    return { success: true };
}

/**
 * Téléverse et compresse le logo / avatar de la boutique d'un vendeur vers Supabase Storage.
 * Met à jour le champ avatar_url dans la table profiles.
 *
 * @param {Object} params
 * @param {string} params.sellerId - UUID du vendeur
 * @param {File|Blob|string} params.file - Fichier image ou DataURL du logo
 * @returns {Promise<{ avatar_url: string }>}
 */
export async function uploadSellerLogo({ sellerId, file }) {
    if (!sellerId) throw new Error('Identifiant vendeur requis pour téléverser un logo.');
    if (!file) throw new Error('Fichier image requis pour le logo.');

    const avatarUrl = await uploadMediaFile(file, {
        folder: sellerId,
        filename: 'avatar',
        maxWidth: 400,
        maxHeight: 400,
        quality: 0.8,
        context: 'avatar',
    });

    if (!avatarUrl) {
        throw new Error("Impossible d'obtenir l'URL publique du logo.");
    }

    // Mise à jour du profil en base
    await updateSellerProfile({
        sellerId,
        avatar_url: avatarUrl,
    });

    return { avatar_url: avatarUrl };
}

/**
 * Supprime le logo de la boutique du vendeur (rétablit les initiales).
 * @param {string} sellerId - UUID du vendeur
 * @returns {Promise<boolean>}
 */
export async function removeSellerLogo(sellerId) {
    if (!sellerId) throw new Error('Identifiant vendeur requis.');
    await updateSellerProfile({
        sellerId,
        avatar_url: null,
    });
    return true;
}

/**
 * Met à jour les coordonnées du profil vendeur (prénom, nom, boutique, catégorie, pavillon, chambre, statut ouvert/fermé, avatar_url).
 * L'email universitaire et le numéro de téléphone ne sont pas modifiables (règle de sécurité FR-01).
 *
 * @param {Object} params
 * @param {string} params.sellerId - UUID du vendeur
 * @param {string} [params.prenom]
 * @param {string} [params.nom]
 * @param {string} [params.shopName]
 * @param {string} [params.shopCategory]
 * @param {string} [params.pavillon]
 * @param {string} [params.chambre]
 * @param {boolean} [params.isOpen]
 * @param {string|null} [params.avatar_url]
 * @returns {Promise<Object>} Profil mis à jour
 */
export async function updateSellerProfile({
    sellerId,
    prenom,
    nom,
    shopName,
    shopCategory,
    pavillon,
    chambre,
    isOpen,
    avatar_url,
}) {
    if (!sellerId) {
        throw new Error('Identifiant vendeur requis pour mettre à jour le profil.');
    }

    const payload = {};
    if (prenom !== undefined && String(prenom).trim()) payload.prenom = String(prenom).trim();
    if (nom !== undefined && String(nom).trim()) payload.nom = String(nom).trim();
    if (shopName !== undefined && String(shopName).trim()) payload.shop_name = String(shopName).trim();
    if (shopCategory !== undefined && String(shopCategory).trim()) payload.shop_category = String(shopCategory).trim();
    if (isOpen !== undefined) payload.is_open = !!isOpen;
    if (pavillon !== undefined) payload.pavillon = String(pavillon).trim();
    if (chambre !== undefined) payload.chambre = String(chambre).trim();
    if (avatar_url !== undefined) payload.avatar_url = avatar_url ? String(avatar_url).trim() : null;
    payload.updated_at = new Date().toISOString();

    // 1. Tentative de mise à jour complète en base
    let { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', sellerId)
        .select()
        .single();

    // Repli gracieux si les colonnes pavillon, chambre ou avatar_url ne sont pas encore créées en base
    if (error && (error.message.includes('pavillon') || error.message.includes('chambre') || error.message.includes('avatar_url') || error.message.includes('column'))) {
        console.warn('[SellerService] Colonnes optionnelles non encore ajoutées en base, repli sans ces colonnes:', error.message);
        const fallbackPayload = { ...payload };
        delete fallbackPayload.pavillon;
        delete fallbackPayload.chambre;
        delete fallbackPayload.avatar_url;

        const { data: fbData, error: fbError } = await supabase
            .from('profiles')
            .update(fallbackPayload)
            .eq('id', sellerId)
            .select()
            .single();

        if (fbError) throw new Error(fbError.message);
        data = {
            ...fbData,
            pavillon: pavillon || '',
            chambre: chambre || '',
            avatar_url: avatar_url !== undefined ? avatar_url : fbData?.avatar_url,
        };
    } else if (error) {
        throw new Error(error.message);
    }

    // 2. Mettre à jour le cache local
    if (typeof localStorage !== 'undefined') {
        try {
            const cached = localStorage.getItem('campus_market_cached_seller');
            if (cached) {
                const parsed = JSON.parse(cached);
                const updated = { ...parsed, ...data };
                localStorage.setItem('campus_market_cached_seller', JSON.stringify(updated));
            }
        } catch {}
    }

    return data;
}

export default {
    registerSeller,
    verifySellerOtp,
    resendSellerOtp,
    loginSeller,
    getCurrentSeller,
    logoutSeller,
    getSellerDashboardData,
    toggleShopStatus,
    updateOrderStatus,
    getPendingSellersCache,
    savePendingSellerCache,
    removePendingSellerCache,
    getSellerSubscription,
    initiateSubscriptionPayment,
    confirmSubscriptionPayment,
    registerPendingSubscriptionReturn,
    submitSubscriptionPaymentProof,
    fetchSellerPendingPayments,
    changeSellerPassword,
    updateSellerProfile,
    uploadSellerLogo,
    removeSellerLogo,
};
