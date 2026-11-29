/**
 * Service de Gamification & Classement des Vendeurs : Campus Market UIDT
 * Calcul méritocratique des points et classement des marchands du campus.
 *
 * Règle stricte : Les gains ou pénalités de points sont strictement calibrés entre 5 et 10 points (jamais plus de 10).
 */

import { supabase } from './supabase.js';
import { computeSubscriptionStatus } from '../config/subscription.js';
import { fetchSuperAdminLeaderboard } from './admin-service.js';

export const POINTS_RULES = {
    DELIVERED_ORDER: 10,       // +10 pts par commande livrée avec succès (le maximum autorisé)
    REVIEW_5_STAR: 8,          // +8 pts pour un avis client 5 étoiles
    REVIEW_4_STAR: 6,          // +6 pts pour un avis client 4 étoiles
    REVIEW_3_STAR: 5,          // +5 pts pour un avis client 3 étoiles
    PROFILE_COMPLETE_BONUS: 5, // +5 pts pour un profil marchand 100% complété
    ACTIVE_SHOP_BONUS: 5,      // +5 pts pour une boutique ouverte avec au moins 1 article en vente
    CANCELLED_PENALTY: 5,      // -5 pts de pénalité pour commande annulée PAR LE VENDEUR (0 pt si annulée par l'acheteur)
};

export const SELLER_TIERS = [
    {
        id: 'diamant',
        name: 'Diamant',
        icon: '💎',
        min: 300,
        badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300',
        color: '#06b6d4',
        title: 'Marchand Élite Campus',
    },
    {
        id: 'or',
        name: 'Or',
        icon: '🥇',
        min: 150,
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
        color: '#f59e0b',
        title: 'Marchand Expert',
    },
    {
        id: 'argent',
        name: 'Argent',
        icon: '🥈',
        min: 50,
        badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
        color: '#64748b',
        title: 'Marchand Confirmé',
    },
    {
        id: 'bronze',
        name: 'Bronze',
        icon: '🥉',
        min: 0,
        badgeClass: 'bg-orange-50 text-orange-900 border-orange-300',
        color: '#c2410c',
        title: 'Marchand Novice',
    },
];

/**
 * Détermine le palier et la progression vers le niveau supérieur selon les points cumulés.
 * @param {number} points
 * @returns {Object}
 */
export function getSellerTier(points = 0) {
    const validPoints = Math.max(0, Number(points) || 0);

    for (let i = 0; i < SELLER_TIERS.length; i++) {
        const tier = SELLER_TIERS[i];
        if (validPoints >= tier.min) {
            const nextTier = i > 0 ? SELLER_TIERS[i - 1] : null;
            let progressPercent = 100;
            let pointsToNextTier = 0;

            if (nextTier) {
                const range = nextTier.min - tier.min;
                const earned = validPoints - tier.min;
                progressPercent = Math.min(100, Math.round((earned / range) * 100));
                pointsToNextTier = Math.max(0, nextTier.min - validPoints);
            }

            return {
                id: tier.id,
                name: tier.name,
                icon: tier.icon,
                badgeClass: tier.badgeClass,
                color: tier.color,
                title: tier.title,
                minPoints: tier.min,
                nextTierName: nextTier?.name || null,
                nextTierMin: nextTier?.min || null,
                pointsToNextTier,
                progressPercent,
            };
        }
    }

    return getSellerTier(0);
}

/**
 * Calcule fidèlement les points d'un marchand selon son activité réelle.
 * @param {Object} params
 * @param {Object} params.seller - Profil vendeur
 * @param {Array} [params.orders=[]] - Liste des commandes associées
 * @param {Array} [params.reviews=[]] - Liste des avis clients
 * @param {number} [params.activeProductsCount=0] - Nombre d'articles actifs en stock
 * @returns {Object}
 */
export function computeSellerPoints({ seller = {}, orders = [], reviews = [], activeProductsCount = 0 } = {}) {
    const sId = seller?.id;
    const sellerOrders = (orders || []).filter((o) => (o.seller_id === sId || o.seller?.id === sId));
    const sellerReviews = (reviews || []).filter((r) => (r.seller_id === sId));

    // 1. Points Commandes Livrées (+10 pts par commande livrée)
    const deliveredCount = sellerOrders.filter((o) => o.status === 'delivered').length;
    const deliveredPoints = deliveredCount * POINTS_RULES.DELIVERED_ORDER;

    // 2. Pénalité Commandes Annulées (-5 pts par annulation VENDEUR uniquement)
    // Règle d'équité : Seules les commandes annulées/refusées PAR LE VENDEUR (cancelled_by === 'seller')
    // sont pénalisées. Les annulations faites par le client/acheteur (cancelled_by === 'buyer') n'entraînent aucune pénalité (0 pt).
    const cancelledOrders = sellerOrders.filter((o) => o.status === 'cancelled');
    const cancelledBySellerCount = cancelledOrders.filter((o) => o.cancelled_by === 'seller').length;
    const cancelledByBuyerCount = cancelledOrders.filter((o) => o.cancelled_by === 'buyer').length;
    const cancelledPenalty = cancelledBySellerCount * POINTS_RULES.CANCELLED_PENALTY;

    // 3. Points Avis Clients (8 pts pour 5★, 6 pts pour 4★, 5 pts pour 3★)
    let reviewsPoints = 0;
    sellerReviews.forEach((r) => {
        const rating = Number(r.rating) || 0;
        if (rating >= 5) reviewsPoints += POINTS_RULES.REVIEW_5_STAR;
        else if (rating >= 4) reviewsPoints += POINTS_RULES.REVIEW_4_STAR;
        else if (rating >= 3) reviewsPoints += POINTS_RULES.REVIEW_3_STAR;
    });

    // 4. Bonus Profil Vendeur Complet (+5 pts)
    const hasShopName = Boolean(seller?.shop_name);
    const hasPhone = Boolean(seller?.telephone || seller?.phone);
    const hasPavillon = Boolean(seller?.pavillon);
    const hasChambre = Boolean(seller?.chambre);
    const isProfileComplete = hasShopName && hasPhone && hasPavillon && hasChambre;
    const profileBonus = isProfileComplete ? POINTS_RULES.PROFILE_COMPLETE_BONUS : 0;

    // 5. Bonus Boutique Active (+5 pts si ouverte avec au moins 1 article disponible)
    const isOpen = seller?.is_open !== false;
    const isActiveShop = isOpen && (activeProductsCount > 0);
    const activeShopBonus = isActiveShop ? POINTS_RULES.ACTIVE_SHOP_BONUS : 0;

    // Total final clampé à 0 minimum
    const rawTotal = deliveredPoints + reviewsPoints + profileBonus + activeShopBonus - cancelledPenalty;
    const totalPoints = Math.max(0, rawTotal);

    const tier = getSellerTier(totalPoints);

    return {
        totalPoints,
        deliveredCount,
        cancelledCount: cancelledOrders.length,
        cancelledBySellerCount,
        cancelledByBuyerCount,
        reviewsCount: sellerReviews.length,
        breakdown: {
            deliveredPoints,
            reviewsPoints,
            profileBonus,
            activeShopBonus,
            cancelledPenalty,
            cancelledBySellerCount,
            cancelledByBuyerCount,
        },
        tier,
    };
}

/**
 * Construit le classement global officiel de tous les vendeurs du campus (Leaderboard).
 * @param {Array} sellers - Liste de tous les vendeurs
 * @param {Array} [allOrders=[]] - Liste de toutes les commandes
 * @param {Array} [allReviews=[]] - Liste de tous les avis
 * @param {Map|Record} [productCountsMap={}] - Nombre de produits actifs par vendeur
 * @returns {Array} Liste triée des vendeurs avec rang (rank: 1, 2, ...)
 */
export function buildSellersLeaderboard(sellers = [], allOrders = [], allReviews = [], productCountsMap = {}, { allowAllActive = false } = {}) {
    if (!Array.isArray(sellers) || sellers.length === 0) return [];

    // Seuls les marchands détenant un pack payant actif ou superadmin (ou tous si allowAllActive = true)
    const eligibleSellers = sellers.filter((s) => {
        if (allowAllActive) {
            return s.role === 'vendeur' || s.role === 'superadmin';
        }
        const sub = computeSubscriptionStatus(s);
        return Boolean(sub.isPaid || sub.isSuperAdmin);
    });

    if (eligibleSellers.length === 0) return [];

    const getProdCount = (sId) => {
        if (!sId) return 0;
        if (productCountsMap instanceof Map) return productCountsMap.get(sId) || 0;
        return Number(productCountsMap[sId]) || 0;
    };

    const computedList = eligibleSellers.map((s) => {
        const prodCount = getProdCount(s.id);
        const pointsData = computeSellerPoints({
            seller: s,
            orders: allOrders,
            reviews: allReviews,
            activeProductsCount: prodCount,
        });

        const sOrders = allOrders.filter((o) => (o.seller_id === s.id || o.seller?.id === s.id));
        const deliveredOrders = sOrders.filter((o) => o.status === 'delivered');
        const deliveredAmount = deliveredOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
        const cancelledAmount = sOrders.filter((o) => o.status === 'cancelled').reduce((sum, o) => sum + (Number(o.price) || 0), 0);
        const realRevenue = deliveredAmount + cancelledAmount;

        const sReviews = allReviews.filter((r) => r.seller_id === s.id);
        const avgRating = sReviews.length > 0
            ? Number((sReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / sReviews.length).toFixed(1))
            : 0;

        return {
            ...s,
            points: pointsData.totalPoints,
            tier: pointsData.tier,
            breakdown: pointsData.breakdown,
            deliveredCount: pointsData.deliveredCount,
            cancelledCount: pointsData.cancelledCount,
            cancelledBySellerCount: pointsData.cancelledBySellerCount,
            cancelledByBuyerCount: pointsData.cancelledByBuyerCount,
            reviewCount: sReviews.length,
            avgRating,
            realRevenue,
            activeProducts: prodCount,
            shopName: s.shop_name || (s.prenom ? `Boutique ${s.prenom}` : 'Boutique Marchand'),
        };
    });

    // Tri multi-critères :
    // 1. Total Points décroissant
    // 2. Commandes livrées décroissantes
    // 3. CA Réel décroissant
    // 4. Note moyenne décroissante
    computedList.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.deliveredCount !== a.deliveredCount) return b.deliveredCount - a.deliveredCount;
        if (b.realRevenue !== a.realRevenue) return b.realRevenue - a.realRevenue;
        return b.avgRating - a.avgRating;
    });

    // Attribution du rang (1, 2, 3...)
    return computedList.map((seller, index) => ({
        ...seller,
        rank: index + 1,
    }));
}

/**
 * Récupère le rang et les statistiques de classement d'un vendeur donné dans le leaderboard.
 * @param {string} sellerId
 * @param {Array} leaderboard
 * @returns {Object}
 */
export function getSellerRankInfo(sellerId, leaderboard = []) {
    if (!sellerId || !Array.isArray(leaderboard)) {
        return {
            rank: null,
            totalSellers: 0,
            seller: null,
            tier: getSellerTier(0),
            points: 0,
            isPaid: false,
        };
    }

    const found = leaderboard.find((s) => s.id === sellerId);
    if (found) {
        return {
            rank: found.rank,
            totalSellers: leaderboard.length,
            seller: found,
            tier: found.tier,
            points: found.points,
            isPaid: true,
        };
    }

    if (leaderboard.currentSellerInfo && leaderboard.currentSellerInfo.id === sellerId) {
        return {
            rank: null,
            totalSellers: leaderboard.length,
            seller: leaderboard.currentSellerInfo,
            tier: leaderboard.currentSellerInfo.tier,
            points: leaderboard.currentSellerInfo.points,
            isPaid: false,
        };
    }

    return {
        rank: null,
        totalSellers: leaderboard.length,
        seller: null,
        tier: getSellerTier(0),
        points: 0,
        isPaid: false,
    };
}

/**
 * Récupère le classement officiel inter-vendeurs de manière fiable et sécurisée.
 * Résout le cloisonnement RLS sur les commandes en interrogeant la RPC Postgres SECURITY DEFINER.
 * @param {Object} [params]
 * @param {string} [params.currentSellerId]
 * @returns {Promise<Array>} Liste ordonnée de tous les marchands classés avec rank, points, tier, stats
 */
/**
 * Récupère le classement officiel des marchands en interrogeant l'autorité SuperAdmin.
 * Évite les requêtes manuelles éparpillées en base et les blocages RLS.
 * @param {Object} [params]
 * @param {string} [params.currentSellerId]
 * @returns {Promise<Array>} Liste ordonnée de tous les marchands classés avec rank, points, tier, stats
 */
export async function fetchCampusLeaderboard({ currentSellerId = null } = {}) {
    try {
        // 1. Interrogation prioritaire de l'autorité SuperAdmin (RPC serveur ou supervision en mémoire)
        const superAdminLeaderboard = await fetchSuperAdminLeaderboard();
        if (Array.isArray(superAdminLeaderboard) && superAdminLeaderboard.length > 0) {
            if (currentSellerId) {
                const found = superAdminLeaderboard.find((s) => s.id === currentSellerId);
                if (found) {
                    superAdminLeaderboard.currentSellerInfo = found;
                }
            }
            return superAdminLeaderboard;
        }

        // 2. Repli résilient : vue publique sans PII (ni chambre, ni téléphone) + stats publiques
        let profRes = await supabase
            .from('public_seller_profiles')
            .select('id, role, shop_name, prenom, nom, pavillon, is_open, avatar_url, subscription_plan, subscription_expires_at, subscription_status')
            .in('role', ['vendeur', 'superadmin']);

        if (profRes.error && (profRes.error.code === '42P01' || profRes.error.code === 'PGRST205')) {
            profRes = await supabase
                .from('profiles')
                .select('id, role, shop_name, prenom, nom, pavillon, is_open, avatar_url, subscription_plan, subscription_expires_at, subscription_status')
                .in('role', ['vendeur', 'superadmin']);
        }

        const [{ data: reviews }, { data: products }] = await Promise.all([
            supabase.from('reviews').select('seller_id, rating'),
            supabase.from('products').select('seller_id, is_active, stock'),
        ]);
        const profiles = profRes.data;
        const profErr = profRes.error;

        if (profErr) {
            console.warn('[Leaderboard] Erreur lecture profils repli:', profErr.message);
        }

        const allProfiles = (profiles || []).map((p) => ({
            ...p,
            logo_url: p.avatar_url || null,
        }));

        const productCountsMap = new Map();
        (products || []).forEach((prod) => {
            if (prod?.seller_id && prod.is_active !== false && prod.stock !== 0) {
                productCountsMap.set(prod.seller_id, (productCountsMap.get(prod.seller_id) || 0) + 1);
            }
        });

        let syntheticOrders = [];
        try {
            const { data: rpcStats } = await supabase.rpc('get_seller_stats');
            if (Array.isArray(rpcStats)) {
                rpcStats.forEach((st) => {
                    if (!st?.seller_id) return;
                    const delivered = Number(st.delivered_orders_count) || 0;
                    const cancelled = Number(st.cancelled_by_seller_count) || 0;
                    for (let i = 0; i < delivered; i++) {
                        syntheticOrders.push({ seller_id: st.seller_id, status: 'delivered', price: 0 });
                    }
                    for (let i = 0; i < cancelled; i++) {
                        syntheticOrders.push({ seller_id: st.seller_id, status: 'cancelled', cancelled_by: 'seller', price: 0 });
                    }
                });
            }
        } catch {}

        const leaderboard = buildSellersLeaderboard(allProfiles, syntheticOrders, reviews || [], productCountsMap, {
            allowAllActive: true,
        });

        if (currentSellerId) {
            const found = leaderboard.find((s) => s.id === currentSellerId);
            if (found) {
                leaderboard.currentSellerInfo = found;
            }
        }

        return leaderboard;
    } catch (err) {
        console.error('[Leaderboard] Échec récupération leaderboard SuperAdmin:', err);
        return [];
    }
}

export default {
    POINTS_RULES,
    SELLER_TIERS,
    getSellerTier,
    computeSellerPoints,
    buildSellersLeaderboard,
    getSellerRankInfo,
    fetchCampusLeaderboard,
};
