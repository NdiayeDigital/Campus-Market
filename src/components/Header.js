/**
 * Composant Header (Barre supérieure fixe)
 * Intègre le logo officiel, la recherche prédictive et le badge dynamique du panier.
 */

import { subscribeCart } from '../services/cart-store.js';
import logoUrl from '../assets/logo.webp';

/**
 * Crée le composant Header.
 * @param {Object} props
 * @param {Function} props.onSearch - Callback appelé lors de la saisie de recherche (query)
 * @param {Function} props.onOpenCart - Callback lors du clic sur l'icône Panier
 * @param {Function} props.onOpenOrders - Callback lors du clic sur Mes Commandes
 * @param {Function} props.onOpenSeller - Callback lors du clic sur Espace Vendeur
 * @param {Function} [props.onOpenProfile] - Callback lors du clic sur Profil Vendeur
 * @param {Function} [props.onOpenCatalog] - Callback lors du clic sur Offres
 * @returns {HTMLElement}
 */
export function createHeader({ onSearch, onOpenCart, onOpenOrders, onOpenSeller, onOpenProfile, onLogoClick, onOpenCatalog } = {}) {
    const headerEl = document.createElement('header');
    headerEl.className = 'fixed-gpu-top left-0 right-0 z-30 bg-white border-b border-slate-200/70 shadow-xs lg:left-64 lg:w-[calc(100%-16rem)] w-full pt-safe';

    headerEl.innerHTML = `
        <div class="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-2.5 sm:py-3 flex flex-col lg:flex-row lg:items-center gap-2.5 lg:gap-4">
            <!-- Ligne supérieure : Logo (mobile/tablette) & Actions rapides -->
            <div class="flex items-center justify-between lg:justify-end gap-4 lg:order-2 lg:shrink-0">
                <div class="flex lg:hidden items-center gap-2.5 sm:gap-3 cursor-pointer group" id="header-logo-btn">
                    <img src="${logoUrl}" alt="Campus Market — Marketplace des Étudiants de l'UIDT Thiès" class="h-9 sm:h-10.5 w-auto max-w-[170px] sm:max-w-[210px] object-contain transition-transform group-hover:scale-105" onerror="this.src='/assets/logo.webp'">
                    <span class="hidden md:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">UIDT Thiès</span>
                </div>

                <!-- Groupe de navigation rapide & Panier -->
                <div id="header-nav-group" class="flex items-center gap-2">
                    <!-- Bouton 1 : Offres (Accueil) - Masqué sur desktop car déjà dans la sidebar gauche -->
                    <button id="header-catalog-btn" type="button" title="Voir toutes les offres" class="hidden sm:flex lg:hidden items-center gap-1.5 px-3 py-2 text-xs font-bold text-primary bg-primary/10 border border-primary/20 rounded-full transition-colors min-h-[44px]">
                        <i class="fa-solid fa-store text-primary text-sm"></i>
                        <span>Offres</span>
                    </button>

                    <!-- Bouton 2 : Mes Commandes - Masqué sur desktop car dans la sidebar gauche -->
                    <button id="header-orders-btn" type="button" title="Suivi de mes commandes" class="hidden sm:flex lg:hidden items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors min-h-[44px]">
                        <i class="fa-solid fa-box text-slate-500 text-sm"></i>
                        <span>Commandes</span>
                    </button>

                    <!-- Bouton 3 : Profil & Paramètres Desktop & Tablette (masqué sur mobile car dans la barre inférieure fixe) -->
                    <button id="header-seller-btn" type="button" title="Accéder à mon profil et paramètres" class="hidden sm:flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors min-h-[44px] cursor-pointer">
                        <i id="header-seller-icon" class="fa-solid fa-user-gear text-primary text-sm"></i>
                        <span id="header-seller-btn-text">Mon Profil</span>
                        <span id="header-seller-dot-desktop" class="hidden w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-0.5"></span>
                    </button>

                    <!-- Bouton 4 : Panier avec Badge dynamique -->
                    <button id="header-cart-btn" type="button" aria-label="Voir le panier" class="relative flex items-center justify-center w-11 h-11 bg-primary-light hover:bg-primary text-primary hover:text-white rounded-full transition-all duration-200 shadow-xs active:scale-95 min-h-[44px] min-w-[44px] cursor-pointer">
                        <i class="fa-solid fa-bag-shopping text-base"></i>
                        <span id="cart-badge-count" class="hidden absolute -top-1 -right-1 bg-accent text-slate-900 font-extrabold text-[11px] px-1.5 py-0.5 rounded-full border-2 border-white shadow-sm min-w-[20px] text-center transform scale-100 transition-transform">
                            0
                        </span>
                    </button>
                </div>
            </div>

            <!-- Ligne inférieure (inline sur desktop) : Champ de recherche avec icône loupe -->
            <div id="header-search-row" class="relative w-full lg:flex-1 lg:order-1">
                <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <i class="fa-solid fa-magnifying-glass text-sm"></i>
                </div>
                <input 
                    type="text" 
                    id="header-search-input" 
                    placeholder="Rechercher un plat, vêtement, article..." 
                    class="w-full pl-10 pr-10 py-2.5 min-h-[44px] bg-slate-100/80 border border-slate-200/80 rounded-full text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent focus:bg-white transition-all shadow-inner"
                >
                <button id="header-search-clear" aria-label="Effacer la recherche" class="hidden absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 min-h-[44px] min-w-[44px] justify-center">
                    <i class="fa-solid fa-circle-xmark text-sm"></i>
                </button>
            </div>
        </div>
    `;

    // Écouteur panier réactif
    const badgeEl = headerEl.querySelector('#cart-badge-count');
    subscribeCart(({ count }) => {
        if (badgeEl) {
            if (count > 0) {
                badgeEl.textContent = count > 99 ? '99+' : count;
                badgeEl.classList.remove('hidden');
                // Effet de rebond à chaque mise à jour
                badgeEl.classList.add('scale-125');
                setTimeout(() => badgeEl.classList.remove('scale-125'), 200);
            } else {
                badgeEl.classList.add('hidden');
            }
        }
    });

    // Événements boutons
    headerEl.addEventListener('click', (e) => {
        if (!e.target?.closest?.('button, a, input, select, textarea, label')) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    headerEl.querySelector('#header-logo-btn')?.addEventListener('click', () => {
        if (searchInput) {
            searchInput.value = '';
            if (clearBtn) clearBtn.classList.add('hidden');
        }
        if (typeof onLogoClick === 'function') {
            onLogoClick();
        } else if (typeof onSearch === 'function') {
            onSearch('');
        }
    });

    headerEl.querySelector('#header-catalog-btn')?.addEventListener('click', () => {
        if (searchInput) {
            searchInput.value = '';
            if (clearBtn) clearBtn.classList.add('hidden');
        }
        if (typeof onOpenCatalog === 'function') {
            onOpenCatalog();
        } else if (typeof onLogoClick === 'function') {
            onLogoClick();
        } else if (typeof onSearch === 'function') {
            onSearch('');
        }
    });

    headerEl.querySelector('#header-cart-btn')?.addEventListener('click', () => {
        if (typeof onOpenCart === 'function') onOpenCart();
    });

    headerEl.querySelector('#header-orders-btn')?.addEventListener('click', () => {
        if (typeof onOpenOrders === 'function') onOpenOrders();
    });

    let currentSellerState = null;

    const handleSellerClick = () => {
        if (typeof onOpenSeller === 'function') onOpenSeller();
    };
    headerEl.querySelector('#header-seller-btn')?.addEventListener('click', handleSellerClick);

    // Événements recherche (Debounce 250ms)
    const searchInput = headerEl.querySelector('#header-search-input');
    const clearBtn = headerEl.querySelector('#header-search-clear');
    let debounceTimer = null;

    searchInput?.addEventListener('input', (e) => {
        const val = e.target.value;
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !val);
        }

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            if (typeof onSearch === 'function') onSearch(val);
        }, 250);
    });

    clearBtn?.addEventListener('click', () => {
        if (searchInput) {
            searchInput.value = '';
            clearBtn.classList.add('hidden');
            searchInput.focus();
            if (typeof onSearch === 'function') onSearch('');
        }
    });

    /**
     * Met en surbrillance l'onglet actif dans le header (desktop)
     * @param {string} tabName ('catalog' | 'orders' | 'seller' | 'profile')
     */
    headerEl.setActiveTab = (tabName) => {
        const catalogBtn = headerEl.querySelector('#header-catalog-btn');
        const ordersBtn = headerEl.querySelector('#header-orders-btn');
        const sellerBtn = headerEl.querySelector('#header-seller-btn');

        if (catalogBtn) {
            const baseClass = 'hidden sm:flex lg:hidden items-center gap-1.5 px-3 py-2 text-xs rounded-full transition-colors min-h-[44px] cursor-pointer';
            if (tabName === 'catalog') {
                catalogBtn.className = `${baseClass} font-bold text-primary bg-primary/10 border border-primary/20`;
                catalogBtn.querySelector('i')?.classList.replace('text-slate-500', 'text-primary');
            } else {
                catalogBtn.className = `${baseClass} font-semibold text-slate-700 hover:text-primary bg-slate-100 hover:bg-slate-200/80`;
                catalogBtn.querySelector('i')?.classList.replace('text-primary', 'text-slate-500');
            }
        }

        if (ordersBtn) {
            const baseClass = 'hidden sm:flex lg:hidden items-center gap-1.5 px-3 py-2 text-xs rounded-full transition-colors min-h-[44px] cursor-pointer';
            if (tabName === 'orders') {
                ordersBtn.className = `${baseClass} font-bold text-primary bg-primary/10 border border-primary/20`;
                ordersBtn.querySelector('i')?.classList.replace('text-slate-500', 'text-primary');
            } else {
                ordersBtn.className = `${baseClass} font-semibold text-slate-700 hover:text-primary bg-slate-100 hover:bg-slate-200/80`;
                ordersBtn.querySelector('i')?.classList.replace('text-primary', 'text-slate-500');
            }
        }

        if (sellerBtn) {
            const baseClass = 'hidden sm:flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-full transition-colors min-h-[44px] cursor-pointer';
            if (tabName === 'seller' || tabName === 'profile') {
                sellerBtn.className = `${baseClass} font-bold text-white bg-primary border border-primary`;
            } else {
                sellerBtn.className = `${baseClass} font-bold text-slate-800 bg-slate-100 hover:bg-slate-200`;
            }
        }
    };

    headerEl.setMode = (mode) => {
        const searchRow = headerEl.querySelector('#header-search-row');

        if (mode === 'hidden') {
            headerEl.classList.add('hidden');
        } else if (mode === 'orders') {
            headerEl.classList.remove('hidden');
            if (searchRow) searchRow.classList.add('hidden');
            headerEl.setActiveTab('orders');
        } else {
            // mode === 'catalog' (par défaut)
            headerEl.classList.remove('hidden');
            if (searchRow) searchRow.classList.remove('hidden');
            headerEl.setActiveTab('catalog');
        }
    };

    /**
     * Met à jour l'affichage de l'état vendeur (nom/bouton & pastille connectée sur desktop)
     * Si connecté : affiche "Vendeur (Prénom)" ou "Espace Vendeur" avec pastille verte et icône boutique
     * Si déconnecté : affiche "Espace Vendeur" et icône boutique
     * @param {Object|null} seller
     */
    headerEl.updateSellerState = (userProfile) => {
        currentSellerState = userProfile;
        const desktopText = headerEl.querySelector('#header-seller-btn-text');
        const desktopDot = headerEl.querySelector('#header-seller-dot-desktop');
        const desktopIcon = headerEl.querySelector('#header-seller-icon');
        const sellerBtn = headerEl.querySelector('#header-seller-btn');

        if (userProfile && (userProfile.id || userProfile.role)) {
            const prenom = (userProfile.prenom || userProfile.nom || '').trim().split(' ')[0];
            if (desktopText) desktopText.textContent = prenom ? `Profil (${prenom})` : 'Mon Profil';
            if (desktopDot) desktopDot.classList.remove('hidden');
            if (desktopIcon) {
                desktopIcon.className = 'fa-solid fa-user-gear text-primary text-sm';
            }
            if (sellerBtn) {
                sellerBtn.title = 'Accéder à mon profil et paramètres';
            }
        } else {
            if (desktopText) desktopText.textContent = 'Mon Profil';
            if (desktopDot) desktopDot.classList.add('hidden');
            if (desktopIcon) {
                desktopIcon.className = 'fa-solid fa-user-gear text-primary text-sm';
            }
            if (sellerBtn) {
                sellerBtn.title = 'Se connecter ou gérer mon profil';
            }
        }
    };

    headerEl.focusSearch = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
            searchInput?.focus();
        }, 150);
    };

    return headerEl;
}

export default createHeader;
