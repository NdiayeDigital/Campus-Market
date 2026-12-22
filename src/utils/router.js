/**
 * Utilitaire de routage pour Campus Market.
 * Gère la résolution des fragments (#hash) et query params de façon déterministe et tolérante.
 */

/**
 * Résout la vue et les paramètres cibles à partir d'un hash et/ou d'une chaîne de recherche.
 * @param {string} [rawHash=''] - Fragment d'URL (ex: '#shop/UUID', '#seller/UUID', '#seller')
 * @param {string|URLSearchParams} [search=''] - Chaîne de requête éventuelle (ex: '?shop=UUID')
 * @returns {{ view: 'catalog' | 'shop' | 'seller' | 'admin' | 'orders' | 'product' | 'profile', params: Object }}
 */
export function resolveRoute(rawHash = '', search = '') {
    const raw = (rawHash || '').trim();
    const hash = raw.toLowerCase();

    // 1. Sous-onglets réservés de l'Espace Vendeur (#seller/orders, #seller/products, #seller/add, #seller/add-product, #seller/profile, #seller/dashboard)
    const sellerSubTabMatch = raw.match(/^#seller\/(orders|products|add-product|add|dashboard|profile)(?:[/?#]|$)/i);
    if (sellerSubTabMatch) {
        const sub = sellerSubTabMatch[1].toLowerCase();
        const subTab = sub === 'add' ? 'add-product' : sub;
        return { view: 'seller', params: { subTab } };
    }

    // 2. Vitrine marchande publique : #shop/UUID ou tolérance rétroactive #seller/UUID ou #vendeur/UUID
    const shopMatch = raw.match(/^#(?:shop|seller|vendeur)\/([^?#]+)/i);
    if (shopMatch && shopMatch[1]) {
        const sellerId = shopMatch[1].replace(/\/+$/, '').trim();
        if (sellerId) {
            return { view: 'shop', params: { sellerId } };
        }
    }

    // 3. Fiche produit en deep-link (#product/UUID)
    if (hash.startsWith('#product/')) {
        const rawId = raw.slice(9);
        const productId = rawId.split('?')[0].replace(/\/+$/, '').trim();
        if (productId) {
            return { view: 'product', params: { productId } };
        }
    }

    // 3.b. Fiche Partenaire en deep-link (#partner/UUID)
    if (hash.startsWith('#partner/')) {
        const rawId = raw.slice(9);
        const partnerId = rawId.split('?')[0].replace(/\/+$/, '').trim();
        if (partnerId) {
            return { view: 'catalog', params: { partnerId } };
        }
    }

    // 4. Espace SuperAdmin (#admin)
    if (hash === '#admin' || hash.startsWith('#admin?')) {
        return { view: 'admin', params: {} };
    }

    // 5. Espace Vendeur Privé (Backoffice - onglet dashboard par défaut)
    if (hash === '#seller' || hash.startsWith('#seller?')) {
        return { view: 'seller', params: { subTab: 'dashboard' } };
    }

    // 6. Profil public/unifié (#profile); le profil vendeur privé reste sous #seller/profile
    if (hash === '#profile' || hash.startsWith('#profile?') || hash.startsWith('#profile/')) {
        return { view: 'profile', params: {} };
    }

    // 5. Suivi des commandes (#orders)
    if (hash === '#orders' || hash.startsWith('#orders?')) {
        return { view: 'orders', params: {} };
    }

    // 5.b. Classement Officiel des Vendeurs (#leaderboard ou #classement -> redirige vers l'Espace Vendeur)
    if (hash === '#leaderboard' || hash.startsWith('#leaderboard?') || hash === '#classement' || hash.startsWith('#classement?')) {
        return { view: 'seller', params: { subTab: 'leaderboard' } };
    }

    // 5.c. Publication d'annonce étudiante (#passer-annonce ou #nouvelle-annonce ou #annonce)
    if (
        hash === '#passer-annonce' || hash.startsWith('#passer-annonce?') ||
        hash === '#nouvelle-annonce' || hash.startsWith('#nouvelle-annonce?') ||
        hash === '#annonce' || hash.startsWith('#annonce?')
    ) {
        return { view: 'student-ad', params: {} };
    }

    // 5.d. Pages Vie de Campus actuelles et à venir (#logements, #logements/publier, #evenements, #partenaires)
    const housingPublishPathMatch = raw.match(/^#(?:logements|housing|amicales)\/publier(?:[/?#]|$)/i);
    if (housingPublishPathMatch) {
        return { view: 'housing', params: { openSubmit: true } };
    }
    if (
        hash === '#logements' || hash.startsWith('#logements?') ||
        hash === '#housing' || hash.startsWith('#housing?') ||
        hash === '#amicales' || hash.startsWith('#amicales?')
    ) {
        let openSubmit = false;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                openSubmit = params.get('publish') === '1' || params.get('action') === 'publish';
            }
        } catch {}
        return { view: 'housing', params: openSubmit ? { openSubmit: true } : {} };
    }
    const eventPathMatch = raw.match(/^#(?:evenements|events)\/([^?#]+)/i);
    if (eventPathMatch && eventPathMatch[1]) {
        const eventId = eventPathMatch[1].replace(/\/+$/, '').trim();
        if (eventId) {
            return { view: 'events', params: { eventId } };
        }
    }
    if (
        hash === '#evenements' || hash.startsWith('#evenements?') ||
        hash === '#events' || hash.startsWith('#events?')
    ) {
        let eventId = null;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                eventId = params.get('id') || null;
            }
        } catch {}
        return { view: 'events', params: { eventId } };
    }
    const donationPathMatch = raw.match(/^#(?:dons|don|donations|solidarite)\/([^?#]+)/i);
    if (donationPathMatch && donationPathMatch[1]) {
        const donationId = donationPathMatch[1].replace(/\/+$/, '').trim();
        if (donationId) {
            return { view: 'donations', params: { donationId } };
        }
    }
    if (
        hash === '#dons' || hash.startsWith('#dons?') ||
        hash === '#don' || hash.startsWith('#don?') ||
        hash === '#donations' || hash.startsWith('#donations?') ||
        hash === '#solidarite' || hash.startsWith('#solidarite?')
    ) {
        let donationId = null;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                donationId = params.get('id') || null;
            }
        } catch {}
        return { view: 'donations', params: { donationId } };
    }
    if (
        hash === '#amicale-dashboard' || hash.startsWith('#amicale-dashboard?') ||
        hash === '#espace-amicale' || hash.startsWith('#espace-amicale?')
    ) {
        return { view: 'amicale-dashboard', params: {} };
    }
    if (
        hash === '#partenaires' || hash.startsWith('#partenaires?') ||
        hash === '#partners' || hash.startsWith('#partners?')
    ) {
        return { view: 'partners', params: {} };
    }

    // 6. Pages institutionnelles & légales (#about, #terms, #privacy)
    if (hash === '#about' || hash.startsWith('#about?') || hash === '#a-propos' || hash.startsWith('#a-propos?')) {
        return { view: 'about', params: {} };
    }
    if (
        hash === '#terms' || hash.startsWith('#terms?') ||
        hash === '#cgu' || hash.startsWith('#cgu?') ||
        hash === '#conditions' || hash.startsWith('#conditions?') ||
        hash === '#regles' || hash.startsWith('#regles?')
    ) {
        return { view: 'terms', params: {} };
    }
    if (
        hash === '#privacy' || hash.startsWith('#privacy?') ||
        hash === '#confidentialite' || hash.startsWith('#confidentialite?') ||
        hash === '#donnees-personnelles' || hash.startsWith('#donnees-personnelles?')
    ) {
        return { view: 'privacy', params: {} };
    }

    // 7. Support des paramètres d'URL (?shop=UUID ou ?seller=UUID)
    try {
        const searchStr = typeof search === 'string' 
            ? search 
            : (typeof window !== 'undefined' ? window.location.search : '');
        if (searchStr) {
            const urlParams = new URLSearchParams(searchStr);
            const querySellerId = urlParams.get('shop') || urlParams.get('seller') || urlParams.get('vendeur');
            if (querySellerId && querySellerId.trim()) {
                return { view: 'shop', params: { sellerId: querySellerId.trim() } };
            }
            const queryEventId = urlParams.get('event') || urlParams.get('evenement');
            if (queryEventId && queryEventId.trim()) {
                return { view: 'events', params: { eventId: queryEventId.trim() } };
            }
            const queryDonationId = urlParams.get('don') || urlParams.get('donation');
            if (queryDonationId && queryDonationId.trim()) {
                return { view: 'donations', params: { donationId: queryDonationId.trim() } };
            }
        }
    } catch {}

    // 6.b. Route directe /evenement/:id (fallback local hors Vercel rewrites)
    if (!raw && typeof window !== 'undefined' && window.location?.pathname) {
        const pathMatch = window.location.pathname.match(/^\/evenement\/([^/?#]+)/i);
        if (pathMatch && pathMatch[1]) {
            return { view: 'events', params: { eventId: decodeURIComponent(pathMatch[1]).trim() } };
        }
    }

    // 7. Catalogue par défaut
    return { view: 'catalog', params: {} };
}

export default {
    resolveRoute,
};
