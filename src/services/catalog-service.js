/**
 * Service de gestion du catalogue et recherche Campus Market.
 * Interagit avec Supabase et exploite la recherche floue (Levenshtein).
 */

import { supabase } from './supabase.js';
import { levenshteinDistance } from '../utils/levenshtein.js';
import { getSuspendedSellersCache } from './admin-service.js';
import { computeSubscriptionStatus, FEATURE_FLAGS, resolvePlanKey } from '../config/subscription.js';

// Clés de persistance locale pour tolérance hors-ligne
const PRODUCTS_CACHE_KEY = 'campus_market_cached_products';
const TOPSHOPS_CACHE_KEY = 'campus_market_cached_top_shops';

// Cache mémoire
let memoryProductsCache = [];
let memoryTopShopsCache = [];

/**
 * Récupère les produits persistés en LocalStorage / Mémoire.
 * @returns {Array}
 */
function getLocalCachedProducts() {
    if (memoryProductsCache.length > 0) return memoryProductsCache;
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
            if (raw) {
                memoryProductsCache = JSON.parse(raw);
                return memoryProductsCache;
            }
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur lecture cache local:', err);
    }
    return [];
}

const PUBLIC_SELLER_COLUMNS =
    'id, prenom, nom, is_open, role, pavillon, shop_name, shop_category, subscription_plan, subscription_status, pack_actuel, subscription_expires_at, trial_started_at, trial_ends_at, created_at, avatar_url';

function stripSensitiveSellerFields(seller) {
    if (!seller || typeof seller !== 'object') return seller;
    const { telephone, phone, chambre, email, must_change_password, ...safeSeller } = seller;
    return safeSeller;
}

const MINIMAL_PUBLIC_SELLER_COLUMNS = 'id, prenom, nom, shop_name, pavillon, is_open, role, avatar_url';

async function fetchPublicSellersList({ sellerId = null, signal = null } = {}) {
    let viewQuery = supabase.from('public_seller_profiles').select(PUBLIC_SELLER_COLUMNS);
    if (sellerId) viewQuery = viewQuery.eq('id', sellerId);
    if (signal) viewQuery = viewQuery.abortSignal(signal);

    const viewRes = await viewQuery;
    if (!viewRes.error && Array.isArray(viewRes.data) && viewRes.data.length > 0) {
        return { data: viewRes.data.map(stripSensitiveSellerFields), error: null };
    }

    // Repli colonnes minimales si une colonne manque en base (code 42703)
    if (viewRes.error?.code === '42703') {
        let minQuery = supabase.from('public_seller_profiles').select(MINIMAL_PUBLIC_SELLER_COLUMNS);
        if (sellerId) minQuery = minQuery.eq('id', sellerId);
        if (signal) minQuery = minQuery.abortSignal(signal);
        const minRes = await minQuery;
        if (!minRes.error && Array.isArray(minRes.data) && minRes.data.length > 0) {
            return { data: minRes.data.map(stripSensitiveSellerFields), error: null };
        }
    }

    // Repli sécurisé via RPC SECURITY DEFINER (contourne les blocages RLS anon sur profiles)
    try {
        const rpcRes = await supabase.rpc('get_public_sellers', { p_seller_id: sellerId || null });
        if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
            return { data: rpcRes.data.map(stripSensitiveSellerFields), error: null };
        }
    } catch {}

    // Repli rétrocompatible avant exécution de la migration SQL : sélection strictement sans PII
    let fbQuery = supabase
        .from('profiles')
        .select(PUBLIC_SELLER_COLUMNS)
        .in('role', ['vendeur', 'superadmin']);
    if (sellerId) fbQuery = fbQuery.eq('id', sellerId);
    if (signal) fbQuery = fbQuery.abortSignal(signal);

    const fbRes = await fbQuery;
    return {
        data: (fbRes.data || []).map(stripSensitiveSellerFields),
        error: fbRes.error || null,
    };
}

/**
 * Récupère les coordonnées commerciales publiques d'un vendeur actif (nom de boutique, téléphone, pavillon)
 * via la RPC sécurisée `get_seller_contact` (sans exposer email ni chambre).
 * @param {string} sellerId
 * @returns {Promise<{ telephone: string, pavillon: string, shop_name?: string, prenom?: string, nom?: string }|null>}
 */
export async function fetchAuthenticatedSellerContact(sellerId) {
    if (!sellerId) return null;
    try {
        const { data, error } = await supabase.rpc('get_seller_contact', { p_seller_id: sellerId });
        if (!error && Array.isArray(data) && data[0]) {
            return data[0];
        }
    } catch {}
    return null;
}

/**
 * Sauvegarde les produits en LocalStorage et mémoire (sans données PII vendeur).
 * @param {Array} products
 */
function saveLocalCachedProducts(products) {
    if (!products || !Array.isArray(products) || products.length === 0) return;
    const sanitizedProducts = products.map((p) => ({
        ...p,
        seller: stripSensitiveSellerFields(p.seller),
    }));
    memoryProductsCache = sanitizedProducts;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(sanitizedProducts));
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur écriture cache local:', err);
    }
}

/**
 * Vide les caches mémoire et localStorage des produits/boutiques après mutation catalogue.
 */
export function clearProductsCache() {
    memoryProductsCache = [];
    memoryTopShopsCache = [];
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(PRODUCTS_CACHE_KEY);
            localStorage.removeItem(TOPSHOPS_CACHE_KEY);
        }
    } catch {}
}

/**
 * Récupère les top shops depuis le cache local.
 * @returns {Array}
 */
function getLocalCachedTopShops() {
    if (memoryTopShopsCache.length > 0) return memoryTopShopsCache;
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(TOPSHOPS_CACHE_KEY);
            if (raw) {
                memoryTopShopsCache = JSON.parse(raw);
                return memoryTopShopsCache;
            }
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur lecture cache top shops:', err);
    }
    return [];
}

/**
 * Sauvegarde les top shops en LocalStorage et mémoire.
 * @param {Array} shops
 */
function saveLocalCachedTopShops(shops) {
    if (!shops || !Array.isArray(shops) || shops.length === 0) return;
    memoryTopShopsCache = shops;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(TOPSHOPS_CACHE_KEY, JSON.stringify(shops));
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur écriture cache top shops:', err);
    }
}

/**
 * Catégories officielles de Campus Market
 */
export const CATEGORIES = [
    { id: 'all', label: 'Toutes les offres', icon: 'fa-table-cells-large' },
    { id: 'plats-boissons', label: 'Plats & Boissons', icon: 'fa-utensils' },
    { id: 'vetements', label: 'Vêtements', icon: 'fa-shirt' },
    { id: 'bijoux-accessoires', label: 'Bijoux & Accessoires', icon: 'fa-gem' },
    { id: 'fournitures', label: 'Fournitures & Tech', icon: 'fa-book' },
    { id: 'beaute-soins', label: 'Beauté & Soins', icon: 'fa-spa' },
    { id: 'epicerie-boissons', label: 'Épicerie & Boissons', icon: 'fa-basket-shopping' },
    { id: 'hightech-electronique', label: 'High-Tech & Électronique', icon: 'fa-laptop' },
    { id: 'livres-polycopies', label: 'Livres & Polycopies', icon: 'fa-book-open' },
    { id: 'sports-loisirs', label: 'Sports & Loisirs', icon: 'fa-futbol' },
    { id: 'services', label: 'Services Campus', icon: 'fa-handshake' },
    { id: 'autres', label: 'Autres', icon: 'fa-box' },
];

/**
 * Retourne le libellé lisible d'une catégorie à partir de son identifiant (slug) ou libellé.
 * @param {string} category
 * @returns {string}
 */
export function getCategoryLabel(category) {
    if (!category) return 'Article';
    const raw = String(category).trim();
    const match = CATEGORIES.find((c) => c.id === raw || c.id === raw.toLowerCase() || c.label === raw);
    if (match) return match.label;
    return raw
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Regroupe une liste de produits par catégorie normalisée (ordre de CATEGORIES),
 * en plaçant toujours les produits disponibles avant les indisponibles dans chaque rayon.
 * Utile pour l'affichage en rayons / étagères façon Amazon & Jumia sur la page d'accueil.
 * @param {Array<Object>} products
 * @returns {Array<{ id: string, label: string, icon: string, products: Array<Object> }>}
 */
export function groupProductsByCategory(products = []) {
    if (!Array.isArray(products) || products.length === 0) return [];

    const officialCategories = CATEGORIES.filter((c) => c.id !== 'all');
    const byId = new Map(officialCategories.map((c) => [c.id, { ...c, products: [] }]));

    for (const product of products) {
        if (!product) continue;
        const rawCat = String(product.category || '').trim();
        const lowerCat = rawCat.toLowerCase();
        const match = officialCategories.find(
            (c) => c.id === lowerCat || c.label.toLowerCase() === lowerCat
        );
        const bucketId = match ? match.id : 'autres';
        const bucket = byId.get(bucketId) || byId.get('autres');
        if (bucket) {
            bucket.products.push(product);
        }
    }

    const sections = [];
    for (const cat of officialCategories) {
        const bucket = byId.get(cat.id);
        if (!bucket || bucket.products.length === 0) continue;
        const available = bucket.products.filter((p) => !isProductUnavailable(p));
        const unavailable = bucket.products.filter((p) => isProductUnavailable(p));
        sections.push({
            id: bucket.id,
            label: bucket.label,
            icon: bucket.icon,
            products: [...available, ...unavailable],
        });
    }

    return sections;
}

/**
 * Indique si un produit est momentanément indisponible (rupture, boutique fermée ou suspendue).
 * @param {Object} product
 * @returns {boolean}
 */
export function isProductUnavailable(product) {
    if (!product) return true;
    const seller = product.seller;
    const isSuspended = seller
        ? (seller.is_suspended === true || seller.role === 'vendeur_desactive' || seller.role === 'suspendu')
        : false;
    const isOpen = seller ? (seller.is_open !== false && !isSuspended) : true;
    const isOutOfStock = product.stock === 0;
    return !isOpen || isOutOfStock || isSuspended;
}

/**
 * Masque uniquement les produits en excès au-delà du plafond autorisé par le pack du vendeur.
 * Conserve les produits en rupture (stock = 0) tant qu'ils restent dans la limite du pack.
 * @param {Array} products
 * @returns {Array}
 */
export function capExcessSellerProducts(products = []) {
    const countsBySeller = new Map();
    const sorted = [...products].sort((a, b) => {
        const promoA = a.is_promoted ? 1 : 0;
        const promoB = b.is_promoted ? 1 : 0;
        if (promoA !== promoB) return promoB - promoA;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

    return sorted.filter((p) => {
        if (!p.seller || !p.seller_id) return true;
        const sub = computeSubscriptionStatus(p.seller);
        const maxAllowed = sub?.maxProducts || 1;
        const used = countsBySeller.get(p.seller_id) || 0;
        if (used >= maxAllowed) {
            return false;
        }
        countsBySeller.set(p.seller_id, used + 1);
        return true;
    });
}

/**
 * Répartit équitablement les produits entre les différentes boutiques (Approche B - Round-Robin).
 * Évite qu'une boutique prolifique monopolisant les publications récentes n'éclipse les autres vendeurs.
 * Mélange aléatoirement l'ordre des boutiques à chaque appel pour assurer une rotation équitable,
 * tout en conservant l'ordre chronologique des produits au sein de chaque boutique.
 *
 * @param {Array<Object>} products - Liste brute des produits actifs
 * @param {Object} [options]
 * @param {boolean} [options.shuffle=true] - Mélanger aléatoirement l'ordre des boutiques pour le tour de rôle
 * @returns {Array<Object>}
 */
/**
 * Répartit équitablement les produits entre les boutiques via un algorithme Round-Robin.
 * @param {Array<Object>} prodsList
 * @param {boolean} shuffle
 * @returns {Array<Object>}
 */
function roundRobinDistribute(prodsList, shuffle) {
    if (!Array.isArray(prodsList) || prodsList.length <= 1) return prodsList || [];
    const sellerQueues = new Map();
    for (const prod of prodsList) {
        const sellerKey = prod.seller_id || prod.seller?.id || 'default';
        if (!sellerQueues.has(sellerKey)) {
            sellerQueues.set(sellerKey, []);
        }
        sellerQueues.get(sellerKey).push(prod);
    }
    const sellerKeys = Array.from(sellerQueues.keys());
    if (sellerKeys.length <= 1) return prodsList;

    if (shuffle) {
        for (let i = sellerKeys.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = sellerKeys[i];
            sellerKeys[i] = sellerKeys[j];
            sellerKeys[j] = temp;
        }
    }

    const result = [];
    let hasMore = true;
    while (hasMore) {
        hasMore = false;
        for (const sellerKey of sellerKeys) {
            const queue = sellerQueues.get(sellerKey);
            if (queue && queue.length > 0) {
                result.push(queue.shift());
                if (queue.length > 0) {
                    hasMore = true;
                }
            }
        }
    }
    return result;
}

/**
 * Répartit équitablement les produits entre les différentes boutiques (Approche B - Round-Robin).
 * Les produits sponsorisés en promotion active (7 jours) bénéficient d'une position prioritaire en tête de liste.
 *
 * @param {Array<Object>} products - Liste brute des produits actifs
 * @param {Object} [options]
 * @param {boolean} [options.shuffle=true] - Mélanger aléatoirement l'ordre des boutiques pour le tour de rôle
 * @returns {Array<Object>}
 */
export function interleaveProductsBySeller(products, { shuffle = true } = {}) {
    if (!Array.isArray(products) || products.length <= 1) {
        return products || [];
    }

    // Priorisation des produits promus (7 jours avec badge Promo)
    // et relégation systématique des articles indisponibles (rupture/fermé/suspendu) en fin de liste
    const now = Date.now();
    const isPromoted = (p) => Boolean(p.is_promoted && (!p.promoted_until || new Date(p.promoted_until).getTime() > now));

    const distributeGroup = (group) => {
        if (group.length <= 1) return group;
        const promoted = group.filter(isPromoted);
        const standard = group.filter((p) => !isPromoted(p));
        if (promoted.length > 0 && standard.length > 0) {
            return [...roundRobinDistribute(promoted, shuffle), ...roundRobinDistribute(standard, shuffle)];
        }
        return roundRobinDistribute(group, shuffle);
    };

    const available = products.filter((p) => !isProductUnavailable(p));
    const unavailable = products.filter((p) => isProductUnavailable(p));

    if (unavailable.length === 0) {
        return distributeGroup(products);
    }

    return [...distributeGroup(available), ...distributeGroup(unavailable)];
}

/**
 * Récupère les produits actifs depuis Supabase avec pagination et jointure vendeur.
 * Utilise un AbortController avec timeout strict de 10 secondes (optimisé réseau mobile)
 * et repli automatique sur le cache LocalStorage / mémoire.
 *
 * @param {Object} [options]
 * @param {string} [options.category='all'] - Catégorie à filtrer
 * @param {number|null} [options.limit=null] - Nombre maximal de produits (null = aucune limite arbitraire)
 * @param {number} [options.offset=0] - Offset pour pagination
 * @returns {Promise<Array>}
 */
export async function fetchActiveProducts({ category = 'all', limit = null, offset = 0, retry = 1 } = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
        controller.abort();
    }, 18000); // 18 secondes pour absorber la latence mobile 3G/4G et le réveil Supabase

    try {
        let query = supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false })
            .abortSignal(controller.signal);

        // N'applique la pagination range QUE si une limite numérique strictement positive est demandée
        if (typeof limit === 'number' && limit > 0) {
            query = query.range(offset, offset + limit - 1);
        }

        if (category && category !== 'all') {
            const catObj = CATEGORIES.find((c) => c.id === category || c.label === category);
            if (catObj) {
                query = query.or(`category.eq."${catObj.id}",category.eq."${catObj.label}"`);
            } else {
                query = query.eq('category', category);
            }
        }

        const [{ data, error }, sellersRes] = await Promise.all([
            query,
            fetchPublicSellersList({ signal: controller.signal }).catch(() => ({ data: [], error: null })),
        ]);
        clearTimeout(timeoutId);

        if (error) throw error;

        const sellerMap = new Map((sellersRes?.data || []).map((s) => [s.id, s]));
        const rawProducts = (data || []).map((p) => ({
            ...p,
            seller: p.seller ? stripSensitiveSellerFields(p.seller) : (sellerMap.get(p.seller_id) || null),
        }));
        const suspendedIds = getSuspendedSellersCache();
        const products = rawProducts.filter((p) => {
            if (!p.seller) return true;
            if (p.seller.role === 'vendeur_desactive' || p.seller.role === 'suspendu' || p.seller.is_suspended === true) {
                return false;
            }
            if (suspendedIds.includes(p.seller.id) || suspendedIds.includes(p.seller_id)) {
                return false;
            }
            // Exclusion si la période d'essai ou l'abonnement du vendeur est expiré
            const sub = computeSubscriptionStatus(p.seller);
            if (sub.isExpired) {
                return false;
            }
            return true;
        });

        // Masquage des produits en excès au-delà du plafond du pack vendeur
        const cappedProducts = capExcessSellerProducts(products);

        // Répartition équitable par boutique (Approche B : Round-Robin avec permutation aléatoire)
        const distributedProducts = interleaveProductsBySeller(cappedProducts);

        if (category === 'all' && offset === 0 && distributedProducts.length > 0) {
            saveLocalCachedProducts(distributedProducts);
        }

        return distributedProducts;
    } catch (err) {
        clearTimeout(timeoutId);
        const isAbort = err.name === 'AbortError' || err.message?.includes('aborted');
        console.warn(
            `[CatalogService] ${isAbort ? 'Timeout (18s) réseau mobile atteint' : 'Erreur requête Supabase'}:`,
            err.message || err
        );

        // Tentative de rattrapage automatique si échec réseau temporaire
        if (retry > 0) {
            console.info('[CatalogService] Nouvelle tentative de chargement des offres...');
            await new Promise((r) => setTimeout(r, 800));
            return fetchActiveProducts({ category, limit, offset, retry: retry - 1 });
        }

        // Fallback immédiat sur les données en cache (LocalStorage / Mémoire)
        const cached = getLocalCachedProducts();
        if (cached && cached.length > 0) {
            console.info('[CatalogService] Affichage des données de secours depuis le cache local.');
            if (category === 'all') return interleaveProductsBySeller(cached);
            const catObj = CATEGORIES.find((c) => c.id === category || c.label === category);
            const filteredCached = cached.filter(
                (p) => p.category === category || (catObj && (p.category === catObj.id || p.category === catObj.label))
            );
            return interleaveProductsBySeller(filteredCached);
        }

        // Si aucune donnée n'est disponible, renvoie un tableau vide
        return [];
    }
}

/**
 * Recherche floue et filtrage des produits avec tolérance aux fautes (Levenshtein).
 * @param {string} query - Terme recherché par l'étudiant
 * @param {string} [category='all'] - Catégorie active
 * @returns {Promise<Array>}
 */
export async function searchProducts(query = '', category = 'all') {
    let cache = getLocalCachedProducts();
    if (!cache || cache.length === 0) {
        cache = await fetchActiveProducts({ category: 'all' });
    }

    const cleanQuery = query.toLowerCase().trim();
    const catObj = CATEGORIES.find((c) => c.id === category || c.label === category);

    return (cache || []).filter((product) => {
        // 1. Filtre catégorie
        const matchesCategory =
            category === 'all' ||
            product.category === category ||
            (catObj && (product.category === catObj.id || product.category === catObj.label));
        if (!matchesCategory) return false;

        // Si aucune recherche texte, on retient tous les produits de la catégorie
        if (!cleanQuery) return true;

        const title = (product.title || '').toLowerCase();
        const sellerName = product.seller
            ? `${product.seller.prenom || ''} ${product.seller.nom || ''}`.toLowerCase()
            : '';
        const categoryLabel = (product.category || '').toLowerCase();

        // Correspondance directe
        if (title.includes(cleanQuery) || sellerName.includes(cleanQuery) || categoryLabel.includes(cleanQuery)) {
            return true;
        }

        // Correspondance floue mot par mot (tolérance Levenshtein <= 2)
        const titleWords = title.split(/\s+/);
        const queryWords = cleanQuery.split(/\s+/);

        const hasFuzzyWordMatch = queryWords.every((qWord) => {
            if (qWord.length < 3) {
                return title.includes(qWord);
            }
            return titleWords.some((tWord) => levenshteinDistance(tWord, qWord) <= 2);
        });

        return hasFuzzyWordMatch;
    });
}

/**
 * Récupère les meilleurs vendeurs ("Top Shops") certifiés avec leur note moyenne,
 * leur nom commercial et leur volume de commandes livrées.
 * Utilise un AbortController avec timeout de 15s et repli sur le cache local.
 * @param {Array} [preloadedProducts=[]] - Produits déjà chargés en mémoire pour éviter une requête redondante
 * @returns {Promise<Array>}
 */
export async function fetchTopShops(preloadedProducts = []) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
        controller.abort();
    }, 15000);

    try {
        const queries = [
            fetchPublicSellersList({ signal: controller.signal }),
            supabase
                .from('reviews')
                .select('seller_id, rating')
                .abortSignal(controller.signal),
            supabase
                .rpc('get_seller_stats')
                .abortSignal(controller.signal),
        ];

        // Évite une requête redondante vers 'products' si le catalogue est déjà en mémoire
        const hasPreloaded = Array.isArray(preloadedProducts) && preloadedProducts.length > 0;
        if (!hasPreloaded) {
            queries.push(
                supabase
                    .from('products')
                    .select('seller_id')
                    .abortSignal(controller.signal)
            );
        }

        const results = await Promise.allSettled(queries);
        clearTimeout(timeoutId);

        const sellersRes = results[0];
        const reviewsRes = results[1];
        const statsRpcRes = results[2];
        const prodsRes = !hasPreloaded ? results[3] : null;

        const sellers = sellersRes && sellersRes.status === 'fulfilled' && !sellersRes.value?.error 
            ? (sellersRes.value?.data || []) 
            : [];
        if (!sellers || sellers.length === 0) return getLocalCachedTopShops();

        const reviewsList = reviewsRes && reviewsRes.status === 'fulfilled' && !reviewsRes.value?.error 
            ? (reviewsRes.value?.data || []) 
            : [];
        const statsRpcList = statsRpcRes && statsRpcRes.status === 'fulfilled' && !statsRpcRes.value?.error 
            ? (statsRpcRes.value?.data || []) 
            : [];

        // Dictionnaire des statistiques de commandes livrées (via RPC ou repli)
        const statsMap = new Map();
        if (Array.isArray(statsRpcList)) {
            statsRpcList.forEach((st) => {
                if (st && st.seller_id) {
                    statsMap.set(st.seller_id, {
                        deliveredOrders: Number(st.delivered_orders_count) || 0,
                        distinctBuyers: Number(st.distinct_buyers_count) || 0,
                    });
                }
            });
        }

        // Dictionnaire du nombre de produits actifs par vendeur
        const productCounts = new Map();
        if (hasPreloaded) {
            preloadedProducts.forEach((p) => {
                const sId = p.seller_id || p.seller?.id;
                if (sId) {
                    productCounts.set(sId, (productCounts.get(sId) || 0) + 1);
                }
            });
        } else {
            const prodsList = prodsRes && prodsRes.status === 'fulfilled' && !prodsRes.value?.error 
                ? (prodsRes.value?.data || []) 
                : [];
            prodsList.forEach((p) => {
                if (p && p.seller_id) {
                    productCounts.set(p.seller_id, (productCounts.get(p.seller_id) || 0) + 1);
                }
            });
        }

        // Filtrer d'éventuels marchands suspendus
        const suspendedIds = getSuspendedSellersCache();

        // Calcul et enrichissement des marchands
        let computedSellers = sellers
            .filter((seller) => !suspendedIds.includes(seller.id))
            .map((seller) => {
                const sellerReviews = reviewsList.filter((r) => r.seller_id === seller.id);
                const reviewCount = sellerReviews.length;
                const avgRating =
                    reviewCount > 0
                        ? sellerReviews.reduce((acc, curr) => acc + (curr.rating || 0), 0) / reviewCount
                        : 0;

                const rpcStats = statsMap.get(seller.id);
                const deliveredOrders = rpcStats ? rpcStats.deliveredOrders : 0;
                const distinctBuyers = rpcStats ? rpcStats.distinctBuyers : 0;
                const activeProducts = productCounts.get(seller.id) || 0;
                const shopName = seller.shop_name || (seller.prenom ? `Boutique ${seller.prenom}` : 'Boutique UIDT');

                return {
                    ...seller,
                    shop_name: shopName,
                    reviewCount,
                    avgRating: Number(avgRating.toFixed(1)),
                    deliveredOrders,
                    distinctBuyers,
                    activeProducts,
                };
            });

        // FR-18 : Règle Top Vendeurs sous QUOTAS_ENABLED
        // N'afficher que les vendeurs actifs en Pack Business (clé 'pro', 2 000 FCFA)
        // ayant des ventes validées hors même_chambre avec au moins 10 acheteurs distincts.
        if (FEATURE_FLAGS.QUOTAS_ENABLED) {
            const now = Date.now();
            computedSellers = computedSellers.filter((seller) => {
                const isBusinessPlan = seller.subscription_plan === 'pro' || 
                                       seller.pack_actuel === 'pro' || 
                                       resolvePlanKey(seller.subscription_plan) === 'pro';
                const isPlanActive = seller.subscription_status === 'active' || 
                                     (seller.subscription_expires_at && new Date(seller.subscription_expires_at).getTime() > now);
                const hasTenDistinctBuyers = (seller.distinctBuyers || 0) >= 10;
                return isBusinessPlan && isPlanActive && hasTenDistinctBuyers;
            });
        }

        // Tri multi-critères :
        // 1. Boutiques ouvertes en priorité
        // 2. Boutiques ayant au moins 1 article en vente en priorité
        // 3. Note moyenne décroissante
        // 4. Volume d'avis clients
        // 5. Volume de commandes livrées avec succès (Piste 2)
        // 6. Nombre total de produits disponibles
        computedSellers.sort((a, b) => {
            const aOpen = a.is_open !== false ? 1 : 0;
            const bOpen = b.is_open !== false ? 1 : 0;
            if (bOpen !== aOpen) return bOpen - aOpen;

            const aHasProds = a.activeProducts > 0 ? 1 : 0;
            const bHasProds = b.activeProducts > 0 ? 1 : 0;
            if (bHasProds !== aHasProds) return bHasProds - aHasProds;

            if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
            if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
            if (b.deliveredOrders !== a.deliveredOrders) return b.deliveredOrders - a.deliveredOrders;
            return b.activeProducts - a.activeProducts;
        });

        const topShops = computedSellers.slice(0, 6);
        saveLocalCachedTopShops(topShops);

        return topShops;
    } catch (error) {
        clearTimeout(timeoutId);
        console.warn('[CatalogService] Erreur TopShops, repli sur cache local:', error.message || error);
        return getLocalCachedTopShops();
    }
}

/**
 * Récupère le profil public d'un marchand (vendeur).
 * @param {string} sellerId - UUID du vendeur
 * @returns {Promise<Object|null>}
 */
export async function fetchSellerProfile(sellerId) {
    if (!sellerId) return null;

    try {
        const { data: sellersList, error } = await fetchPublicSellersList({ sellerId });
        const publicProfile = (!error && Array.isArray(sellersList) && sellersList[0]) ? sellersList[0] : null;

        if (!publicProfile) {
            const cached = getLocalCachedProducts();
            const found = cached.find((p) => p.seller_id === sellerId || p.seller?.id === sellerId);
            return found?.seller ? stripSensitiveSellerFields(found.seller) : null;
        }

        // Enrichissement du téléphone uniquement pour un étudiant authentifié
        const contact = await fetchAuthenticatedSellerContact(sellerId);
        if (contact?.telephone) {
            return { ...publicProfile, telephone: contact.telephone };
        }
        return publicProfile;
    } catch (err) {
        console.error('[CatalogService] Exception fetchSellerProfile:', err);
        const cached = getLocalCachedProducts();
        const found = cached.find((p) => p.seller_id === sellerId || p.seller?.id === sellerId);
        return found?.seller ? stripSensitiveSellerFields(found.seller) : null;
    }
}

/**
 * Récupère l'ensemble des articles actifs d'un vendeur donné.
 * @param {string} sellerId - UUID du vendeur
 * @returns {Promise<Array>}
 */
export async function fetchSellerProducts(sellerId) {
    if (!sellerId) return [];

    try {
        const [{ data, error }, sellerProfile] = await Promise.all([
            supabase
                .from('products')
                .select('*')
                .eq('seller_id', sellerId)
                .order('created_at', { ascending: false }),
            fetchSellerProfile(sellerId),
        ]);

        if (error) {
            console.warn('[CatalogService] Erreur fetchSellerProducts:', error);
            const cached = getLocalCachedProducts();
            return cached.filter((p) => p.seller_id === sellerId || p.seller?.id === sellerId);
        }

        const enriched = (data || []).map((p) => ({
            ...p,
            seller: p.seller ? stripSensitiveSellerFields(p.seller) : sellerProfile,
        }));
        return capExcessSellerProducts(enriched);
    } catch (err) {
        console.error('[CatalogService] Exception fetchSellerProducts:', err);
        const cached = getLocalCachedProducts();
        return cached.filter((p) => p.seller_id === sellerId || p.seller?.id === sellerId);
    }
}

/**
 * Récupère un produit unique par son identifiant.
 * Vérifie d'abord dans le cache local puis interroge Supabase.
 * @param {string} productId - UUID ou identifiant du produit
 * @returns {Promise<Object|null>}
 */
export async function fetchProductById(productId) {
    if (!productId) return null;

    // 1. Recherche dans le cache local
    const cachedProducts = getLocalCachedProducts();
    const foundCached = cachedProducts.find((p) => String(p.id) === String(productId));
    if (foundCached) return foundCached;

    // 2. Requête Supabase si non présent en cache
    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();

        if (error || !data) {
            console.warn('[CatalogService] Erreur fetchProductById:', error);
            return null;
        }

        const sellerProfile = data.seller_id ? await fetchSellerProfile(data.seller_id) : null;
        return {
            ...data,
            seller: sellerProfile,
        };
    } catch (err) {
        console.error('[CatalogService] Exception fetchProductById:', err);
        return null;
    }
}

export default {
    CATEGORIES,
    clearProductsCache,
    fetchActiveProducts,
    interleaveProductsBySeller,
    fetchProductById,
    searchProducts,
    fetchTopShops,
    fetchSellerProfile,
    fetchSellerProducts,
    fetchAuthenticatedSellerContact,
};
