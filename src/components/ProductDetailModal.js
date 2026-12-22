/**
 * Composant ProductDetailModal
 * Fiche détaillée d'un produit : image grand format, description,
 * coordonnées de la boutique et ajout immédiat au panier.
 */

import { escapeHTML, formatSenegalPhone } from '../utils/security.js';
import { shareProduct } from '../utils/share.js';
import { showToast } from '../utils/notifications.js';
import { setProductSEO, resetDefaultSEO } from '../utils/seo.js';
import { resolveMediaUrl } from '../utils/image-compressor.js';
import { FEATURE_FLAGS } from '../config/subscription.js';
import { fetchAuthenticatedSellerContact, getCategoryLabel, isProductUnavailable } from '../services/catalog-service.js';
import { favoritesStore } from '../services/favorites-store.js';

/**
 * Calcule les recommandations cross-sell pour une fiche produit :
 * - sameSeller : autres articles du même vendeur (disponibles en priorité)
 * - similar : articles de la même catégorie d'autres boutiques (disponibles en priorité)
 * @param {Object} product
 * @param {Array<Object>} catalogProducts
 * @param {number} [limit=4]
 * @returns {{ sameSeller: Array<Object>, similar: Array<Object> }}
 */
export function getCrossSellProducts(product, catalogProducts = [], limit = 4) {
    if (!product || !Array.isArray(catalogProducts) || catalogProducts.length === 0) {
        return { sameSeller: [], similar: [] };
    }
    const targetId = String(product.id);
    const targetSellerId = product.seller_id || product.seller?.id || null;
    const targetCatLabel = getCategoryLabel(product.category).toLowerCase();

    const candidates = catalogProducts.filter((item) => item && String(item.id) !== targetId);
    const sortAvailableFirst = (list) => [
        ...list.filter((p) => !isProductUnavailable(p)),
        ...list.filter((p) => isProductUnavailable(p)),
    ];

    const sameSeller = targetSellerId
        ? sortAvailableFirst(
            candidates.filter((item) => (item.seller_id || item.seller?.id) === targetSellerId)
        ).slice(0, limit)
        : [];
    const sameSellerIds = new Set(sameSeller.map((item) => String(item.id)));

    const similar = sortAvailableFirst(
        candidates.filter((item) => {
            if (sameSellerIds.has(String(item.id))) return false;
            return getCategoryLabel(item.category).toLowerCase() === targetCatLabel;
        })
    ).slice(0, limit);

    return { sameSeller, similar };
}

/**
 * Crée le modal de détails d'un produit.
 * @param {Object} props
 * @param {Function} props.onAddToCart - Callback lors de l'ajout au panier ({ product, quantity })
 * @param {Function} [props.onOpenSeller] - Callback ouverture de la boutique
 * @param {Function} [props.onClose] - Callback fermeture du modal
 * @returns {Object} Contrôleur du modal ({ element, open, close })
 */
export function createProductDetailModal({ onAddToCart, onOpenSeller, onClose, getCatalogProducts } = {}) {
    const modalEl = document.createElement('div');
    modalEl.id = 'product-detail-modal-overlay';
    modalEl.className = 'fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 opacity-0 pointer-events-none transition-opacity duration-300';

    let currentProduct = null;
    let selectedQuantity = 1;
    let activeImageIndex = 0;
    let isLightboxOpen = false;

    function render() {
        if (!currentProduct) {
            modalEl.innerHTML = '';
            return;
        }

        const p = currentProduct;
        const isSuspended = p.seller 
            ? (p.seller.is_suspended === true || p.seller.role === 'vendeur_desactive' || p.seller.role === 'suspendu') 
            : false;
        const isOpen = p.seller ? (p.seller.is_open !== false && !isSuspended) : true;
        const isOutOfStock = p.stock === 0;
        const isMaskedQuota = FEATURE_FLAGS.QUOTAS_ENABLED && (p.quota_status === 'masqué_quota' || p.is_active === false);
        const isUnavailable = !isOpen || isOutOfStock || isSuspended || isMaskedQuota;

        const sellerName = p.seller
            ? `${p.seller.prenom || ''} ${p.seller.nom || ''}`.trim()
            : (p.seller_name || 'Vendeur UIDT');
        const shopName = p.seller?.shop_name || p.seller_shop_name || '';

        const sellerPhone = p.seller?.telephone || p.seller_phone || '';
        const cleanPhone = formatSenegalPhone(sellerPhone);

        // Calcul réduction éventuelle (Sale tag avec pourcentage)
        const isPromoted = Boolean(p.is_promoted && (!p.promoted_until || new Date(p.promoted_until) > new Date()));
        const promoBadge = isPromoted 
            ? `<span class="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-heading font-black text-xs px-2.5 py-1 rounded-full shadow-md flex items-center gap-1"><i class="fa-solid fa-fire text-slate-950 text-[10px]"></i> Promo</span>`
            : '';
        const hasDiscount = Boolean(p.old_price && Number(p.old_price) > Number(p.price));
        const pct = hasDiscount ? Math.round(((Number(p.old_price) - Number(p.price)) / Number(p.old_price)) * 100) : 0;
        const discountBadge = hasDiscount && pct > 0
            ? `<span class="bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 text-white font-heading font-black text-xs px-2.5 py-1 rounded-full shadow-md flex items-center gap-1 animate-pulse"><i class="fa-solid fa-tag text-[10px]"></i> -${pct}%</span>`
            : '';

        // Galerie multi-photos (jusqu'à 3 images)
        const rawImages = Array.isArray(p.images) && p.images.length > 0 
            ? p.images.filter(Boolean) 
            : (p.image_url ? [p.image_url] : []);
        const productImages = rawImages.map((img) => {
            const resolved = resolveMediaUrl(img);
            return resolved?.includes('photo-1611591475823-3882f0592965')
                ? 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&auto=format&fit=crop&q=80'
                : resolved;
        });
        const hasMultipleImages = productImages.length > 1;
        const safeActiveImage = productImages[activeImageIndex] || productImages[0] || null;
        const rawActiveImage = rawImages[activeImageIndex] || rawImages[0] || '';
        const isFav = favoritesStore.isFavorite(p.id);
        const catalogList = typeof getCatalogProducts === 'function' ? (getCatalogProducts() || []) : [];
        const { sameSeller, similar } = getCrossSellProducts(p, catalogList, 4);

        const renderMiniCard = (item) => {
            const thumb = resolveMediaUrl(
                (Array.isArray(item.images) && item.images[0]) || item.image_url || ''
            );
            return `
                <button
                    type="button"
                    data-cross-sell-id="${escapeHTML(String(item.id))}"
                    class="cross-sell-card w-[132px] shrink-0 text-left bg-slate-50 hover:bg-white border border-slate-200/80 hover:border-primary/40 rounded-2xl p-2 flex flex-col gap-1.5 transition-all cursor-pointer active:scale-95"
                >
                    <div class="w-full aspect-square rounded-xl bg-slate-200/60 overflow-hidden flex items-center justify-center">
                        ${thumb
                            ? `<img src="${escapeHTML(thumb)}" alt="${escapeHTML(item.title)}" class="w-full h-full object-cover" loading="lazy" onerror="this.onerror=null; this.src='/assets/placeholder.webp';">`
                            : `<i class="fa-solid ${escapeHTML(item.icon || 'fa-box')} text-slate-400 text-lg"></i>`
                        }
                    </div>
                    <span class="text-[11px] font-bold text-slate-800 line-clamp-2 leading-tight">${escapeHTML(item.title)}</span>
                    <span class="text-xs font-extrabold text-primary mt-auto">${Number(item.price).toLocaleString('fr-FR')} F</span>
                </button>
            `;
        };

        modalEl.innerHTML = `
            <div class="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
                <!-- Poignée tactile mobile (Grab handle) -->
                <div class="sm:hidden pt-3 pb-1 flex justify-center cursor-pointer shrink-0 bg-white" id="detail-grab-handle">
                    <div class="w-12 h-1.5 bg-slate-300 rounded-full"></div>
                </div>

                <!-- Boutons flottants Favori, Partager & Fermer (toujours accessibles) -->
                <div class="absolute top-3 right-3 flex items-center gap-2 z-30">
                    <button id="btn-detail-favorite" aria-pressed="${isFav ? 'true' : 'false'}" title="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-label="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" class="w-10 h-10 rounded-full ${isFav ? 'bg-rose-500 text-white' : 'bg-slate-900/65 hover:bg-slate-900/85 text-white'} backdrop-blur-md flex items-center justify-center transition-all shadow-md min-h-[44px] min-w-[44px] cursor-pointer active:scale-95">
                        <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart text-sm"></i>
                    </button>
                    <button id="btn-share-detail" title="Partager ce produit (Lien & WhatsApp)" aria-label="Partager ce produit" class="w-10 h-10 rounded-full bg-slate-900/65 hover:bg-slate-900/85 backdrop-blur-md text-white flex items-center justify-center transition-all shadow-md min-h-[44px] min-w-[44px] cursor-pointer active:scale-95">
                        <i class="fa-solid fa-share-nodes text-sm"></i>
                    </button>
                    <button id="btn-close-detail" aria-label="Fermer" class="w-10 h-10 rounded-full bg-slate-900/65 hover:bg-slate-900/85 backdrop-blur-md text-white flex items-center justify-center transition-all shadow-md min-h-[44px] min-w-[44px] cursor-pointer active:scale-95">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>

                <!-- Corps défilable fluide unifié (Galerie + Détails) -->
                <div id="detail-scroll-body" class="overflow-y-auto overscroll-contain flex-1 min-h-0 flex flex-col" style="-webkit-overflow-scrolling: touch;">
                    <!-- En-tête / Image principale non coupée (object-contain) -->
                    <div class="relative w-full h-72 sm:h-80 max-h-[46vh] bg-slate-100/90 overflow-hidden shrink-0 group flex items-center justify-center">
                        ${safeActiveImage 
                            ? `<img src="${escapeHTML(safeActiveImage)}" ${rawActiveImage && rawActiveImage !== safeActiveImage ? `data-fallback-url="${escapeHTML(rawActiveImage)}"` : ''} alt="${escapeHTML(p.title)}" id="detail-active-image" class="w-full h-full object-contain p-2 cursor-zoom-in transition-transform duration-300 group-hover:scale-[1.02]" onerror="if (this.dataset.fallbackUrl && this.src !== this.dataset.fallbackUrl) { this.src = this.dataset.fallbackUrl; } else if (this.dataset.fallbackTried !== 'true' && this.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')) { this.dataset.fallbackTried = 'true'; this.src = this.src.replace('https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/', 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/'); } else { this.onerror = null; this.src = '/assets/placeholder.webp'; }">`
                            : `<div class="w-full h-full flex items-center justify-center bg-primary/5 text-primary text-5xl">
                                 <i class="fa-solid ${escapeHTML(p.icon || 'fa-box')}"></i>
                               </div>`
                        }

                        <!-- Flèches de navigation (si multi-photos) -->
                        ${hasMultipleImages ? `
                            <button type="button" id="btn-prev-photo" aria-label="Photo précédente" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white flex items-center justify-center transition-all cursor-pointer z-20 backdrop-blur-xs active:scale-95 shadow-md">
                                <i class="fa-solid fa-chevron-left text-xs"></i>
                            </button>
                            <button type="button" id="btn-next-photo" aria-label="Photo suivante" class="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900/80 text-white flex items-center justify-center transition-all cursor-pointer z-20 backdrop-blur-xs active:scale-95 shadow-md">
                                <i class="fa-solid fa-chevron-right text-xs"></i>
                            </button>
                        ` : ''}

                        <!-- Compteur de photos flottant -->
                        ${hasMultipleImages ? `
                            <div class="absolute top-3 left-3 z-10 bg-slate-900/70 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
                                <i class="fa-solid fa-camera text-[10px]"></i>
                                <span>${activeImageIndex + 1} / ${productImages.length}</span>
                            </div>
                        ` : ''}

                        <!-- Badges flottants -->
                        <div class="absolute bottom-3 left-3 flex items-center gap-2 z-10">
                            ${promoBadge}
                            ${discountBadge}
                            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
                                isSuspended
                                    ? 'bg-red-600 text-white'
                                    : !isOpen
                                    ? 'bg-slate-900/85 text-white'
                                    : isOutOfStock
                                    ? 'bg-red-600 text-white'
                                    : 'bg-emerald-600/90 text-white'
                            }">
                                ${isSuspended ? 'Boutique suspendue' : !isOpen ? 'Boutique fermée' : isOutOfStock ? 'Rupture' : 'En stock'}
                            </span>
                        </div>

                        ${safeActiveImage ? `
                            <button type="button" id="btn-zoom-photo" aria-label="Agrandir la photo" title="Agrandir la photo" class="absolute bottom-3 right-3 z-10 bg-white/90 hover:bg-white text-slate-700 text-[11px] font-bold px-2.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm border border-slate-200/80 cursor-pointer active:scale-95 transition-all">
                                <i class="fa-solid fa-magnifying-glass-plus text-[11px] text-primary"></i>
                                <span class="hidden sm:inline">Agrandir</span>
                            </button>
                        ` : ''}
                    </div>

                    <!-- Barre de vignettes miniatures cliquables (si multi-photos) -->
                    ${hasMultipleImages ? `
                        <div class="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 shrink-0 overflow-x-auto">
                            <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 hidden sm:inline">Photos :</span>
                            ${productImages.map((img, idx) => `
                                <button 
                                    type="button" 
                                    class="btn-detail-thumbnail w-12 h-12 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 bg-white ${
                                        idx === activeImageIndex 
                                            ? 'border-primary ring-2 ring-primary/30 scale-105 shadow-xs' 
                                            : 'border-slate-200 opacity-65 hover:opacity-100 hover:border-slate-300'
                                    }"
                                    data-photo-index="${idx}"
                                    title="Voir photo ${idx + 1}"
                                >
                                    <img src="${escapeHTML(img)}" ${rawImages[idx] && rawImages[idx] !== img ? `data-fallback-url="${escapeHTML(rawImages[idx])}"` : ''} alt="Miniature ${idx + 1}" class="w-full h-full object-cover" loading="eager" onerror="if (this.dataset.fallbackUrl && this.src !== this.dataset.fallbackUrl) { this.src = this.dataset.fallbackUrl; } else if (this.dataset.fallbackTried !== 'true' && this.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')) { this.dataset.fallbackTried = 'true'; this.src = this.src.replace('https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/', 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/'); } else { this.onerror = null; this.src = '/assets/placeholder.webp'; }">
                                </button>
                            `).join('')}
                        </div>
                    ` : ''}

                    <!-- Détails du produit -->
                    <div class="p-4 sm:p-6 flex flex-col gap-4">
                    <!-- Catégorie & Titre -->
                    <div>
                        <span class="text-xs font-bold uppercase tracking-wider text-primary">
                            ${escapeHTML(getCategoryLabel(p.category))}
                        </span>
                        <h2 class="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 mt-1 leading-tight">
                            ${escapeHTML(p.title)}
                        </h2>
                    </div>

                    <!-- Prix -->
                    <div class="flex items-baseline gap-3">
                        <span class="font-heading font-extrabold text-2xl text-slate-900">
                            ${Number(p.price).toLocaleString('fr-FR')} <span class="text-sm font-semibold text-slate-500">FCFA</span>
                        </span>
                        ${hasDiscount ? `<span class="text-sm text-slate-400 line-through">${Number(p.old_price).toLocaleString('fr-FR')} FCFA</span>` : ''}
                    </div>

                    <!-- Garanties livraison & paiement campus -->
                    <div class="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                            <i class="fa-solid fa-truck-fast text-[10px]"></i> Livraison gratuite sur le campus
                        </span>
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-primary border border-blue-200/70">
                            <i class="fa-solid fa-shield-halved text-[10px]"></i> Paiement à la remise
                        </span>
                    </div>

                    <!-- Description -->
                    <div class="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        <h4 class="font-heading font-bold text-slate-800 text-xs uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                            <i class="fa-solid fa-align-left text-primary"></i> Description
                        </h4>
                        <p class="whitespace-pre-line">
                            ${p.description && String(p.description).trim()
                                ? escapeHTML(String(p.description).trim())
                                : "Le vendeur n'a pas encore ajouté de description détaillée. Contactez-le via WhatsApp pour confirmer l'état, la taille ou la disponibilité."}
                        </p>
                    </div>

                    <!-- Info Vendeur & Contact direct -->
                    <div class="border border-slate-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 bg-white">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-primary/10 text-primary font-heading font-extrabold flex items-center justify-center text-sm overflow-hidden shrink-0 border border-slate-200">
                                ${p.seller?.avatar_url 
                                    ? `<img src="${escapeHTML(resolveMediaUrl(p.seller.avatar_url))}" ${p.seller.avatar_url !== resolveMediaUrl(p.seller.avatar_url) ? `data-fallback-url="${escapeHTML(p.seller.avatar_url)}"` : ''} alt="${escapeHTML(sellerName)}" class="w-full h-full object-cover" onerror="if (this.dataset.fallbackUrl && this.src !== this.dataset.fallbackUrl) { this.src = this.dataset.fallbackUrl; } else if (this.dataset.fallbackTried !== 'true' && this.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')) { this.dataset.fallbackTried = 'true'; this.src = this.src.replace('https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/', 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/'); } else { this.onerror = null; this.parentElement.textContent='${escapeHTML((sellerName[0] || 'V').toUpperCase())}'; }">`
                                    : escapeHTML((sellerName[0] || 'V').toUpperCase())
                                }
                            </div>
                            <div class="flex flex-col">
                                <span class="text-[11px] text-slate-400 block">Vendu par</span>
                                <span class="font-heading font-bold text-slate-900 text-xs sm:text-sm leading-tight">${escapeHTML(shopName || sellerName)}</span>
                                ${shopName && sellerName && shopName !== sellerName ? `
                                    <span class="text-[11px] text-slate-500 leading-tight">${escapeHTML(sellerName)}</span>
                                ` : ''}
                                ${sellerPhone ? `
                                    <span class="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                                        <i class="fa-solid fa-phone text-[10px]"></i>
                                        <span>${escapeHTML(sellerPhone)}</span>
                                    </span>
                                ` : ''}
                                ${p.seller?.pavillon ? `
                                    <span class="text-[11px] text-slate-600 font-semibold flex items-center gap-1.5 mt-0.5 bg-slate-100/90 border border-slate-200/80 px-2 py-0.5 rounded-lg w-fit">
                                        <i class="fa-solid fa-location-dot text-rose-500 text-[10px]"></i>
                                        <span>${escapeHTML(p.seller.pavillon)}</span>
                                    </span>
                                ` : ''}
                                ${p.seller ? `
                                    <button 
                                        type="button" 
                                        id="btn-detail-view-shop" 
                                        class="text-[11px] font-bold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors cursor-pointer mt-1 w-fit"
                                    >
                                        <i class="fa-solid fa-store text-[10px]"></i>
                                        <span>Visiter la boutique</span>
                                        <i class="fa-solid fa-chevron-right text-[8px]"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        <div class="flex items-center gap-2">
                            <button type="button" id="btn-detail-share-product" title="Partager ce produit (Lien & WhatsApp)" aria-label="Partager ce produit" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-90 text-slate-700 flex items-center justify-center transition-all min-h-[44px] min-w-[44px] cursor-pointer">
                                <i class="fa-solid fa-share-nodes text-xs text-primary"></i>
                            </button>
                            ${cleanPhone ? `
                                <a href="tel:${cleanPhone}" title="Appeler le vendeur" aria-label="Appeler le vendeur" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-90 text-slate-700 flex items-center justify-center transition-all min-h-[44px] min-w-[44px]">
                                    <i class="fa-solid fa-phone text-xs text-emerald-600"></i>
                                </a>
                                <a href="https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Bonjour ! Je vous contacte au sujet de votre article "${p.title}" sur Campus Market.`)}" target="_blank" rel="noopener" title="Discuter sur WhatsApp" aria-label="Discuter sur WhatsApp" class="w-10 h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 active:scale-90 text-[#25D366] flex items-center justify-center transition-all min-h-[44px] min-w-[44px]">
                                    <i class="fa-brands fa-whatsapp text-lg"></i>
                                </a>
                            ` : ''}
                        </div>
                    </div>

                    ${sameSeller.length > 0 ? `
                        <div class="pt-2 border-t border-slate-100 flex flex-col gap-2.5">
                            <div class="flex items-center justify-between gap-2">
                                <h4 class="font-heading font-extrabold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                                    <i class="fa-solid fa-store text-primary text-[11px]"></i> Du même vendeur
                                </h4>
                                ${p.seller ? `<button type="button" id="btn-cross-sell-view-shop" class="text-[11px] font-bold text-primary hover:underline cursor-pointer">Voir la boutique →</button>` : ''}
                            </div>
                            <div class="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1" style="scrollbar-width: none;">
                                ${sameSeller.map(renderMiniCard).join('')}
                            </div>
                        </div>
                    ` : ''}

                    ${similar.length > 0 ? `
                        <div class="pt-2 border-t border-slate-100 flex flex-col gap-2.5">
                            <h4 class="font-heading font-extrabold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                                <i class="fa-solid fa-wand-magic-sparkles text-amber-500 text-[11px]"></i> Articles similaires
                            </h4>
                            <div class="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1" style="scrollbar-width: none;">
                                ${similar.map(renderMiniCard).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
                </div>

                <!-- Barre d'action basse FIXE (Pinned Action Footer avec pb-safe) -->
                <div class="shrink-0 bg-white border-t border-slate-200/80 p-3.5 sm:p-4 pb-safe flex flex-col sm:flex-row items-center gap-3 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
                    <!-- Sélecteur quantité -->
                    <div class="flex items-center gap-3 bg-slate-100 p-1.5 rounded-2xl w-full sm:w-auto justify-between sm:justify-start">
                        <button id="btn-detail-qty-minus" aria-label="Diminuer" class="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-200 active:scale-90 transition-all font-bold text-sm min-h-[44px] min-w-[44px] cursor-pointer">
                            <i class="fa-solid fa-minus text-xs"></i>
                        </button>
                        <span id="detail-qty-display" class="font-heading font-extrabold text-sm text-slate-900 w-8 text-center select-none">
                            ${selectedQuantity}
                        </span>
                        <button id="btn-detail-qty-plus" aria-label="Augmenter" class="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-slate-700 hover:bg-slate-200 active:scale-90 transition-all font-bold text-sm min-h-[44px] min-w-[44px] cursor-pointer">
                            <i class="fa-solid fa-plus text-xs"></i>
                        </button>
                    </div>

                    <!-- Bouton d'ajout au panier -->
                    ${isMaskedQuota ? `
                        <div class="w-full p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-center gap-2 text-amber-800 text-xs font-bold">
                            <i class="fa-solid fa-circle-exclamation text-amber-600"></i>
                            <span>Produit momentanément indisponible</span>
                        </div>
                    ` : ''}
                    <button 
                        id="btn-detail-add-cart"
                        ${isUnavailable ? 'disabled' : ''}
                        class="flex-1 w-full py-3.5 px-5 rounded-2xl font-heading font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-all min-h-[48px] cursor-pointer ${
                            isUnavailable 
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                                : 'bg-gradient-to-r from-primary to-blue-600 hover:from-primary-dark hover:to-primary active:scale-[0.98] text-white shadow-primary/30'
                        }"
                    >
                        <i class="fa-solid fa-bag-shopping text-sm"></i>
                        <span>${isMaskedQuota ? 'Produit momentanément indisponible' : (isUnavailable ? 'Non disponible à la commande' : 'Ajouter au panier')}</span>
                    </button>
                </div>
            </div>

            ${isLightboxOpen && safeActiveImage ? `
                <div id="product-image-lightbox" class="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-150">
                    <button type="button" id="btn-close-lightbox" aria-label="Fermer l'aperçu" class="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer z-20">
                        <i class="fa-solid fa-xmark text-xl"></i>
                    </button>
                    ${hasMultipleImages ? `
                        <button type="button" id="btn-lightbox-prev" aria-label="Photo précédente" class="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer z-20">
                            <i class="fa-solid fa-chevron-left"></i>
                        </button>
                        <button type="button" id="btn-lightbox-next" aria-label="Photo suivante" class="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer z-20">
                            <i class="fa-solid fa-chevron-right"></i>
                        </button>
                    ` : ''}
                    <img src="${escapeHTML(safeActiveImage)}" alt="${escapeHTML(p.title)}" class="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl select-none">
                    <p class="text-xs text-white/80 font-medium mt-3 text-center">${escapeHTML(p.title)}${hasMultipleImages ? ` • ${activeImageIndex + 1} / ${productImages.length}` : ''}</p>
                </div>
            ` : ''}
        `;

        bindEvents();
    }

    function bindEvents() {
        const rawImages = Array.isArray(currentProduct?.images) && currentProduct.images.length > 0 
            ? currentProduct.images.filter(Boolean) 
            : (currentProduct?.image_url ? [currentProduct.image_url] : []);
        const totalPhotos = rawImages.length;

        modalEl.querySelector('#btn-close-detail')?.addEventListener('click', close);
        modalEl.querySelector('#detail-grab-handle')?.addEventListener('click', close);
        modalEl.onclick = (e) => {
            if (e.target === modalEl) close();
        };

        // Ouverture du zoom plein écran (Lightbox)
        const openLightbox = (e) => {
            e.stopPropagation();
            isLightboxOpen = true;
            render();
        };
        modalEl.querySelector('#detail-active-image')?.addEventListener('click', openLightbox);
        modalEl.querySelector('#btn-zoom-photo')?.addEventListener('click', openLightbox);

        const lightboxEl = modalEl.querySelector('#product-image-lightbox');
        if (lightboxEl) {
            lightboxEl.addEventListener('click', (e) => {
                if (e.target === lightboxEl) {
                    isLightboxOpen = false;
                    render();
                }
            });
            modalEl.querySelector('#btn-close-lightbox')?.addEventListener('click', (e) => {
                e.stopPropagation();
                isLightboxOpen = false;
                render();
            });
            modalEl.querySelector('#btn-lightbox-prev')?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (totalPhotos > 1) {
                    activeImageIndex = (activeImageIndex - 1 + totalPhotos) % totalPhotos;
                    render();
                }
            });
            modalEl.querySelector('#btn-lightbox-next')?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (totalPhotos > 1) {
                    activeImageIndex = (activeImageIndex + 1) % totalPhotos;
                    render();
                }
            });
        }

        // Navigation multi-photos (vignettes miniatures)
        modalEl.querySelectorAll('.btn-detail-thumbnail').forEach((thumb) => {
            thumb.addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = parseInt(thumb.getAttribute('data-photo-index'), 10);
                if (!isNaN(idx) && idx !== activeImageIndex) {
                    activeImageIndex = idx;
                    render();
                }
            });
        });

        // Navigation multi-photos (flèches Précédent / Suivant)
        modalEl.querySelector('#btn-prev-photo')?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (totalPhotos > 1) {
                activeImageIndex = (activeImageIndex - 1 + totalPhotos) % totalPhotos;
                render();
            }
        });

        modalEl.querySelector('#btn-next-photo')?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (totalPhotos > 1) {
                activeImageIndex = (activeImageIndex + 1) % totalPhotos;
                render();
            }
        });

        // Actions de favori & partage du produit
        modalEl.querySelector('#btn-detail-favorite')?.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!currentProduct) return;
            const added = favoritesStore.toggleFavorite(currentProduct.id);
            showToast(added ? `Ajouté aux favoris : ${currentProduct.title}` : 'Retiré des favoris', added ? 'success' : 'info', 2000);
            render();
        });

        const shareAction = () => {
            if (currentProduct) {
                shareProduct(currentProduct, showToast);
            }
        };
        modalEl.querySelector('#btn-share-detail')?.addEventListener('click', shareAction);
        modalEl.querySelector('#btn-detail-share-product')?.addEventListener('click', shareAction);

        // Navigation cross-sell vers un autre article dans la modale
        modalEl.querySelector('#btn-cross-sell-view-shop')?.addEventListener('click', () => {
            const seller = currentProduct?.seller;
            close();
            if (seller && typeof onOpenSeller === 'function') {
                onOpenSeller(seller);
            }
        });
        modalEl.querySelectorAll('.cross-sell-card').forEach((card) => {
            card.addEventListener('click', () => {
                const nextId = card.getAttribute('data-cross-sell-id');
                const catalogList = typeof getCatalogProducts === 'function' ? (getCatalogProducts() || []) : [];
                const nextProduct = catalogList.find((item) => item && String(item.id) === String(nextId));
                if (nextProduct) {
                    open(nextProduct);
                    const scrollBody = modalEl.querySelector('#detail-scroll-body');
                    if (scrollBody) scrollBody.scrollTop = 0;
                }
            });
        });

        const qtyDisplay = modalEl.querySelector('#detail-qty-display');
        modalEl.querySelector('#btn-detail-qty-minus')?.addEventListener('click', () => {
            if (selectedQuantity > 1) {
                selectedQuantity--;
                if (qtyDisplay) qtyDisplay.textContent = selectedQuantity;
            }
        });

        modalEl.querySelector('#btn-detail-qty-plus')?.addEventListener('click', () => {
            if (selectedQuantity < 20) {
                selectedQuantity++;
                if (qtyDisplay) qtyDisplay.textContent = selectedQuantity;
            }
        });

        modalEl.querySelector('#btn-detail-view-shop')?.addEventListener('click', () => {
            const seller = currentProduct?.seller;
            close();
            if (seller && typeof onOpenSeller === 'function') {
                onOpenSeller(seller);
            }
        });

        modalEl.querySelector('#btn-detail-add-cart')?.addEventListener('click', () => {
            if (!currentProduct) return;
            const isOpen = currentProduct.seller ? currentProduct.seller.is_open !== false : true;
            if (!isOpen || currentProduct.stock === 0) return;

            if (typeof onAddToCart === 'function') {
                onAddToCart(currentProduct, selectedQuantity);
            }
            close();
        });
    }

    function open(product) {
        currentProduct = product;
        selectedQuantity = 1;
        activeImageIndex = 0;
        isLightboxOpen = false;
        setProductSEO(product);
        render();
        modalEl.classList.remove('opacity-0', 'pointer-events-none');
        modalEl.classList.add('opacity-100');
        document.body.style.overflow = 'hidden';

        const sellerId = product?.seller_id || product?.seller?.id;
        if (sellerId && (!product?.seller?.telephone && !product?.seller_phone || !product?.seller?.shop_name)) {
            fetchAuthenticatedSellerContact(sellerId).then((contact) => {
                if (contact && currentProduct === product) {
                    currentProduct = {
                        ...product,
                        seller_phone: contact.telephone || product.seller_phone || '',
                        seller_shop_name: contact.shop_name || product.seller_shop_name || '',
                        seller: {
                            ...(product.seller || {}),
                            telephone: contact.telephone || product.seller?.telephone || '',
                            shop_name: contact.shop_name || product.seller?.shop_name || '',
                            pavillon: contact.pavillon || product.seller?.pavillon || '',
                        },
                    };
                    render();
                }
            }).catch(() => {});
        }
    }

    function close() {
        modalEl.classList.remove('opacity-100');
        modalEl.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
        currentProduct = null;
        isLightboxOpen = false;
        resetDefaultSEO();
        if (typeof onClose === 'function') {
            onClose();
        }
    }

    return {
        element: modalEl,
        open,
        close,
    };
}

export default createProductDetailModal;
