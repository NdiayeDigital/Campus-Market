/**
 * Store de gestion des articles favoris (Coup de cœur) Campus Market.
 * Persiste instantanément dans LocalStorage (`campus_market_favorites`)
 * et fonctionne sans compte obligatoire (modèle invité mobile-first).
 */

const FAVORITES_STORAGE_KEY = 'campus_market_favorites';

class FavoritesStore {
    constructor() {
        this.ids = this._load();
        this.listeners = new Set();
    }

    _load() {
        if (typeof localStorage === 'undefined') return new Set();
        try {
            const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : []);
        } catch (err) {
            console.warn('[FavoritesStore] Erreur lecture favoris:', err);
            return new Set();
        }
    }

    _persistAndNotify() {
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...this.ids]));
            } catch (err) {
                console.warn('[FavoritesStore] Erreur sauvegarde favoris:', err);
            }
        }
        const list = this.getFavoriteIds();
        const count = list.length;
        this.listeners.forEach((listener) => {
            try {
                listener({ ids: list, count });
            } catch (err) {
                console.error('[FavoritesStore] Erreur abonné favoris:', err);
            }
        });
    }

    subscribe(listener) {
        if (typeof listener === 'function') {
            this.listeners.add(listener);
            listener({ ids: this.getFavoriteIds(), count: this.getCount() });
        }
        return () => this.listeners.delete(listener);
    }

    getFavoriteIds() {
        return [...this.ids];
    }

    getCount() {
        return this.ids.size;
    }

    isFavorite(productId) {
        if (productId === null || productId === undefined) return false;
        return this.ids.has(String(productId));
    }

    /**
     * Bascule l'état favori d'un article.
     * @param {string|number} productId
     * @returns {boolean} Nouvel état (true = ajouté aux favoris, false = retiré)
     */
    toggleFavorite(productId) {
        if (productId === null || productId === undefined) return false;
        const key = String(productId);
        let added = false;
        if (this.ids.has(key)) {
            this.ids.delete(key);
            added = false;
        } else {
            this.ids.add(key);
            added = true;
        }
        this._persistAndNotify();
        return added;
    }

    clearFavorites() {
        this.ids.clear();
        this._persistAndNotify();
    }
}

export const favoritesStore = new FavoritesStore();
export const isFavorite = (productId) => favoritesStore.isFavorite(productId);
export const toggleFavorite = (productId) => favoritesStore.toggleFavorite(productId);
export const getFavoriteIds = () => favoritesStore.getFavoriteIds();
export const getFavoritesCount = () => favoritesStore.getCount();
export const subscribeFavorites = (listener) => favoritesStore.subscribe(listener);

export default favoritesStore;
