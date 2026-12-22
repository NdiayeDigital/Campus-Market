/**
 * Composant ProductCard
 * Carte produit mobile-first avec bouton tactile ergonomique d'ajout rapide.
 */

import { escapeHTML } from '../utils/security.js';
import { shareProduct } from '../utils/share.js';
import { showToast } from '../utils/notifications.js';
import { resolveMediaUrl } from '../utils/image-compressor.js';
import { favoritesStore } from '../services/favorites-store.js';

/**
 * Crée une carte de produit.
 * @param {Object} props
 * @param {Object} props.product - Données du produit
 * @param {Function} props.onAddToCart - Callback lors du clic sur le bouton Ajouter
 * @param {Function} [props.onClickCard] - Callback pour voir les détails éventuels
 * @param {Function} [props.onOpenSeller] - Callback pour ouvrir la vitrine du vendeur
 * @returns {HTMLElement}
 */
export function createProductCard({ product, onAddToCart, onClickCard, onOpenSeller } = {}) {
    const cardEl = document.createElement('article');
    cardEl.dataset.productId = product.id;
    cardEl.className = 'group relative flex flex-col bg-white rounded-3xl border border-slate-200/70 shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 overflow-hidden';

    const isSuspended = product.seller 
        ? (product.seller.is_suspended === true || product.seller.role === 'vendeur_desactive' || product.seller.role === 'suspendu') 
        : false;
    const isOpen = product.seller ? (product.seller.is_open !== false && !isSuspended) : true;
    const isOutOfStock = product.stock === 0;
    const isUnavailable = !isOpen || isOutOfStock || isSuspended;

    // Gestion multi-photos et image principale
    const productImages = Array.isArray(product.images) && product.images.length > 0 
        ? product.images.filter(Boolean).map(resolveMediaUrl) 
        : (product.image_url ? [resolveMediaUrl(product.image_url)] : []);
    const photoCount = productImages.length;
    const primaryImg = productImages[0] || resolveMediaUrl(product.image_url);

    // Badges statut et promotion / discount
    const isPromoted = Boolean(product.is_promoted && (!product.promoted_until || new Date(product.promoted_until) > new Date()));
    const hasDiscount = Boolean(product.old_price && Number(product.old_price) > Number(product.price));
    const discountPercent = hasDiscount ? Math.round(((Number(product.old_price) - Number(product.price)) / Number(product.old_price)) * 100) : 0;

    // Badge de réduction / Sale tag avec pourcentage
    const saleTagBadge = hasDiscount && discountPercent > 0
        ? `<span class="bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 text-white font-heading font-black text-[11px] px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 animate-pulse">
            <i class="fa-solid fa-tag text-[10px]"></i> -${discountPercent}%
           </span>`
        : '';

    // Badges de disponibilité / statut boutique
    let statusBadge = '';
    if (isSuspended) {
        statusBadge = `<span class="bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-white"></span>Boutique Suspendue</span>`;
    } else if (!isOpen) {
        statusBadge = `<span class="bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>Fermé</span>`;
    } else if (isOutOfStock) {
        statusBadge = `<span class="bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-white"></span>Rupture</span>`;
    } else if (isPromoted) {
        statusBadge = `<span class="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-heading font-black text-[11px] px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1"><i class="fa-solid fa-fire text-slate-950 text-[10px]"></i> Promo</span>`;
    }

    // Gestion de l'image ou icône
    let imageContent = '';
    if (primaryImg) {
        // Remplacement préventif de l'URL Unsplash restreinte par ORB (bracelet)
        const safeImageUrl = primaryImg.includes('photo-1611591475823-3882f0592965')
            ? 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&auto=format&fit=crop&q=80'
            : primaryImg;
        const fallbackUrl = product.image_url || (Array.isArray(product.images) && product.images[0]) || '';

        imageContent = `
            <img 
                src="${escapeHTML(safeImageUrl)}" 
                ${fallbackUrl && fallbackUrl !== safeImageUrl ? `data-fallback-url="${escapeHTML(fallbackUrl)}"` : ''}
                alt="${escapeHTML(product.title)} — Campus Market UIDT" 
                loading="lazy"
                decoding="async"
                class="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                onerror="if (this.dataset.fallbackUrl && this.src !== this.dataset.fallbackUrl) { this.src = this.dataset.fallbackUrl; } else if (this.dataset.fallbackTried !== 'true' && this.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')) { this.dataset.fallbackTried = 'true'; this.src = this.src.replace('https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/', 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/'); } else { this.onerror = null; this.src = '/assets/placeholder.webp'; }"
            >
        `;
    } else {
        const iconClass = product.icon || 'fa-box';
        const bgColor = product.color || '#EFF6FF';
        imageContent = `
            <div class="w-full h-full flex items-center justify-center text-primary" style="background-color: ${bgColor};">
                <i class="fa-solid ${escapeHTML(iconClass)} text-4xl opacity-80 group-hover:scale-110 transition-transform duration-300"></i>
            </div>
        `;
    }

    // Formattage vendeur (priorité au nom de la boutique)
    const sellerName = product.seller
        ? (product.seller.shop_name || `${product.seller.prenom || ''} ${product.seller.nom || ''}`.trim() || 'Vendeur UIDT')
        : (product.seller_shop_name || product.seller_name || 'Vendeur UIDT');
    const rawSellerAvatar = product.seller?.avatar_url || '';
    const sellerAvatar = resolveMediaUrl(rawSellerAvatar);
    const isFav = favoritesStore.isFavorite(product.id);

    cardEl.innerHTML = `
        <!-- Image Container -->
        <div class="relative w-full aspect-square bg-slate-100/80 overflow-hidden">
            <!-- Badges flottants en haut à gauche -->
            <div class="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start pointer-events-none">
                ${saleTagBadge}
                ${statusBadge}
            </div>
            ${imageContent}
            ${photoCount > 1 ? `
                <!-- Badge Multi-Photos -->
                <span class="absolute bottom-2 left-2 z-10 bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs pointer-events-none">
                    <i class="fa-solid fa-camera text-[9px]"></i>
                    <span>${photoCount}</span>
                </span>
            ` : ''}
            <!-- Boutons flottants Favori & Partager (cibles tactiles ergonomiques) -->
            <div class="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
                <button 
                    type="button" 
                    id="btn-card-favorite" 
                    aria-pressed="${isFav ? 'true' : 'false'}"
                    title="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" 
                    aria-label="${isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}" 
                    class="w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-all opacity-95 hover:opacity-100 active:scale-90 cursor-pointer ${isFav ? 'text-rose-500' : 'text-slate-600 hover:text-rose-500'}"
                >
                    <i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart text-xs"></i>
                </button>
                <button 
                    type="button" 
                    id="btn-card-share" 
                    title="Partager cet article (Lien & WhatsApp)" 
                    aria-label="Partager cet article" 
                    class="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-emerald-700 shadow-xs flex items-center justify-center transition-all opacity-90 hover:opacity-100 active:scale-90 cursor-pointer"
                >
                    <i class="fa-solid fa-share-nodes text-xs"></i>
                </button>
            </div>
            <!-- Overlay doux au survol -->
            <div class="absolute inset-0 bg-gradient-to-t from-slate-900/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
        </div>

        <!-- Informations Produit -->
        <div class="p-3.5 flex flex-col flex-1 justify-between gap-3">
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between gap-1 flex-wrap">
                    <button 
                        type="button" 
                        id="card-seller-btn"
                        title="Voir la vitrine de ${escapeHTML(sellerName)}"
                        class="text-[11px] font-medium text-slate-500 hover:text-primary line-clamp-1 flex items-center gap-1.5 transition-colors cursor-pointer text-left focus:outline-none min-w-0"
                    >
                        <span class="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold overflow-hidden shrink-0">
                            ${sellerAvatar 
                                ? `<img src="${escapeHTML(sellerAvatar)}" ${rawSellerAvatar && rawSellerAvatar !== sellerAvatar ? `data-fallback-url="${escapeHTML(rawSellerAvatar)}"` : ''} alt="${escapeHTML(sellerName)}" class="w-full h-full object-cover" onerror="if (this.dataset.fallbackUrl && this.src !== this.dataset.fallbackUrl) { this.src = this.dataset.fallbackUrl; } else if (this.dataset.fallbackTried !== 'true' && this.src.includes('pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev')) { this.dataset.fallbackTried = 'true'; this.src = this.src.replace('https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/', 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/'); } else { this.onerror = null; this.parentElement.textContent='${escapeHTML((sellerName[0] || 'V').toUpperCase())}'; }">`
                                : escapeHTML((sellerName[0] || 'V').toUpperCase())
                            }
                        </span>
                        <span class="truncate hover:underline">${escapeHTML(sellerName)}</span>
                    </button>
                    ${product.seller?.pavillon ? `
                        <span class="text-[10px] text-slate-600 font-semibold bg-slate-100/90 border border-slate-200/60 px-1.5 py-0.5 rounded-md flex items-center gap-1 shrink-0" title="Localisation du vendeur">
                            <i class="fa-solid fa-location-dot text-rose-500 text-[8px]"></i>
                            <span class="truncate max-w-[95px]">${escapeHTML(product.seller.pavillon)}</span>
                        </span>
                    ` : ''}
                </div>
                <h3 class="font-heading font-bold text-slate-900 text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    ${escapeHTML(product.title)}
                </h3>
            </div>

            <!-- Prix et Bouton d'action -->
            <div class="relative flex items-center justify-between gap-2 pt-2 border-t border-slate-100 mt-auto">
                <div class="flex flex-col">
                    <span class="font-heading font-extrabold text-slate-900 text-base leading-none">
                        ${Number(product.price).toLocaleString('fr-FR')} <span class="text-xs font-semibold text-slate-500">FCFA</span>
                    </span>
                    ${hasDiscount ? `<span class="text-[11px] text-slate-500 line-through mt-0.5">${Number(product.old_price).toLocaleString('fr-FR')} F</span>` : ''}
                </div>

                <!-- Bouton tactile min 44x44px avec feedback haptique visuel -->
                <button 
                    type="button" 
                    id="btn-add-to-cart"
                    aria-label="${isUnavailable ? 'Article non disponible' : `Ajouter ${escapeHTML(product.title)} au panier`}"
                    title="${isUnavailable ? 'Non disponible' : 'Ajouter au panier'}"
                    ${isUnavailable ? 'disabled' : ''}
                    class="relative flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full transition-all duration-200 shadow-sm active:scale-90 ${
                        isUnavailable 
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                            : 'bg-primary hover:bg-primary-dark text-white shadow-primary/25 hover:shadow-primary/40'
                    }"
                >
                    <i class="fa-solid fa-plus text-sm"></i>
                </button>
            </div>
        </div>
    `;

    // Attachement des événements
    const favBtn = cardEl.querySelector('#btn-card-favorite');
    favBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        const added = favoritesStore.toggleFavorite(product.id);
        favBtn.setAttribute('aria-pressed', added ? 'true' : 'false');
        favBtn.title = added ? 'Retirer des favoris' : 'Ajouter aux favoris';
        favBtn.setAttribute('aria-label', favBtn.title);
        favBtn.className = `w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-all opacity-95 hover:opacity-100 active:scale-90 cursor-pointer ${added ? 'text-rose-500' : 'text-slate-600 hover:text-rose-500'}`;
        const icon = favBtn.querySelector('i');
        if (icon) {
            icon.className = `${added ? 'fa-solid' : 'fa-regular'} fa-heart text-xs`;
        }
        showToast(added ? `Ajouté aux favoris : ${product.title}` : 'Retiré des favoris', added ? 'success' : 'info', 2000);
    });

    const shareBtn = cardEl.querySelector('#btn-card-share');
    shareBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        shareProduct(product, showToast);
    });

    const sellerBtn = cardEl.querySelector('#card-seller-btn');
    sellerBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (product.seller && typeof onOpenSeller === 'function') {
            onOpenSeller(product.seller);
        }
    });

    const addBtn = cardEl.querySelector('#btn-add-to-cart');
    addBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isUnavailable && typeof onAddToCart === 'function') {
            // Effet d'animation éphémère "+1" flottant
            const plusOne = document.createElement('div');
            plusOne.className = 'absolute -top-7 right-0 text-xs font-extrabold text-emerald-700 bg-emerald-100 border border-emerald-300 rounded-full px-2 py-0.5 shadow-md pointer-events-none animate-float-up z-20';
            plusOne.textContent = '+1';
            addBtn.parentElement.appendChild(plusOne);
            setTimeout(() => plusOne.remove(), 750);

            // Rebond du bouton
            addBtn.classList.add('scale-125');
            setTimeout(() => addBtn.classList.remove('scale-125'), 180);

            onAddToCart(product);
        }
    });

    if (typeof onClickCard === 'function') {
        cardEl.addEventListener('click', () => onClickCard(product));
        cardEl.classList.add('cursor-pointer');
    }

    return cardEl;
}

export default createProductCard;
