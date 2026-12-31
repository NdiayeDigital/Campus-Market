/**
 * Service d'administration globale (SuperAdmin UIDT).
 * Permet la supervision globale de la plateforme, l'approbation/refus des candidatures
 * de vendeurs, la modération des produits et le calcul des métriques financières réelles.
 */

import { supabase } from './supabase.js';
import {
    assertLoginNotLocked,
    recordFailedLogin,
    clearFailedLogins,
    formatFailedLoginMessage,
} from '../utils/login-rate-limit.js';
import {
    computeSubscriptionStatus,
    getMaxProductsForPlan,
    SUBSCRIPTION_PLANS,
    FREE_TRIAL_CONFIG,
    FEATURE_FLAGS,
} from '../config/subscription.js';
import { DEFAULT_CAROUSEL_SLIDES, CAROUSEL_TYPES } from '../config/announcements.js';
import { DEFAULT_PARTNERS, PARTNER_CATEGORIES } from '../config/partners.js';
import { compressImage, dataURLtoBlob } from '../utils/image-compressor.js';
import { uploadMediaFile } from './storage-service.js';

function isRpcMissingError(error) {
    const code = String(error?.code || '');
    const msg = String(error?.message || '').toLowerCase();
    return code === '42883' || code === 'PGRST202' || msg.includes('could not find the function') || msg.includes('does not exist');
}

/**
 * Vérifie formellement si l'utilisateur possède le rôle 'superadmin'.
 * @param {string} userId - UUID de l'utilisateur
 * @returns {Promise<boolean>}
 */
export async function verifyAdminRole(userId) {
    if (!userId) return false;

    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', userId)
            .maybeSingle();

        if (error || !data) return false;
        return data.role === 'superadmin';
    } catch {
        return false;
    }
}

/**
 * Connecte un administrateur et vérifie ses privilèges.
 * @param {Object} credentials
 * @param {string} credentials.email
 * @param {string} credentials.password
 * @returns {Promise<{ user: Object, profile: Object }>}
 */
export async function loginAdmin({ email, password }) {
    if (!email || !password) {
        throw new Error('Email et mot de passe requis.');
    }

    const cleanEmail = email.trim().toLowerCase();
    assertLoginNotLocked(cleanEmail);

    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
    });

    if (authErr) {
        const status = recordFailedLogin(cleanEmail);
        throw new Error(formatFailedLoginMessage('Identifiants administrateur incorrects.', status));
    }

    clearFailedLogins(cleanEmail);
    const user = authData.user;

    const isAdmin = await verifyAdminRole(user.id);
    if (!isAdmin) {
        await supabase.auth.signOut();
        throw new Error('Accès refusé : ce compte ne possède pas les droits Super Administrateur.');
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

    return { user, profile };
}

/**
 * Calcule les métriques globales RÉELLES de la plateforme (aucun plancher artificiel).
 * @returns {Promise<{ activeSellersCount: number, pendingSellersCount: number, totalOrdersCount: number, totalDeliveredRevenue: number }>}
 */
export async function fetchGlobalMetrics() {
    try {
        // 1. Profils (vendeurs actifs et en attente)
        const { data: profiles, error: errProf } = await supabase
            .from('profiles')
            .select('id, role, subscription_status, subscription_plan, subscription_expires_at, trial_ends_at');

        if (errProf) throw errProf;

        const allProfiles = profiles || [];
        const suspendedIds = getSuspendedSellersCache();
        const activeSellersCount = allProfiles.filter((p) => (p.role === 'vendeur' || p.role === 'superadmin') && !suspendedIds.includes(p.id) && p.role !== 'vendeur_desactive' && p.role !== 'suspendu').length;
        const pendingSellersCount = allProfiles.filter((p) => p.role === 'vendeur_pending').length;
        const suspendedSellersCount = allProfiles.filter((p) => p.role === 'vendeur_desactive' || p.role === 'suspendu' || suspendedIds.includes(p.id)).length;

        // 1.b. Paiements d'abonnements et packs SasPay en attente de validation
        let pendingSubscriptionPaymentsCount = 0;
        try {
            const { count, error: countErr } = await supabase
                .from('seller_payments')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'pending');
            if (!countErr && typeof count === 'number') {
                pendingSubscriptionPaymentsCount = count;
            } else {
                const { data: pPays } = await supabase
                    .from('seller_payments')
                    .select('id')
                    .eq('status', 'pending');
                pendingSubscriptionPaymentsCount = pPays ? pPays.length : 0;
            }
        } catch (e) {
            console.warn('[AdminService] Comptage seller_payments pending:', e);
        }

        const totalPendingApplicants = pendingSellersCount + pendingSubscriptionPaymentsCount;

        // 2. Commandes globales et CA réel
        let allOrders = [];
        let totalOrdersCount = 0;
        let totalDeliveredRevenue = 0;
        let statsV2 = null;

        if (FEATURE_FLAGS.ADMIN_STATS_V2) {
            statsV2 = await fetchAdminGlobalStatsV2();
            totalOrdersCount = statsV2.total_count;
            totalDeliveredRevenue = statsV2.delivered_amount;
        } else {
            const { data: orders, error: errOrders } = await supabase
                .from('orders')
                .select('id, price, status, is_same_room');

            if (errOrders) throw errOrders;

            allOrders = orders || [];
            totalOrdersCount = allOrders.length;
            statsV2 = await fetchAdminGlobalStatsV2(allOrders);
            totalDeliveredRevenue = statsV2.delivered_amount;
        }

        // 3. Revenus Récurrents RÉELS des abonnements vendeurs (aucun montant arbitraire ou fictif)
        const now = new Date();
        let activePaidSubscriptionRevenue = 0;
        let activePaidSellersCount = 0;
        let trialSellersCount = 0;
        let expiredSellersCount = 0;

        allProfiles.forEach((p) => {
            if (p.role === 'vendeur' && !suspendedIds.includes(p.id)) {
                const isPaidActive = p.subscription_status === 'active' &&
                    p.subscription_expires_at &&
                    new Date(p.subscription_expires_at) > now;

                if (isPaidActive) {
                    activePaidSellersCount++;
                    const planKey = (p.subscription_plan || 'starter').toLowerCase();
                    const planFee = SUBSCRIPTION_PLANS[planKey]?.price || SUBSCRIPTION_PLANS.starter.price;
                    activePaidSubscriptionRevenue += planFee;
                } else if (p.subscription_status === 'trial' || (p.trial_ends_at && new Date(p.trial_ends_at) > now)) {
                    trialSellersCount++;
                } else {
                    expiredSellersCount++;
                }
            }
        });

        // Contrôle des transactions réellement enregistrées dans seller_payments
        let totalPaymentsCollected = 0;
        try {
            const { data: paymentsData } = await supabase
                .from('seller_payments')
                .select('amount, status')
                .in('status', ['success', 'approved', 'completed']);

            if (paymentsData && paymentsData.length > 0) {
                totalPaymentsCollected = paymentsData.reduce((sum, pay) => sum + (Number(pay.amount) || 0), 0);
            }
        } catch (e) {
            console.warn('[AdminService] seller_payments non bloquant:', e);
        }

        // Le revenu réel des abonnements actifs : somme des forfaits réels des boutiques actuellement payantes (Pro 1 000 F / Business 2 000 F)
        // Ne doit pas être écrasé par seller_payments qui ne contient que les paiements automatisés en ligne
        const totalSubscriptionRevenue = activePaidSubscriptionRevenue > 0
            ? activePaidSubscriptionRevenue
            : totalPaymentsCollected;

        return {
            activeSellersCount,
            pendingSellersCount,
            pendingSubscriptionPaymentsCount,
            totalPendingApplicants,
            suspendedSellersCount,
            totalOrdersCount,
            totalDeliveredRevenue,
            totalRealRevenue: (statsV2?.delivered_amount || 0) + (statsV2?.cancelled_amount || 0),
            totalSubscriptionRevenue,
            activePaidSellersCount,
            trialSellersCount,
            expiredSellersCount,
            totalPaymentsCollected,
            sellerMonthlyFee: SUBSCRIPTION_PLANS.starter.price,
            statsV2,
        };
    } catch (err) {
        console.error('[AdminService] Erreur fetchGlobalMetrics:', err);
        throw new Error('Impossible de charger les métriques globales.');
    }
}

/**
 * Récupère les métriques globales agrégées V2 pour le SuperAdmin.
 * Utilise la fonction PostgreSQL RPC get_admin_global_stats_v2() pour économiser l'egress Supabase.
 * En cas d'indisponibilité du RPC, effectue un calcul résilient en mémoire.
 * @param {Array} [cachedOrders=null] - Commandes préchargées optionnelles pour éviter un second fetch en cas de repli
 * @returns {Promise<Object>}
 */
export async function fetchAdminGlobalStatsV2(cachedOrders = null) {
    try {
        const { data, error } = await supabase.rpc('get_admin_global_stats_v2');
        if (!error && data && typeof data === 'object') {
            return {
                total_count: Number(data.total_count) || 0,
                total_amount: Number(data.total_amount) || 0,
                delivered_count: Number(data.delivered_count) || 0,
                delivered_amount: Number(data.delivered_amount) || 0,
                undelivered_count: Number(data.undelivered_count) || 0,
                undelivered_amount: Number(data.undelivered_amount) || 0,
                pending_count: Number(data.pending_count) || 0,
                pending_amount: Number(data.pending_amount) || 0,
                confirmed_count: Number(data.confirmed_count) || 0,
                confirmed_amount: Number(data.confirmed_amount) || 0,
                processing_count: Number(data.processing_count) || 0,
                processing_amount: Number(data.processing_amount) || 0,
                shipped_count: Number(data.shipped_count) || 0,
                shipped_amount: Number(data.shipped_amount) || 0,
                cancelled_count: Number(data.cancelled_count) || 0,
                cancelled_amount: Number(data.cancelled_amount) || 0,
                cancellation_rate: Number(data.cancellation_rate) || 0,
                delivery_rate: Number(data.delivery_rate) || 0,
                same_room_count: Number(data.same_room_count) || 0,
            };
        }
    } catch (rpcErr) {
        console.warn('[AdminService] RPC get_admin_global_stats_v2 indisponible, calcul local:', rpcErr);
    }

    // Repli de secours : calcul en mémoire
    let ordersList = cachedOrders;
    if (!ordersList) {
        const { data: ords, error: ordErr } = await supabase
            .from('orders')
            .select('id, price, status, is_same_room');
        if (ordErr) {
            const { data: ordsFallback } = await supabase.from('orders').select('id, price, status');
            ordersList = ordsFallback || [];
        } else {
            ordersList = ords || [];
        }
    }

    const all = ordersList || [];
    const totalCount = all.length;
    const totalAmount = all.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
    const delivered = all.filter((o) => o.status === 'delivered');
    const deliveredCount = delivered.length;
    const deliveredAmount = delivered.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const pending = all.filter((o) => o.status === 'pending');
    const pendingCount = pending.length;
    const pendingAmount = pending.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const confirmed = all.filter((o) => o.status === 'confirmed');
    const confirmedCount = confirmed.length;
    const confirmedAmount = confirmed.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const processing = all.filter((o) => o.status === 'processing');
    const processingCount = processing.length;
    const processingAmount = processing.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const shipped = all.filter((o) => o.status === 'shipped');
    const shippedCount = shipped.length;
    const shippedAmount = shipped.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const undeliveredCount = pendingCount + confirmedCount + processingCount + shippedCount;
    const undeliveredAmount = pendingAmount + confirmedAmount + processingAmount + shippedAmount;

    const cancelled = all.filter((o) => o.status === 'cancelled');
    const cancelledCount = cancelled.length;
    const cancelledAmount = cancelled.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const cancellationRate = totalCount > 0 ? Number(((cancelledCount / totalCount) * 100).toFixed(2)) : 0;
    const deliveryRate = totalCount > 0 ? Number(((deliveredCount / totalCount) * 100).toFixed(2)) : 0;
    const sameRoomCount = all.filter((o) => Boolean(o.is_same_room)).length;

    return {
        total_count: totalCount,
        total_amount: totalAmount,
        delivered_count: deliveredCount,
        delivered_amount: deliveredAmount,
        undelivered_count: undeliveredCount,
        undelivered_amount: undeliveredAmount,
        pending_count: pendingCount,
        pending_amount: pendingAmount,
        confirmed_count: confirmedCount,
        confirmed_amount: confirmedAmount,
        processing_count: processingCount,
        processing_amount: processingAmount,
        shipped_count: shippedCount,
        shipped_amount: shippedAmount,
        cancelled_count: cancelledCount,
        cancelled_amount: cancelledAmount,
        cancellation_rate: cancellationRate,
        delivery_rate: deliveryRate,
        same_room_count: sameRoomCount,
    };
}

/**
 * Calcule les statistiques d'un vendeur spécifique à partir d'une liste de commandes.
 * @param {Array} orders - Liste de toutes les commandes ou des commandes filtrées
 * @param {string} sellerId - Identifiant unique du vendeur
 * @returns {{
 *   totalOrders: number,
 *   totalAmount: number,
 *   deliveredCount: number,
 *   deliveredAmount: number,
 *   pendingCount: number,
 *   pendingAmount: number,
 *   cancelledCount: number,
 *   cancelledAmount: number,
 *   cancellationRate: number,
 *   deliveryRate: number
 * }}
 */
export function computeSellerOrderStats(orders = [], sellerId) {
    if (!sellerId) {
        return {
            totalOrders: 0,
            totalAmount: 0,
            deliveredCount: 0,
            deliveredAmount: 0,
            pendingCount: 0,
            pendingAmount: 0,
            cancelledCount: 0,
            cancelledAmount: 0,
            cancellationRate: 0,
            deliveryRate: 0,
            realRevenue: 0,
            realOrdersCount: 0,
        };
    }

    const sellerOrders = (orders || []).filter((o) => (o.seller_id === sellerId || o.seller?.id === sellerId));
    const totalOrders = sellerOrders.length;
    const totalAmount = sellerOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const deliveredOrders = sellerOrders.filter((o) => o.status === 'delivered');
    const deliveredCount = deliveredOrders.length;
    const deliveredAmount = deliveredOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const pendingOrders = sellerOrders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status));
    const pendingCount = pendingOrders.length;
    const pendingAmount = pendingOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const cancelledOrders = sellerOrders.filter((o) => o.status === 'cancelled');
    const cancelledCount = cancelledOrders.length;
    const cancelledBySellerCount = cancelledOrders.filter((o) => o.cancelled_by === 'seller').length;
    const cancelledByBuyerCount = cancelledOrders.filter((o) => o.cancelled_by === 'buyer').length;
    const cancelledAmount = cancelledOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

    const cancellationRate = totalOrders > 0 ? Number(((cancelledCount / totalOrders) * 100).toFixed(1)) : 0;
    const deliveryRate = totalOrders > 0 ? Number(((deliveredCount / totalOrders) * 100).toFixed(1)) : 0;

    // Règle comptable : Chiffre d'Affaires Réel = Commandes Livrées + Commandes Annulées
    const realRevenue = deliveredAmount + cancelledAmount;
    const realOrdersCount = deliveredCount + cancelledCount;

    // Calcul des points de classement (+10 pts par commande livrée, -5 pts par commande annulée par le vendeur uniquement)
    const points = Math.max(0, (deliveredCount * 10) - (cancelledBySellerCount * 5));

    return {
        totalOrders,
        totalAmount,
        deliveredCount,
        deliveredAmount,
        pendingCount,
        pendingAmount,
        cancelledCount,
        cancelledBySellerCount,
        cancelledByBuyerCount,
        cancelledAmount,
        cancellationRate,
        deliveryRate,
        realRevenue,
        realOrdersCount,
        points,
    };
}

/**
 * Construit une table d'indexation O(N) des statistiques de tous les vendeurs.
 * @param {Array} orders - Liste de toutes les commandes
 * @returns {Record<string, {
 *   totalOrders: number,
 *   totalAmount: number,
 *   deliveredCount: number,
 *   deliveredAmount: number,
 *   pendingCount: number,
 *   pendingAmount: number,
 *   cancelledCount: number,
 *   cancelledAmount: number,
 *   cancellationRate: number,
 *   deliveryRate: number,
 *   realRevenue: number,
 *   realOrdersCount: number
 * }>}
 */
export function buildAllSellersStatsMap(orders = []) {
    const map = {};
    if (!Array.isArray(orders)) return map;

    orders.forEach((o) => {
        const sId = o.seller_id || o.seller?.id;
        if (!sId) return;

        if (!map[sId]) {
            map[sId] = {
                totalOrders: 0,
                totalAmount: 0,
                deliveredCount: 0,
                deliveredAmount: 0,
                pendingCount: 0,
                pendingAmount: 0,
                cancelledCount: 0,
                cancelledBySellerCount: 0,
                cancelledByBuyerCount: 0,
                cancelledAmount: 0,
                cancellationRate: 0,
                deliveryRate: 0,
                realRevenue: 0,
                realOrdersCount: 0,
            };
        }

        const stat = map[sId];
        const price = Number(o.price) || 0;
        stat.totalOrders++;
        stat.totalAmount += price;

        if (o.status === 'delivered') {
            stat.deliveredCount++;
            stat.deliveredAmount += price;
        } else if (o.status === 'cancelled') {
            stat.cancelledCount++;
            stat.cancelledAmount += price;
            if (o.cancelled_by === 'seller') {
                stat.cancelledBySellerCount++;
            } else if (o.cancelled_by === 'buyer') {
                stat.cancelledByBuyerCount++;
            }
        } else {
            stat.pendingCount++;
            stat.pendingAmount += price;
        }
    });

    Object.values(map).forEach((stat) => {
        stat.realRevenue = stat.deliveredAmount + stat.cancelledAmount;
        stat.realOrdersCount = stat.deliveredCount + stat.cancelledCount;
        stat.points = Math.max(0, (stat.deliveredCount * 10) - (stat.cancelledBySellerCount * 5));
        if (stat.totalOrders > 0) {
            stat.cancellationRate = Number(((stat.cancelledCount / stat.totalOrders) * 100).toFixed(1));
            stat.deliveryRate = Number(((stat.deliveredCount / stat.totalOrders) * 100).toFixed(1));
        }
    });

    return map;
}

import { getPendingSellersCache, removePendingSellerCache } from './seller-service.js';

/**
 * Récupère la liste des étudiants en attente de validation du statut vendeur.
 * @returns {Promise<Array>}
 */
export async function fetchPendingSellers() {
    try {
        let dbSellers = [];
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('role', 'vendeur_pending')
                .order('created_at', { ascending: false });

            if (!error && data) {
                dbSellers = data;
            }
        } catch (dbErr) {
            console.warn('[AdminService] Avertissement fetchPendingSellers DB:', dbErr);
        }

        // Récupérer et fusionner avec le cache de résilience des candidatures
        const cachedSellers = getPendingSellersCache();
        const mergedMap = new Map();

        // 1. Ajouter d'abord les profils DB
        for (const s of dbSellers) {
            mergedMap.set(s.id, {
                ...s,
                subscription_plan: s.subscription_plan || 'starter',
                max_products: Number(s.max_products) || getMaxProductsForPlan(s.subscription_plan),
            });
        }

        // 2. Fusionner avec le cache local (enrichit ou ajoute si pas encore synchronisé en DB)
        for (const c of cachedSellers) {
            if (mergedMap.has(c.id)) {
                mergedMap.set(c.id, {
                    ...c,
                    ...mergedMap.get(c.id),
                    shop_name: mergedMap.get(c.id).shop_name || c.shop_name,
                    shop_category: mergedMap.get(c.id).shop_category || c.shop_category,
                    subscription_plan: mergedMap.get(c.id).subscription_plan || c.subscription_plan || 'starter',
                    max_products: mergedMap.get(c.id).max_products || c.max_products || 5,
                    email: mergedMap.get(c.id).email || c.email,
                });
            } else {
                mergedMap.set(c.id, {
                    ...c,
                    subscription_plan: c.subscription_plan || 'starter',
                    max_products: Number(c.max_products) || getMaxProductsForPlan(c.subscription_plan),
                });
            }
        }

        return Array.from(mergedMap.values());
    } catch (err) {
        console.error('[AdminService] Erreur fetchPendingSellers:', err);
        return getPendingSellersCache();
    }
}

// Clé de persistance pour état de suspension local (résilience avant migration DB)
export const SUSPENDED_SELLERS_KEY = 'campus_market_suspended_sellers';

/**
 * Récupère la liste des IDs vendeurs suspendus en cache local.
 * @returns {string[]}
 */
export function getSuspendedSellersCache() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(SUSPENDED_SELLERS_KEY);
            return raw ? JSON.parse(raw) : [];
        }
    } catch {}
    return [];
}

/**
 * Enregistre ou retire un vendeur de la liste des suspendus en cache local.
 * @param {string} sellerId
 * @param {boolean} isSuspended
 */
export function setSuspendedSellerInCache(sellerId, isSuspended) {
    if (!sellerId) return;
    try {
        if (typeof localStorage !== 'undefined') {
            let list = getSuspendedSellersCache();
            if (isSuspended) {
                if (!list.includes(sellerId)) list.push(sellerId);
            } else {
                list = list.filter((id) => id !== sellerId);
            }
            localStorage.setItem(SUSPENDED_SELLERS_KEY, JSON.stringify(list));
        }
    } catch {}
}

/**
 * Détermine avec certitude si un vendeur est actuellement suspendu.
 * Vérifie le champ booléen is_suspended, le rôle 'vendeur_desactive'/'suspendu',
 * ou le cache persistant local.
 * @param {Object} seller
 * @returns {boolean}
 */
export function isSellerSuspended(seller) {
    if (!seller) return false;
    if (seller.is_suspended === true) return true;
    if (seller.role === 'vendeur_desactive' || seller.role === 'suspendu') return true;
    const suspendedIds = getSuspendedSellersCache();
    if (suspendedIds.includes(seller.id)) return true;
    return false;
}

/**
 * Garantit que chaque compte administrateur possède un profil vendeur complet et opérationnel.
 * Initialise les champs de boutique par défaut (quota pro, statut ouvert, nom de boutique).
 * @param {Object} adminProfile - Profil de l'administrateur
 * @returns {Promise<Object>} Profil enrichi
 */
export async function ensureAdminSellerProfile(adminProfile) {
    if (!adminProfile) return null;
    if (adminProfile.role !== 'superadmin') return adminProfile;

    const needsUpdate = !adminProfile.shop_name || !adminProfile.subscription_plan || !adminProfile.max_products;
    const defaultShopName = adminProfile.shop_name || `${adminProfile.prenom || 'Admin'} UIDT Shop`;

    const enriched = {
        ...adminProfile,
        shop_name: defaultShopName,
        subscription_plan: adminProfile.subscription_plan || 'pro',
        max_products: adminProfile.max_products || 20,
        is_open: adminProfile.is_open !== false,
        shop_category: adminProfile.shop_category || 'autres',
        description: adminProfile.description || 'Boutique officielle de l\'administration UIDT',
    };

    if (needsUpdate && supabase) {
        try {
            await supabase
                .from('profiles')
                .update({
                    shop_name: enriched.shop_name,
                    subscription_plan: enriched.subscription_plan,
                    max_products: enriched.max_products,
                    is_open: enriched.is_open,
                    shop_category: enriched.shop_category,
                    description: enriched.description,
                })
                .eq('id', adminProfile.id);
        } catch (err) {
            console.warn('[AdminService] Note mise à jour profil vendeur admin:', err);
        }
    }

    return enriched;
}

/**
 * Récupère la liste des vendeurs actifs certifiés, suspendus et superadmins avec profil vendeur.
 * Synchronise l'état avec le cache local pour une persistance immédiate.
 * @returns {Promise<Array>}
 */
export async function fetchActiveSellers() {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .in('role', ['vendeur', 'vendeur_desactive', 'suspendu', 'superadmin'])
            .order('created_at', { ascending: false });

        if (error) throw error;
        const sellers = data || [];
        const suspendedIds = getSuspendedSellersCache();

        return sellers.map((s) => {
            const isSuperAdmin = s.role === 'superadmin';
            const suspended = !isSuperAdmin && (
                s.is_suspended === true || 
                s.role === 'vendeur_desactive' || 
                s.role === 'suspendu' || 
                suspendedIds.includes(s.id)
            );

            if (suspended) {
                setSuspendedSellerInCache(s.id, true);
                return {
                    ...s,
                    is_suspended: true,
                    role: s.role === 'vendeur' ? 'vendeur_desactive' : s.role,
                    is_open: false,
                };
            }

            if (isSuperAdmin) {
                return {
                    ...s,
                    shop_name: s.shop_name || `${s.prenom || 'Admin'} UIDT Shop`,
                    subscription_plan: s.subscription_plan || 'pro',
                    max_products: s.max_products || 20,
                    is_open: s.is_open !== false,
                    shop_category: s.shop_category || 'autres',
                    isAdminSeller: true,
                };
            }

            return s;
        });
    } catch (err) {
        console.error('[AdminService] Erreur fetchActiveSellers:', err);
        throw err;
    }
}

/**
 * Approuve la candidature d'un étudiant vendeur.
 * Passe son rôle de 'vendeur_pending' à 'vendeur'.
 * @param {string} sellerId - UUID du vendeur
 * @returns {Promise<Object>}
 */
export async function approveSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    // Récupérer le plan de la candidature pour le conserver lors de la validation
    const cachedList = getPendingSellersCache();
    const cached = cachedList.find((s) => s.id === sellerId);
    const plan = cached?.subscription_plan || 'starter';
    const validPlan = SUBSCRIPTION_PLANS[plan] ? plan : 'starter';
    const maxProducts = getMaxProductsForPlan(validPlan);
    const nowIso = new Date().toISOString();
    const trialEndIso = new Date(Date.now() + FREE_TRIAL_CONFIG.durationDays * 24 * 60 * 60 * 1000).toISOString();

    // 1. Nettoyer le cache local de candidature en attente
    removePendingSellerCache(sellerId);

    let updated = null;
    try {
        const { data, error } = await supabase
            .from('profiles')
            .update({ 
                role: 'vendeur', 
                is_open: true,
                subscription_plan: validPlan,
                max_products: FREE_TRIAL_CONFIG.maxProducts,
                subscription_status: 'trial',
                trial_started_at: nowIso,
                trial_ends_at: trialEndIso,
            })
            .eq('id', sellerId)
            .select();

        if (!error && data?.length) {
            updated = data[0];
        }
    } catch {}

    if (!updated) {
        // Fallback sans colonnes étendues si migration non encore effectuée
        try {
            const { data, error } = await supabase
                .from('profiles')
                .update({ role: 'vendeur', is_open: true })
                .eq('id', sellerId)
                .select();

            if (!error && data?.length) {
                updated = data[0];
            } else if (error) {
                console.warn(`[AdminService] Avertissement approbation DB: ${error.message}`);
            }
        } catch {}
    }

    if (!updated) {
        updated = {
            id: sellerId,
            ...(cached || {}),
            role: 'vendeur',
            is_open: true,
            subscription_plan: plan,
            max_products: maxProducts,
        };
    }

    return updated;
}

/**
 * Rejette ou annule la demande vendeur d'un étudiant (repassage en 'acheteur').
 * @param {string} sellerId
 * @returns {Promise<Object>}
 */
export async function rejectSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    removePendingSellerCache(sellerId);

    const { data, error } = await supabase
        .from('profiles')
        .update({ role: 'acheteur' })
        .eq('id', sellerId)
        .select();

    if (error) {
        console.warn(`[AdminService] Avertissement rejet DB: ${error.message}`);
    }

    return (data && data[0]) || { id: sellerId, role: 'acheteur' };
}

/**
 * Suspend ou réactive un marchand (bascule entre 'vendeur' et 'vendeur_desactive').
 * @param {string} sellerId
 * @param {boolean} [suspend=true] - True pour suspendre, false pour réactiver
 * @returns {Promise<Object>}
 */
export async function suspendSeller(sellerId, suspend = true) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    // 🔒 Règle de protection mutuelle : Impossible de suspendre un SuperAdmin
    const { data: targetProf } = await supabase
        .from('profiles')
        .select('role, shop_name')
        .eq('id', sellerId)
        .maybeSingle();

    if (targetProf?.role === 'superadmin') {
        throw new Error('Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être suspendus.');
    }

    const isSellerAccount =
        targetProf?.role === 'vendeur' ||
        targetProf?.role === 'vendeur_desactive' ||
        targetProf?.role === 'vendeur_pending' ||
        Boolean(targetProf?.shop_name);

    const targetRole = suspend
        ? (isSellerAccount ? 'vendeur_desactive' : 'suspendu')
        : (isSellerAccount ? 'vendeur' : 'acheteur');
    const isOpen = suspend ? false : isSellerAccount;

    // Synchronisation immédiate du cache local (résilience hors-ligne / avant migration)
    setSuspendedSellerInCache(sellerId, suspend);

    // 0. Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_set_seller_suspension', {
        p_seller_id: sellerId,
        p_suspend: Boolean(suspend),
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr) && !String(rpcErr.message || '').toLowerCase().includes('check constraint')) {
        throw new Error(`Échec de mise à jour du statut: ${rpcErr.message}`);
    }

    // 1. Tentative avec is_suspended et rôle (schéma complet)
    try {
        const { data, error } = await supabase
            .from('profiles')
            .update({ 
                is_suspended: suspend, 
                role: targetRole, 
                is_open: isOpen 
            })
            .eq('id', sellerId)
            .select();

        if (!error && data?.length) {
            return data[0];
        }
    } catch {}

    // 2. Tentative avec rôle et is_open (si is_suspended n'est pas encore migré)
    try {
        const { data, error } = await supabase
            .from('profiles')
            .update({ 
                role: targetRole, 
                is_open: isOpen 
            })
            .eq('id', sellerId)
            .select();

        if (!error && data?.length) {
            return data[0];
        }
    } catch {}

    // 3. Repli avec is_open seul si la contrainte check bloque le rôle
    const { data, error } = await supabase
        .from('profiles')
        .update({ is_open: isOpen, is_suspended: Boolean(suspend) })
        .eq('id', sellerId)
        .select();

    if (error) {
        throw new Error(`Échec de mise à jour du statut: ${error.message}`);
    }

    return (data && data[0]) || { id: sellerId, role: targetRole, is_open: isOpen, is_suspended: suspend };
}

/**
 * Rétrograde un vendeur en simple acheteur (révocation définitive des droits marchand).
 * @param {string} sellerId
 * @returns {Promise<Object>}
 */
export async function revokeSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    // 🔒 Règle de protection mutuelle : Impossible de rétrograder un SuperAdmin
    const { data: targetProf } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', sellerId)
        .maybeSingle();

    if (targetProf?.role === 'superadmin') {
        throw new Error('Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être rétrogradés.');
    }

    setSuspendedSellerInCache(sellerId, false);

    // 0. Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_update_user_role', {
        p_target_user_id: sellerId,
        p_new_role: 'acheteur',
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de rétrogradation: ${rpcErr.message}`);
    }

    try {
        const { data, error } = await supabase
            .from('profiles')
            .update({ role: 'acheteur', is_open: false, is_suspended: false })
            .eq('id', sellerId)
            .select()
            .single();

        if (!error && data) return data;
    } catch {}

    const { data: fbData, error: fbErr } = await supabase
        .from('profiles')
        .update({ role: 'acheteur', is_open: false })
        .eq('id', sellerId)
        .select()
        .single();

    if (fbErr) {
        throw new Error(`Échec de rétrogradation: ${fbErr.message}`);
    }

    return fbData;
}

/**
 * Supprime définitivement un profil utilisateur/vendeur.
 * @param {string} sellerId
 * @returns {Promise<boolean>}
 */
export async function deleteSellerAccount(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    // 🔒 Règle de protection mutuelle : Impossible de supprimer un SuperAdmin depuis l'application
    const { data: targetProf } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', sellerId)
        .maybeSingle();

    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être supprimés depuis l'application.");
    }

    setSuspendedSellerInCache(sellerId, false);

    const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', sellerId);

    if (error) {
        throw new Error(`Échec de suppression du compte: ${error.message}`);
    }

    return true;
}

/**
 * Supprime un produit en tant que modérateur.
 * @param {string} productId
 * @returns {Promise<boolean>}
 */
export async function deleteProductAdmin(productId) {
    if (!productId) throw new Error('ID produit manquant.');

    const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

    if (error) {
        throw new Error(`Échec de suppression du produit: ${error.message}`);
    }

    return true;
}

/**
 * Met à jour la catégorie d'un produit depuis la modération SuperAdmin.
 * @param {string} productId
 * @param {string} category
 * @returns {Promise<Object>}
 */
export async function updateProductCategoryAdmin(productId, category) {
    if (!productId || !category) throw new Error('Produit et catégorie requis.');

    const { data, error } = await supabase
        .from('products')
        .update({ category: String(category).trim() })
        .eq('id', productId)
        .select('id, category')
        .single();

    if (error) {
        throw new Error(`Échec de mise à jour de la catégorie: ${error.message}`);
    }

    return data;
}

/**
 * Récupère l'intégralité des produits du catalogue pour modération SuperAdmin.
 * @returns {Promise<Array>}
 */
export async function fetchAllProductsAdmin() {
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*, seller:seller_id(id, prenom, nom, telephone)')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllProductsAdmin:', err);
        throw err;
    }
}

/**
 * Récupère l'historique complet des commandes pour supervision SuperAdmin.
 * @returns {Promise<Array>}
 */
export async function fetchAllOrdersAdmin() {
    try {
        const { data, error } = await supabase
            .from('orders')
            .select('*, product:product_id(id, title, image_url, price, category), seller:seller_id(id, prenom, nom, telephone, shop_name)')
            .order('created_at', { ascending: false })
            .limit(200);

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllOrdersAdmin:', err);
        throw err;
    }
}

export const DEFAULT_DELIVERY_LOCATIONS = [
    { id: 'def-0a', name: 'Pavillon A', is_active: true },
    { id: 'def-0b', name: 'Pavillon B', is_active: true },
    { id: 'def-0c', name: '1000 lits', is_active: true },
    { id: 'def-1', name: 'Pavillon A1', is_active: true },
    { id: 'def-2', name: 'Pavillon A2', is_active: true },
    { id: 'def-3', name: 'Pavillon A3', is_active: true },
    { id: 'def-4', name: 'Pavillon A4', is_active: true },
    { id: 'def-5', name: 'Pavillon B1', is_active: true },
    { id: 'def-6', name: 'Pavillon B2', is_active: true },
    { id: 'def-7', name: 'Pavillon C', is_active: true },
    { id: 'def-8', name: 'Jardin Social', is_active: true },
    { id: 'def-9', name: 'Bibliothèque Universitaire (BU)', is_active: true },
    { id: 'def-10', name: 'Salles de cours / Espaces communs', is_active: true },
];

/**
 * Récupère les lieux et pavillons de livraison (avec fallback local si hors-ligne).
 * @param {boolean} [includeInactive=false] - Inclure les lieux inactifs (pour le SuperAdmin)
 * @returns {Promise<Array>}
 */
export async function fetchDeliveryLocations(includeInactive = false) {
    try {
        let query = supabase.from('delivery_locations').select('*').order('name', { ascending: true });
        if (!includeInactive) {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive ? DEFAULT_DELIVERY_LOCATIONS : DEFAULT_DELIVERY_LOCATIONS.filter((l) => l.is_active);
        }
        return data;
    } catch {
        return includeInactive ? DEFAULT_DELIVERY_LOCATIONS : DEFAULT_DELIVERY_LOCATIONS.filter((l) => l.is_active);
    }
}

/**
 * Ajoute un nouveau lieu de livraison (SuperAdmin).
 * @param {Object} params
 * @param {string} params.name
 * @param {string} [params.category='pavillon']
 * @returns {Promise<Object>}
 */
export async function addDeliveryLocation({ name, category = 'pavillon' }) {
    if (!name || !name.trim()) throw new Error('Le nom du lieu est requis.');

    const { data, error } = await supabase
        .from('delivery_locations')
        .insert([{ name: name.trim(), category, is_active: true }])
        .select()
        .single();

    if (error) {
        throw new Error(`Échec d'ajout du lieu : ${error.message}`);
    }
    return data;
}

/**
 * Active ou désactive un lieu de livraison (SuperAdmin).
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<Object>}
 */
export async function toggleDeliveryLocation(id, isActive) {
    if (!id) throw new Error('ID lieu manquant.');
    const { data, error } = await supabase
        .from('delivery_locations')
        .update({ is_active: isActive })
        .eq('id', id)
        .select()
        .single();

    if (error) {
        throw new Error(`Échec de modification du statut : ${error.message}`);
    }
    return data;
}

/**
 * Supprime un lieu de livraison (SuperAdmin).
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deleteDeliveryLocation(id) {
    if (!id) throw new Error('ID lieu manquant.');
    const { error } = await supabase
        .from('delivery_locations')
        .delete()
        .eq('id', id);

    if (error) {
        throw new Error(`Échec de suppression du lieu : ${error.message}`);
    }
    return true;
}

/**
 * Modifie le statut d'une commande par le SuperAdmin (arbitrage et litiges).
 * @param {string} orderId
 * @param {string} newStatus - 'pending'|'confirmed'|'processing'|'shipped'|'delivered'|'cancelled'
 * @returns {Promise<Object>}
 */
export async function updateOrderStatusAdmin(orderId, newStatus) {
    if (!orderId) throw new Error('ID commande requis.');
    const VALID_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!VALID_STATUSES.includes(newStatus)) {
        throw new Error(`Statut invalide : ${newStatus}`);
    }

    const updatePayload = { status: newStatus };
    if (newStatus === 'cancelled') {
        updatePayload.cancelled_by = 'admin';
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
                .update({ status: newStatus })
                .eq('id', orderId)
                .select()
                .single();
            if (fallbackRes.error) {
                throw new Error(`Échec de mise à jour du statut : ${fallbackRes.error.message}`);
            }
            notifyBuyerOrderStatusAdminPush(orderId);
            return fallbackRes.data;
        }
        throw new Error(`Échec de mise à jour du statut : ${error.message}`);
    }
    notifyBuyerOrderStatusAdminPush(orderId);
    return data;
}

/**
 * Notification Web Push non bloquante vers l'acheteur lors d'un changement de statut admin.
 * @param {string} orderId
 */
function notifyBuyerOrderStatusAdminPush(orderId) {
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
 * Récupère l'intégralité des profils d'utilisateurs de la plateforme (SuperAdmin).
 * @returns {Promise<Array>}
 */
export async function fetchAllProfilesAdmin() {
    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllProfilesAdmin:', err);
        return [];
    }
}

/**
 * Met à jour le rôle d'un compte utilisateur (SuperAdmin).
 * @param {string} userId
 * @param {string} newRole - 'acheteur'|'vendeur_pending'|'vendeur'|'vendeur_desactive'|'suspendu'|'superadmin'
 * @returns {Promise<Object>}
 */
export async function updateUserRoleAdmin(userId, newRole) {
    if (!userId || !newRole) throw new Error('ID et rôle requis.');

    // 🔒 Règle de protection mutuelle : Impossible de modifier un SuperAdmin ou de nommer un SuperAdmin depuis le front
    const { data: targetProf } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle();

    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Les droits d'un SuperAdmin ne peuvent être modifiés que directement depuis le SQL Editor de Supabase.");
    }

    if (newRole === 'superadmin') {
        throw new Error("Action non autorisée : La nomination au rôle SuperAdmin s'effectue exclusivement depuis le SQL Editor de Supabase.");
    }

    // Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_update_user_role', {
        p_target_user_id: userId,
        p_new_role: newRole,
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de modification du rôle : ${rpcErr.message}`);
    }

    const { data, error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId)
        .select()
        .single();

    if (error) {
        throw new Error(`Échec de modification du rôle : ${error.message}`);
    }
    return data;
}

/**
 * Accorde une extension de la période d'essai gratuit à un vendeur (ex: +7 jours).
 * @param {string} sellerId
 * @param {number} [extraDays=7]
 * @returns {Promise<Object>}
 */
export async function grantSellerTrialExtension(sellerId, extraDays = 7) {
    if (!sellerId) throw new Error('ID vendeur requis.');

    // 🔒 Les SuperAdmins ont déjà un accès illimité permanent
    const { data: targetProf } = await supabase.from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action sans objet : Les comptes SuperAdmin disposent déjà d'un accès illimité permanent.");
    }

    const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_grant_trial_extension', {
        p_seller_id: sellerId,
        p_extra_days: extraDays,
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de l'extension d'essai: ${rpcErr.message}`);
    }

    const newTrialEnd = new Date(Date.now() + extraDays * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
        .from('profiles')
        .update({
            subscription_status: 'trial',
            trial_ends_at: newTrialEnd,
            is_open: true,
        })
        .eq('id', sellerId)
        .select()
        .single();

    if (error) {
        throw new Error(`Échec de l'extension d'essai: ${error.message}`);
    }
    return data;
}

/**
 * Active manuellement un abonnement vendeur pour 30 jours (ex: règlement direct en cash sur le campus).
 * @param {string} sellerId
 * @param {string} [plan='starter']
 * @param {number} [durationDays=30]
 * @returns {Promise<Object>}
 */
export async function manuallyActivateSubscription(sellerId, plan = 'starter', durationDays = null) {
    if (!sellerId) throw new Error('ID vendeur requis.');

    // 🔒 Les SuperAdmins ont déjà un accès illimité permanent
    const { data: targetProf } = await supabase.from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action sans objet : Les comptes SuperAdmin disposent déjà d'un accès illimité permanent.");
    }

    let validPlan = 'starter';
    const cleanPlan = String(plan || '').trim().toLowerCase();
    if (cleanPlan === 'pro' || cleanPlan === 'business' || cleanPlan === 'pack_business' || cleanPlan === '2000') {
        validPlan = 'pro'; // Pack Business (2 000 FCFA, 10 articles, 1 promo/semaine)
    } else {
        validPlan = 'starter'; // Pack Pro (1 000 FCFA, 5 articles, 1 promo/mois)
    }

    const maxProducts = getMaxProductsForPlan(validPlan);
    const finalDurationDays = durationDays || 30;

    const { data: rpcData, error: rpcErr } = await supabase.rpc('admin_activate_subscription', {
        p_seller_id: sellerId,
        p_plan: validPlan,
        p_duration_days: finalDurationDays,
        p_max_products: maxProducts,
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de l'activation d'abonnement: ${rpcErr.message}`);
    }

    const expiresAt = new Date(Date.now() + finalDurationDays * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
        .from('profiles')
        .update({
            subscription_status: 'active',
            subscription_plan: validPlan,
            pack_actuel: validPlan,
            max_products: maxProducts,
            subscription_expires_at: expiresAt,
            last_payment_date: new Date().toISOString(),
            last_payment_id: 'manual_admin',
            is_open: true,
            is_suspended: false,
        })
        .eq('id', sellerId)
        .select()
        .single();

    if (error) {
        throw new Error(`Échec de l'activation d'abonnement: ${error.message}`);
    }
    return data;
}

/**
 * Réinitialise le mot de passe d'un vendeur via l'endpoint serveur sécurisé (/api/admin-reset-password)
 * qui génère un mot de passe temporaire aléatoire unique et active le changement obligatoire.
 * @param {string} sellerId - UUID du vendeur
 * @returns {Promise<{ success: boolean, sellerId: string, temporaryPassword: string }>}
 */
export async function adminResetSellerPassword(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');

    // 🔒 Règle de protection mutuelle : Impossible de réinitialiser le mot de passe d'un SuperAdmin
    const { data: targetProf } = await supabase.from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Le mot de passe d'un compte SuperAdmin ne peut pas être réinitialisé via cette interface.");
    }

    if (typeof fetch === 'undefined') {
        throw new Error("La réinitialisation du mot de passe requiert l'endpoint serveur /api/admin-reset-password.");
    }

    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch('/api/admin-reset-password', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ sellerId }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body?.success || !body?.temporaryPassword) {
        throw new Error(
            body?.error || 'Échec de la réinitialisation du mot de passe. Vérifiez vos permissions Super Administrateur.'
        );
    }

    return {
        success: true,
        sellerId,
        temporaryPassword: body.temporaryPassword,
    };
}

/**
 * Récupère l'ensemble des demandes de paiement d'abonnements en attente de vérification.
 * Inclut les informations complètes du vendeur (nom, prénom, rôle, téléphone, boutique).
 * @returns {Promise<Array>}
 */
export async function fetchPendingSubscriptionPayments() {
    try {
        const { data, error } = await supabase
            .from('seller_payments')
            .select('*, seller:seller_id(id, prenom, nom, email, telephone, role, subscription_plan, subscription_status, shop_name)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false });

        if (error) {
            console.warn('[AdminService] Note fetchPendingSubscriptionPayments:', error.message);
            return [];
        }

        const payments = data || [];
        // Résolution résiliente des informations vendeurs si la relation seller n'est pas jointe
        const missingSellerPayments = payments.filter((p) => !p.seller && p.seller_id);
        if (missingSellerPayments.length > 0) {
            try {
                const missingIds = [...new Set(missingSellerPayments.map((p) => p.seller_id))];
                const { data: profs } = await supabase
                    .from('profiles')
                    .select('id, prenom, nom, email, telephone, role, subscription_plan, subscription_status, shop_name')
                    .in('id', missingIds);

                if (profs && profs.length > 0) {
                    const profMap = new Map(profs.map((pr) => [pr.id, pr]));
                    payments.forEach((p) => {
                        if (!p.seller && p.seller_id && profMap.has(p.seller_id)) {
                            p.seller = profMap.get(p.seller_id);
                        }
                    });
                }
            } catch (fallbackErr) {
                console.warn('[AdminService] Fallback profils manquants seller_payments:', fallbackErr);
            }
        }

        return payments;
    } catch (err) {
        console.error('[AdminService] Erreur fetchPendingSubscriptionPayments:', err);
        return [];
    }
}

/**
 * Approuve un paiement d'abonnement et active la boutique du vendeur pour 30 jours.
 * Si le vendeur était un nouveau candidat ('vendeur_pending'), son compte est automatiquement
 * promu au statut 'vendeur' certifié avec boutique ouverte.
 *
 * @param {string} paymentId - UUID de la transaction dans seller_payments
 * @returns {Promise<Object>}
 */
export async function approveSubscriptionPayment(paymentId) {
    if (!paymentId) throw new Error('ID de paiement requis.');

    // 1. Tenter via la RPC sécurisée admin_approve_subscription_payment
    let rpcSuccess = false;
    try {
        const { data, error } = await supabase.rpc('admin_approve_subscription_payment', {
            target_payment_id: paymentId,
            duration_days: 30,
        });
        if (!error && data) {
            rpcSuccess = true;
        }
    } catch {}

    // 2. Récupérer la transaction seller_payments
    const { data: payment, error: pErr } = await supabase
        .from('seller_payments')
        .select('*')
        .eq('id', paymentId)
        .single();

    if (pErr || !payment) {
        if (rpcSuccess) return { success: true };
        throw new Error('Paiement introuvable.');
    }

    // 3. Activer l'abonnement du vendeur pour 30 jours
    await manuallyActivateSubscription(payment.seller_id, payment.plan || 'starter', 30);

    // 4. Si le compte vendeur était en attente d'adhésion ('vendeur_pending'), valider son statut
    try {
        const { data: currentProf } = await supabase
            .from('profiles')
            .select('id, role')
            .eq('id', payment.seller_id)
            .maybeSingle();

        if (currentProf && currentProf.role === 'vendeur_pending') {
            await supabase
                .from('profiles')
                .update({ role: 'vendeur', is_open: true })
                .eq('id', payment.seller_id);
        }
    } catch (roleErr) {
        console.warn('[AdminService] Note promotion vendeur_pending vers vendeur:', roleErr);
    }

    // 5. Nettoyer le cache local de candidature si présent
    try {
        removePendingSellerCache(payment.seller_id);
    } catch {}

    // 6. Mettre à jour le statut du paiement à 'success'
    const { data: updatedPay, error: uErr } = await supabase
        .from('seller_payments')
        .update({
            status: 'success',
            metadata: {
                ...(payment.metadata || {}),
                approved_at: new Date().toISOString(),
                approved_via: 'superadmin_dashboard',
            },
            updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId)
        .select()
        .single();

    if (uErr) {
        console.warn('[AdminService] Note mise à jour statut paiement:', uErr.message);
    }

    return { success: true, payment: updatedPay || payment };
}

/**
 * Rejette une demande de paiement d'abonnement avec motif explicatif.
 * @param {string} paymentId
 * @param {string} [reason]
 * @returns {Promise<Object>}
 */
export async function rejectSubscriptionPayment(paymentId, reason = '') {
    if (!paymentId) throw new Error('ID de paiement requis.');

    // 1. Tenter via la RPC sécurisée admin_reject_subscription_payment
    let rpcSuccess = false;
    try {
        const { data, error } = await supabase.rpc('admin_reject_subscription_payment', {
            target_payment_id: paymentId,
            rejection_reason: reason || 'Paiement non constaté ou référence invalide.',
        });
        if (!error && data) {
            rpcSuccess = true;
        }
    } catch {}

    if (rpcSuccess) {
        return { success: true };
    }

    // 2. Repli côté service
    const { data: updatedPay, error } = await supabase
        .from('seller_payments')
        .update({
            status: 'failed',
            metadata: {
                rejected_at: new Date().toISOString(),
                rejection_reason: reason || 'Paiement non constaté ou référence invalide.',
            },
            updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId)
        .select()
        .single();

    if (error) throw new Error(`Échec du rejet : ${error.message}`);
    return { success: true, payment: updatedPay };
}

/**
 * Récupère les diapositives du carrousel d'accueil (avec repli local).
 * @param {boolean} [includeInactive=false]
 * @returns {Promise<Array>}
 */
export async function fetchCarouselSlides(includeInactive = false) {
    try {
        let query = supabase
            .from('carousel_slides')
            .select('*')
            .order('display_order', { ascending: true })
            .order('created_at', { ascending: false });

        if (!includeInactive) {
            query = query.eq('is_active', true);
        }

        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive 
                ? DEFAULT_CAROUSEL_SLIDES 
                : DEFAULT_CAROUSEL_SLIDES.filter((s) => s.is_active);
        }
        return data;
    } catch {
        return includeInactive 
            ? DEFAULT_CAROUSEL_SLIDES 
            : DEFAULT_CAROUSEL_SLIDES.filter((s) => s.is_active);
    }
}

/**
 * Ajoute une diapositive au carrousel (SuperAdmin).
 * @param {Object} slideData
 * @returns {Promise<Object>}
 */
export async function addCarouselSlide(slideData) {
    if (!slideData.title?.trim()) {
        throw new Error('Le titre de la diapositive est obligatoire.');
    }

    const payload = {
        title: slideData.title.trim(),
        subtitle: slideData.subtitle?.trim() || '',
        slide_type: slideData.slide_type || 'annonce',
        badge: slideData.badge?.trim() || (CAROUSEL_TYPES[slideData.slide_type]?.defaultBadge || '📢 Info Campus'),
        image_url: slideData.image_url?.trim() || '',
        link_url: slideData.link_url?.trim() || '#catalog',
        link_text: slideData.link_text?.trim() || 'Découvrir',
        display_order: parseInt(slideData.display_order, 10) || 0,
        is_active: slideData.is_active !== false,
    };

    const { data, error } = await supabase
        .from('carousel_slides')
        .insert([payload])
        .select()
        .single();

    if (error) {
        throw new Error(`Échec d'ajout de la diapositive : ${error.message}`);
    }
    return data;
}

/**
 * Met à jour une diapositive du carrousel (SuperAdmin).
 * @param {string} id
 * @param {Object} updates
 * @returns {Promise<Object>}
 */
export async function updateCarouselSlide(id, updates) {
    if (!id) throw new Error('ID diapositive manquant.');

    const payload = { ...updates };
    if (payload.title) payload.title = payload.title.trim();
    if (payload.subtitle) payload.subtitle = payload.subtitle.trim();
    if (payload.display_order !== undefined) payload.display_order = parseInt(payload.display_order, 10) || 0;

    const { data, error } = await supabase
        .from('carousel_slides')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        throw new Error(`Échec de mise à jour de la diapositive : ${error.message}`);
    }
    return data;
}

/**
 * Active ou désactive une diapositive du carrousel.
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<Object>}
 */
export async function toggleCarouselSlide(id, isActive) {
    return updateCarouselSlide(id, { is_active: isActive });
}

/**
 * Supprime une diapositive du carrousel (SuperAdmin).
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deleteCarouselSlide(id) {
    if (!id) throw new Error('ID diapositive manquant.');
    const { error } = await supabase
        .from('carousel_slides')
        .delete()
        .eq('id', id);

    if (error) {
        throw new Error(`Échec de suppression de la diapositive : ${error.message}`);
    }
    return true;
}

/**
 * Récupère les partenaires officiels de la plateforme (avec repli local).
 * @param {boolean} [includeInactive=false]
 * @returns {Promise<Array>}
 */
export async function fetchPartners(includeInactive = false) {
    try {
        let query = supabase
            .from('partners')
            .select('*')
            .order('display_order', { ascending: true })
            .order('created_at', { ascending: false });

        if (!includeInactive) {
            query = query.eq('is_active', true);
        }

        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive 
                ? DEFAULT_PARTNERS 
                : DEFAULT_PARTNERS.filter((p) => p.is_active);
        }
        return data;
    } catch {
        return includeInactive 
            ? DEFAULT_PARTNERS 
            : DEFAULT_PARTNERS.filter((p) => p.is_active);
    }
}

/**
 * Ajoute un nouveau partenaire (SuperAdmin).
 * @param {Object} partnerData
 * @returns {Promise<Object>}
 */
export async function addPartner(partnerData) {
    if (!partnerData.name?.trim()) {
        throw new Error('Le nom du partenaire est obligatoire.');
    }

    const ALLOWED_CATEGORIES = new Set(['amicale', 'payment', 'local_business', 'sponsor', 'autre']);
    const category = ALLOWED_CATEGORIES.has(partnerData.category) ? partnerData.category : 'autre';
    const catConfig = PARTNER_CATEGORIES[category] || PARTNER_CATEGORIES.autre;

    const payload = {
        name: partnerData.name.trim(),
        category,
        category_label: partnerData.category_label?.trim() || catConfig.label,
        logo_url: partnerData.logo_url?.trim() || '',
        description: partnerData.description?.trim() || '',
        perk: partnerData.perk?.trim() || '',
        badge: partnerData.badge?.trim() || 'Partenaire Officiel',
        website_url: partnerData.website_url?.trim() || '',
        whatsapp_phone: partnerData.whatsapp_phone?.trim() || '',
        display_order: parseInt(partnerData.display_order, 10) || 0,
        is_active: partnerData.is_active !== false,
    };

    let { data, error } = await supabase
        .from('partners')
        .insert([payload])
        .select()
        .single();

    // Repli résilient si la colonne whatsapp_phone n'a pas encore été migrée sur Supabase
    if (error && (error.message?.includes('whatsapp_phone') || error.code === 'PGRST204')) {
        console.warn('[AdminService] Colonne whatsapp_phone non détectée, repli sans ce champ:', error.message);
        const { whatsapp_phone, ...fallbackPayload } = payload;
        const retry = await supabase
            .from('partners')
            .insert([fallbackPayload])
            .select()
            .single();
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        throw new Error(`Échec d'ajout du partenaire : ${error.message}`);
    }
    return data;
}

/**
 * Met à jour un partenaire (SuperAdmin).
 * @param {string} id
 * @param {Object} updates
 * @returns {Promise<Object>}
 */
export async function updatePartner(id, updates) {
    if (!id) throw new Error('ID partenaire manquant.');

    const payload = { ...updates };
    if (payload.name) payload.name = payload.name.trim();
    if (payload.description) payload.description = payload.description.trim();
    if (payload.perk) payload.perk = payload.perk.trim();
    if (payload.whatsapp_phone !== undefined) payload.whatsapp_phone = String(payload.whatsapp_phone || '').trim();
    if (payload.display_order !== undefined) payload.display_order = parseInt(payload.display_order, 10) || 0;

    let { data, error } = await supabase
        .from('partners')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

    // Repli résilient si la colonne whatsapp_phone n'est pas encore présente
    if (error && (error.message?.includes('whatsapp_phone') || error.code === 'PGRST204')) {
        console.warn('[AdminService] Colonne whatsapp_phone non détectée, repli update sans ce champ:', error.message);
        const { whatsapp_phone, ...fallbackPayload } = payload;
        const retry = await supabase
            .from('partners')
            .update(fallbackPayload)
            .eq('id', id)
            .select()
            .single();
        data = retry.data;
        error = retry.error;
    }

    if (error) {
        throw new Error(`Échec de mise à jour du partenaire : ${error.message}`);
    }
    return data;
}

/**
 * Active ou désactive un partenaire.
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<Object>}
 */
export async function togglePartner(id, isActive) {
    return updatePartner(id, { is_active: isActive });
}

/**
 * Supprime un partenaire (SuperAdmin).
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function deletePartner(id) {
    if (!id) throw new Error('ID partenaire manquant.');
    const { error } = await supabase
        .from('partners')
        .delete()
        .eq('id', id);

    if (error) {
        throw new Error(`Échec de suppression du partenaire : ${error.message}`);
    }
    return true;
}

/**
 * Téléverse un média d'administration (bannière ou logo) vers Cloudflare R2 (avec repli Supabase).
 * @param {File|Blob} file
 * @param {string} [folder='carousel'] - 'carousel' ou 'partners'
 * @returns {Promise<string>} URL publique du fichier
 */
export async function uploadAdminMedia(file, folder = 'carousel') {
    if (!file) throw new Error('Aucun fichier fourni.');

    const isCarousel = folder === 'carousel';
    const publicUrl = await uploadMediaFile(file, {
        folder,
        filename: Math.random().toString(36).substring(2, 7),
        maxWidth: isCarousel ? 1200 : 400,
        maxHeight: isCarousel ? 675 : 400,
        quality: isCarousel ? 0.78 : 0.8,
        context: isCarousel ? 'carousel' : 'partner',
    });

    if (!publicUrl) {
        throw new Error("Échec de l'upload du média.");
    }

    return publicUrl;
}

/**
 * Diffuse une notification Web Push native via l'endpoint serverless sécurisé /api/admin-broadcast-push.
 * @param {Object} options
 * @param {string} options.title - Titre de l'alerte (3-80 caractères)
 * @param {string} options.body - Message (5-250 caractères)
 * @param {string} [options.url='/'] - URL de redirection au clic
 * @param {'all'|'sellers'|'buyers'} [options.targetAudience='all'] - Cible
 * @returns {Promise<Object>} Résumé de délivrabilité
 */
export async function broadcastPushNotification({ title, body, url = '/', targetAudience = 'all' } = {}) {
    const cleanTitle = (title || '').trim();
    const cleanBody = (body || '').trim();
    let cleanUrl = (url || '/').trim() || '/';
    if (cleanUrl.startsWith('#')) {
        cleanUrl = `/${cleanUrl}`;
    }

    if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 80) {
        throw new Error('Le titre est obligatoire (entre 3 et 80 caractères).');
    }
    if (!cleanBody || cleanBody.length < 5 || cleanBody.length > 250) {
        throw new Error('Le message est obligatoire (entre 5 et 250 caractères).');
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !session.access_token) {
        throw new Error('Authentification requise. Veuillez vous reconnecter en tant que Super Administrateur.');
    }

    const response = await fetch('/api/admin-broadcast-push', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
            title: cleanTitle,
            body: cleanBody,
            url: cleanUrl,
            targetAudience,
        }),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(result.error || `Erreur lors de la diffusion push (Code ${response.status})`);
    }

    // Filet de sécurité résilient : si l'API n'a pas renvoyé le record sauvegardé, tenter l'enregistrement direct
    if (!result.broadcast) {
        const fallbackBroadcast = await recordPushBroadcastDirectly({
            title: cleanTitle,
            body: cleanBody,
            url: cleanUrl,
            targetAudience,
            sentCount: result.sentCount || 0,
            failureCount: result.failureCount || 0,
            cleanedStaleCount: result.cleanedStaleCount || 0,
        }).catch(() => null);

        if (fallbackBroadcast) {
            result.broadcast = fallbackBroadcast;
            result.historyError = null;
        } else if (!result.historyError) {
            result.historyError = 'Enregistrement dans push_broadcasts impossible (vérifiez la migration SQL et les droits RLS).';
        }
    }

    return result;
}

/**
 * Enregistre directement une diffusion push dans la base de données (filet de sécurité résilient côté SuperAdmin).
 * @param {Object} broadcastData
 * @returns {Promise<Object|null>}
 */
export async function recordPushBroadcastDirectly({
    title,
    body,
    url = '/',
    targetAudience = 'all',
    sentCount = 0,
    failureCount = 0,
    cleanedStaleCount = 0,
} = {}) {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        const { data, error } = await supabase
            .from('push_broadcasts')
            .insert({
                admin_id: user?.id || null,
                title: (title || '').trim(),
                body: (body || '').trim(),
                url: (url || '/').trim(),
                target_audience: targetAudience,
                sent_count: sentCount,
                failure_count: failureCount,
                cleaned_stale_count: cleanedStaleCount,
            })
            .select();

        if (error) {
            console.warn('[AdminService] Échec enregistrement direct push_broadcasts:', error.message);
            return null;
        }
        return (data && data[0]) ? data[0] : null;
    } catch (err) {
        console.warn('[AdminService] Exception recordPushBroadcastDirectly:', err.message);
        return null;
    }
}

/**
 * Récupère l'historique des campagnes push diffusées par le SuperAdmin.
 * @param {Object} [options]
 * @param {boolean} [options.throwOnError=false] - Lève une erreur explicite en cas d'échec RLS ou table manquante
 * @returns {Promise<Array>}
 */
export async function fetchPushBroadcasts({ throwOnError = false } = {}) {
    try {
        const { data: sessionData } = await supabase.auth.getSession().catch(() => ({ data: null }));
        const accessToken = sessionData?.session?.access_token;

        if (accessToken && typeof fetch === 'function') {
            try {
                const response = await fetch('/api/admin-broadcast-push', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify({ action: 'list' }),
                });

                const payload = await response.json().catch(() => ({}));
                if (response.ok && Array.isArray(payload.broadcasts)) {
                    return payload.broadcasts;
                }

                // Erreur serveur explicite (ex. table absente ou config manquante)
                if (response.status >= 500 && payload?.error) {
                    if (throwOnError) {
                        throw new Error(payload.error);
                    }
                    return [];
                }
            } catch (apiErr) {
                // En dev local sans serveur /api/* (ex: vite seul), on poursuit sur le repli Supabase direct
                if (throwOnError && apiErr?.message && !/fetch|network|json/i.test(apiErr.message)) {
                    throw apiErr;
                }
            }
        }

        const { data, error } = await supabase
            .from('push_broadcasts')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(30);

        if (error) {
            console.warn('[AdminService] push_broadcasts non disponible ou non migré:', error.message);
            if (throwOnError) {
                throw new Error(error.message || 'Impossible de lire la table push_broadcasts.');
            }
            return [];
        }
        return data || [];
    } catch (err) {
        if (throwOnError) throw err;
        return [];
    }
}

/**
 * Récupère le nombre d'appareils et terminaux enregistrés pour recevoir les notifications.
 * @returns {Promise<{ total: number, sellers: number, buyers: number }>}
 */
export async function fetchPushSubscribersCount() {
    let globalCount = 0;
    let sellersCount = 0;
    let buyersCount = 0;

    try {
        const { data: globalSubs, error: globalErr } = await supabase
            .from('push_subscriptions')
            .select('role, endpoint');

        if (!globalErr && Array.isArray(globalSubs)) {
            globalCount = globalSubs.length;
            sellersCount = globalSubs.filter((s) => s.role === 'vendeur').length;
            buyersCount = globalSubs.filter((s) => s.role === 'acheteur' || s.role === 'visitor').length;
        }
    } catch {
        // Table push_subscriptions non migrée encore
    }

    // Compléter avec seller_push_subscriptions pour rétrocompatibilité
    try {
        const { count, error } = await supabase
            .from('seller_push_subscriptions')
            .select('id', { count: 'exact', head: true });

        if (!error && typeof count === 'number' && count > 0) {
            if (globalCount === 0) {
                globalCount = count;
                sellersCount = count;
            } else {
                sellersCount = Math.max(sellersCount, count);
                globalCount = Math.max(globalCount, sellersCount + buyersCount);
            }
        }
    } catch {
        // Table seller_push_subscriptions non accessible
    }

    return {
        total: globalCount,
        sellers: sellersCount,
        buyers: buyersCount,
    };
}

/**
 * Récupère le classement officiel des vendeurs depuis l'autorité SuperAdmin.
 * Tente d'abord la RPC SECURITY DEFINER serveur 'get_superadmin_seller_ranking'.
 * En cas d'indisponibilité, utilise le calcul SuperAdmin local direct (activeSellers + sellerStatsMap).
 * @returns {Promise<Array>}
 */
/**
 * Calcule une carte d'avis publics (moyenne & nombre d'avis) par seller_id.
 * @returns {Promise<Map<string, { avgRating: number, reviewCount: number }>>}
 */
async function fetchSellerReviewsSummaryMap() {
    const map = new Map();
    try {
        const { data, error } = await supabase
            .from('reviews')
            .select('seller_id, rating');
        if (error || !Array.isArray(data)) return map;

        const agg = new Map();
        data.forEach((r) => {
            if (!r?.seller_id) return;
            const prev = agg.get(r.seller_id) || { sum: 0, count: 0 };
            prev.sum += Number(r.rating) || 0;
            prev.count += 1;
            agg.set(r.seller_id, prev);
        });

        agg.forEach((v, k) => {
            map.set(k, {
                avgRating: v.count > 0 ? Number((v.sum / v.count).toFixed(1)) : 0,
                reviewCount: v.count,
            });
        });
    } catch {}
    return map;
}

/**
 * Construit le palier de classement à partir du score en points.
 * @param {number} pts
 */
function resolveLeaderboardTier(pts = 0) {
    if (pts >= 300) {
        return { id: 'diamant', name: 'Diamant', icon: '💎', color: '#06b6d4', badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300' };
    }
    if (pts >= 150) {
        return { id: 'or', name: 'Or', icon: '🥇', color: '#f59e0b', badgeClass: 'bg-amber-50 text-amber-800 border-amber-300' };
    }
    if (pts >= 50) {
        return { id: 'argent', name: 'Argent', icon: '🥈', color: '#64748b', badgeClass: 'bg-slate-100 text-slate-800 border-slate-300' };
    }
    return { id: 'bronze', name: 'Bronze', icon: '🥉', color: '#c2410c', badgeClass: 'bg-orange-50 text-orange-900 border-orange-300' };
}

export async function fetchSuperAdminLeaderboard() {
    const reviewsMapPromise = fetchSellerReviewsSummaryMap();

    try {
        // 1. Appel de la RPC d'autorité SuperAdmin
        const [{ data, error }, reviewsMap] = await Promise.all([
            supabase.rpc('get_superadmin_seller_ranking'),
            reviewsMapPromise,
        ]);

        if (!error && Array.isArray(data) && data.length > 0) {
            return data.map((s, idx) => {
                const rev = reviewsMap.get(s.id) || { avgRating: 0, reviewCount: 0 };
                return {
                    id: s.id,
                    rank: Number(s.rank) || (idx + 1),
                    shopName: s.shop_name || `Boutique ${s.prenom || 'Marchand'}`,
                    shop_name: s.shop_name,
                    prenom: s.prenom,
                    nom: s.nom,
                    avatar_url: s.avatar_url,
                    logo_url: s.logo_url || s.avatar_url || null,
                    pavillon: s.pavillon,
                    chambre: s.chambre,
                    is_open: s.is_open !== false,
                    role: s.role,
                    subscription_plan: s.subscription_plan,
                    deliveredCount: Number(s.delivered_count) || 0,
                    cancelledBySellerCount: Number(s.cancelled_by_seller_count) || 0,
                    activeProducts: Number(s.active_products_count) || 0,
                    avgRating: rev.avgRating,
                    reviewCount: rev.reviewCount,
                    reviewsCount: rev.reviewCount,
                    points: Number(s.points) || 0,
                    tier: {
                        id: s.tier_id || 'bronze',
                        name: s.tier_name || 'Bronze',
                        icon: s.tier_icon || '🥉',
                        color: s.tier_color || '#c2410c',
                        badgeClass: s.tier_id === 'diamant' ? 'bg-cyan-50 text-cyan-800 border-cyan-300' :
                                    s.tier_id === 'or' ? 'bg-amber-50 text-amber-800 border-amber-300' :
                                    s.tier_id === 'argent' ? 'bg-slate-100 text-slate-800 border-slate-300' :
                                    'bg-orange-50 text-orange-900 border-orange-300',
                    },
                };
            });
        }
    } catch (rpcErr) {
        console.warn('[AdminService] RPC get_superadmin_seller_ranking non disponible, repli local:', rpcErr);
    }

    // 2. Repli résilient : Calcul via la supervision SuperAdmin + RPC stats publiques si RLS restreint les commandes
    try {
        const [sellers, orders, productsRes, rpcStatsRes, reviewsMap] = await Promise.all([
            fetchActiveSellers().catch(() => []),
            fetchAllOrdersAdmin().catch(() => []),
            supabase.from('products').select('seller_id, is_active, stock').then((r) => r.data || []).catch(() => []),
            supabase.rpc('get_seller_stats').then((r) => (!r.error && Array.isArray(r.data) ? r.data : [])).catch(() => []),
            reviewsMapPromise,
        ]);

        const statsMap = buildAllSellersStatsMap(orders);
        const rpcMap = new Map();
        (rpcStatsRes || []).forEach((st) => {
            if (st?.seller_id) {
                rpcMap.set(st.seller_id, {
                    deliveredCount: Number(st.delivered_orders_count) || 0,
                    cancelledBySellerCount: Number(st.cancelled_by_seller_count) || 0,
                    activeProducts: Number(st.active_products_count) || 0,
                });
            }
        });

        const productCountMap = new Map();
        (productsRes || []).forEach((p) => {
            if (p?.seller_id && p.is_active !== false && p.stock !== 0) {
                productCountMap.set(p.seller_id, (productCountMap.get(p.seller_id) || 0) + 1);
            }
        });

        const activeSellersList = (sellers || []).filter(
            (s) => (s.role === 'vendeur' || s.role === 'superadmin') && !s.is_suspended
        );

        const rankedList = activeSellersList.map((s) => {
            const stat = statsMap[s.id];
            const rpcSt = rpcMap.get(s.id);
            const delivered = stat ? (stat.deliveredCount || 0) : (rpcSt?.deliveredCount || 0);
            const cancelledBySeller = stat ? (stat.cancelledBySellerCount || 0) : (rpcSt?.cancelledBySellerCount || 0);
            const activeProducts = productCountMap.get(s.id) ?? (rpcSt?.activeProducts || 0);
            const rev = reviewsMap.get(s.id) || { avgRating: 0, reviewCount: 0 };

            const hasCompleteProfile = Boolean(s.shop_name && (s.telephone || s.phone) && s.pavillon && s.chambre);
            const profileBonus = hasCompleteProfile ? 5 : 0;
            const shopBonus = (s.is_open !== false && activeProducts > 0) ? 5 : 0;
            const pts = Math.max(0, (delivered * 10) - (cancelledBySeller * 5) + profileBonus + shopBonus);
            const tier = resolveLeaderboardTier(pts);

            return {
                id: s.id,
                shopName: s.shop_name || `Boutique ${s.prenom || 'Marchand'}`,
                shop_name: s.shop_name,
                prenom: s.prenom,
                nom: s.nom,
                avatar_url: s.avatar_url,
                logo_url: s.logo_url || s.avatar_url || null,
                pavillon: s.pavillon,
                chambre: s.chambre,
                is_open: s.is_open !== false,
                role: s.role,
                subscription_plan: s.subscription_plan,
                deliveredCount: delivered,
                cancelledBySellerCount: cancelledBySeller,
                activeProducts,
                avgRating: rev.avgRating,
                reviewCount: rev.reviewCount,
                reviewsCount: rev.reviewCount,
                points: pts,
                tier,
            };
        });

        rankedList.sort((a, b) => {
            if (b.points !== a.points) return b.points - a.points;
            if (b.deliveredCount !== a.deliveredCount) return b.deliveredCount - a.deliveredCount;
            return b.activeProducts - a.activeProducts;
        });

        return rankedList.map((s, index) => ({
            ...s,
            rank: index + 1,
        }));
    } catch (fallbackErr) {
        console.error('[AdminService] Échec complet calcul leaderboard SuperAdmin:', fallbackErr);
        return [];
    }
}

/**
 * Crée un nouveau compte utilisateur (acheteur ou vendeur) via l'endpoint sécurisé SuperAdmin.
 * @param {Object} payload
 * @returns {Promise<{ success: boolean, profile: Object, temporaryPassword?: string|null }>}
 */
export async function adminCreateAccount(payload = {}) {
    if (!payload || typeof payload !== 'object') {
        throw new Error('Données de création de compte invalides.');
    }
    if (payload.role === 'superadmin') {
        throw new Error("Action interdite : la nomination au rôle SuperAdmin s'effectue exclusivement depuis le SQL Editor.");
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) {
        throw new Error('Session SuperAdmin expirée. Veuillez vous reconnecter.');
    }

    const response = await fetch('/api/admin-create-account', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });

    let result = null;
    try {
        result = await response.json();
    } catch {
        result = null;
    }

    if (!response.ok || !result?.success) {
        throw new Error(result?.error || 'Impossible de créer le compte utilisateur.');
    }

    return result;
}

/**
 * Récupère les statistiques de visites journalières pour le dashboard SuperAdmin.
 * @param {number} [days=7]
 * @returns {Promise<{ today_visits: number, today_unique: number, yesterday_visits: number, last_7_days_visits: number, history: Array<Object> }>}
 */
export async function fetchAdminDailyVisits(days = 7) {
    try {
        const { data, error } = await supabase.rpc('admin_get_daily_visits', { p_days: days });
        if (error || !data) {
            return { today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] };
        }
        return {
            today_visits: Number(data.today_visits || 0),
            today_unique: Number(data.today_unique || 0),
            yesterday_visits: Number(data.yesterday_visits || 0),
            last_7_days_visits: Number(data.last_7_days_visits || 0),
            history: Array.isArray(data.history) ? data.history : [],
        };
    } catch {
        return { today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] };
    }
}

export default {
    ensureAdminSellerProfile,
    verifyAdminRole,
    loginAdmin,
    fetchGlobalMetrics,
    fetchPendingSellers,
    fetchActiveSellers,
    fetchAllProductsAdmin,
    fetchAllOrdersAdmin,
    fetchAllProfilesAdmin,
    approveSeller,
    rejectSeller,
    suspendSeller,
    revokeSeller,
    deleteSellerAccount,
    deleteProductAdmin,
    fetchDeliveryLocations,
    addDeliveryLocation,
    toggleDeliveryLocation,
    deleteDeliveryLocation,
    updateOrderStatusAdmin,
    updateUserRoleAdmin,
    grantSellerTrialExtension,
    manuallyActivateSubscription,
    adminResetSellerPassword,
    adminCreateAccount,
    fetchAdminDailyVisits,
    fetchPendingSubscriptionPayments,
    approveSubscriptionPayment,
    rejectSubscriptionPayment,
    DEFAULT_DELIVERY_LOCATIONS,
    fetchCarouselSlides,
    addCarouselSlide,
    updateCarouselSlide,
    toggleCarouselSlide,
    deleteCarouselSlide,
    fetchPartners,
    addPartner,
    updatePartner,
    togglePartner,
    deletePartner,
    uploadAdminMedia,
    broadcastPushNotification,
    recordPushBroadcastDirectly,
    fetchPushBroadcasts,
    fetchPushSubscribersCount,
    computeSellerOrderStats,
    buildAllSellersStatsMap,
    fetchSuperAdminLeaderboard,
};

