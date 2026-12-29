/**
 * Point d'entrée principal de Campus Market (Vite + Tailwind CSS).
 * Orchestre l'expérience acheteur, le catalogue réactif, le panier, le suivi de commandes
 * ainsi que l'Espace Vendeur en temps réel (Supabase Realtime).
 */

import './index.css';
import { inject } from '@vercel/analytics';
import { createHeader } from './components/Header.js';
import { createCategoryChips } from './components/CategoryChips.js';
import { createProductCard } from './components/ProductCard.js';
import { createCartModal } from './components/CartModal.js';
import { createCheckoutModal } from './components/CheckoutModal.js';
import { createOrderStatusView, trackRecentOrder } from './components/OrderStatus.js';
import { createProductDetailModal } from './components/ProductDetailModal.js';
import { createBottomNav } from './components/BottomNav.js';
import { createQuickActionsGrid } from './components/QuickActionsGrid.js';
import { createServicesDrawer } from './components/ServicesDrawer.js';
import { getCampusService } from './config/navigation.js';
import { createAnnouncementCarousel } from './components/AnnouncementCarousel.js';
import { createPartnersSection } from './components/PartnersSection.js';
import { createSponsoredAnnouncements } from './components/SponsoredAnnouncements.js';
import { createLegalView } from './components/LegalView.js';
import { createSellerLeaderboardView } from './components/seller/SellerLeaderboardView.js';
import { createStudentAdView, createStudentAdCtaBanner } from './components/StudentAdView.js';
import { createAmicalesHousingView } from './components/AmicalesHousingView.js';
import { createCampusEventsView } from './components/CampusEventsView.js';
import { createAmicaleDashboard } from './components/amicale/AmicaleDashboard.js';
import { fetchCarouselSlides, fetchPartners } from './services/admin-service.js';
import { createSellerAuthModal } from './components/seller/SellerAuthModal.js';
import { createBuyerAuthModal } from './components/BuyerAuthModal.js';
import { createUserProfileView } from './components/UserProfileView.js';
import { createForcePasswordChangeModal } from './components/seller/ForcePasswordChangeModal.js';
import { createSellerShowcase } from './components/seller/SellerShowcase.js';
import { createSellerProfileView } from './components/seller/SellerProfileView.js';
import { getCurrentSeller, confirmSubscriptionPayment, registerPendingSubscriptionReturn } from './services/seller-service.js';
import { getCurrentUserSession, LOCAL_USER_CACHE_KEY } from './services/buyer-service.js';
import { normalizeAmbassadorCode } from './services/ambassador-service.js';
import { supabase } from './services/supabase.js';
import { cartStore } from './services/cart-store.js';
import { favoritesStore } from './services/favorites-store.js';
import {
    clearProductsCache,
    fetchActiveProducts,
    fetchProductById,
    searchProducts,
    fetchTopShops,
    isProductUnavailable,
    groupProductsByCategory,
} from './services/catalog-service.js';
import { escapeHTML } from './utils/security.js';
import { showToast } from './utils/notifications.js';
import { SUPPORT_CONFIG } from './config/support.js';
import { updateSEO, setCatalogSEO, setOrdersSEO, setSellerSEO, setDonationSEO, resetDefaultSEO } from './utils/seo.js';
import { resolveRoute } from './utils/router.js';
import { initPwaInstallPrompt } from './utils/pwa-install.js';
import { initPushNotificationPrompt } from './utils/push-prompt.js';
import { subscribeSellerToPush, subscribePlatformPush } from './utils/background-notifications.js';
import logoUrl from './assets/logo.webp';

export { showToast };

const LOCAL_SELLER_KEY = 'campus_market_cached_seller';

// Récupération synchrone immédiate du profil vendeur en cache pour éviter toute déconnexion au rafraîchissement
let initialCachedSeller = null;
try {
    const rawSeller = localStorage.getItem(LOCAL_SELLER_KEY);
    if (rawSeller) initialCachedSeller = JSON.parse(rawSeller);
} catch {
    initialCachedSeller = null;
}

// Récupération synchrone immédiate du profil utilisateur en cache
let initialCachedUser = null;
try {
    const rawUser = localStorage.getItem(LOCAL_USER_CACHE_KEY);
    if (rawUser) initialCachedUser = JSON.parse(rawUser);
} catch {
    initialCachedUser = null;
}

// État local de l'application
const appState = {
    currentCategory: 'all',
    searchQuery: '',
    currentView: 'catalog', // 'catalog' | 'orders' | 'seller' | 'admin'
    currentSeller: initialCachedSeller,
    currentUser: initialCachedUser || initialCachedSeller,
    products: [],
    allProducts: [],
    topShops: [],
    sortBy: 'default', // 'default' | 'price-asc' | 'price-desc'
    inStockOnly: false,
    favoritesOnly: false,
    catalogLayout: 'grouped', // 'grouped' (rayons par catégorie façon Amazon) | 'grid' (tout en vrac)
    isLoading: true,
};

/**
 * Initialise l'application Campus Market dans le DOM.
 */
async function initApp() {
    const appEl = document.getElementById('app') || document.body;
    appEl.innerHTML = ''; // Nettoyage initial

    const rootWrapper = document.createElement('div');
    rootWrapper.className = 'min-h-[100dvh] bg-background flex flex-col antialiased text-slate-900 selection:bg-primary selection:text-white overflow-x-clip w-full';

    let headerComponent = null;
    let categoryChipsComponent = null;
    let bottomNavComponent = null;

    // Resynchronise automatiquement l'abonnement push existant avec le profil authentifié
    function syncAuthenticatedPushSubscription(profile) {
        if (!profile?.id || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
        if (profile.role === 'vendeur' || profile.role === 'superadmin') {
            subscribeSellerToPush(profile.id).catch(() => {});
        } else {
            subscribePlatformPush({ role: profile.role || 'acheteur', userId: profile.id }).catch(() => {});
        }
    }

    // Validation asynchrone continue de la session utilisateur (acheteur, vendeur ou superadmin)
    getCurrentUserSession()
        .then((sessionData) => {
            if (sessionData?.profile) {
                appState.currentUser = sessionData.profile;
                headerComponent?.updateSellerState?.(sessionData.profile);
                bottomNavComponent?.setSeller?.(sessionData.profile);
                if (sessionData.profile.role === 'vendeur' || sessionData.profile.role === 'superadmin') {
                    appState.currentSeller = sessionData.profile;
                    try {
                        localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(sessionData.profile));
                    } catch {}
                }
                syncAuthenticatedPushSubscription(sessionData.profile);
            } else {
                appState.currentUser = null;
            }
        })
        .catch((err) => {
            console.warn('[Main] Session utilisateur non bloquante:', err);
        });

    // Écouteur réactif des événements d'authentification Supabase (évite toute déconnexion intempestive)
    supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT') {
            appState.currentSeller = null;
            appState.currentUser = null;
            headerComponent?.updateSellerState?.(null);
            bottomNavComponent?.setSeller?.(null);
            try {
                localStorage.removeItem(LOCAL_SELLER_KEY);
                localStorage.removeItem(LOCAL_USER_CACHE_KEY);
            } catch {}
            if (appState.currentView === 'seller' || appState.currentView === 'profile') {
                navigateToView('catalog');
                showToast('Déconnecté de votre espace marchand.', 'info');
            }
        } else if (session?.user && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
            getCurrentUserSession().then((res) => {
                if (res?.profile) {
                    appState.currentUser = res.profile;
                    headerComponent?.updateSellerState?.(res.profile);
                    bottomNavComponent?.setSeller?.(res.profile);
                    if (res.profile.role === 'vendeur' || res.profile.role === 'superadmin') {
                        appState.currentSeller = res.profile;
                        try {
                            localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(res.profile));
                        } catch {}
                    } else if (res.profile.role === 'amicale' && event === 'SIGNED_IN') {
                        navigateToView('amicale-dashboard');
                    }
                    syncAuthenticatedPushSubscription(res.profile);
                }
            }).catch(() => {});
        }
    });

    // 1. Modales globales
    const buyerAuthModalController = createBuyerAuthModal({
        onAuthenticated: ({ profile }) => {
            appState.currentUser = profile;
            headerComponent?.updateSellerState?.(profile);
            bottomNavComponent?.setSeller?.(profile);
            if (profile && (profile.role === 'vendeur' || profile.role === 'superadmin')) {
                appState.currentSeller = profile;
                try {
                    localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(profile));
                } catch {}
            } else if (profile?.role === 'amicale') {
                navigateToView('amicale-dashboard');
            }
            syncAuthenticatedPushSubscription(profile);
            showToast(`Bienvenue ${profile?.prenom || 'sur Campus Market'} !`, 'success');
        },
    });

    const cartModalController = createCartModal({
        onProceedToCheckout: async () => {
            let activeProfile = appState.currentUser;
            if (!activeProfile) {
                const sessionRes = await getCurrentUserSession();
                if (sessionRes?.profile) {
                    activeProfile = sessionRes.profile;
                    appState.currentUser = activeProfile;
                }
            }

            if (!activeProfile) {
                buyerAuthModalController.open({
                    tab: 'register',
                    message: 'Créez votre compte étudiant ou connectez-vous (@univ-thies.sn) pour finaliser votre commande. Votre panier est conservé.',
                    onSuccess: ({ profile }) => {
                        checkoutModalController.open(profile || appState.currentUser || null);
                    },
                });
                return;
            }

            checkoutModalController.open(activeProfile);
        },
    });

    const checkoutModalController = createCheckoutModal({
        onOrderSuccess: (orderInfo) => {
            trackRecentOrder(orderInfo);
            showToast(`🎉 Commande ${orderInfo.reference} enregistrée !`, 'success');
            navigateToView('orders');
        },
    });

    const forcePasswordChangeModalController = createForcePasswordChangeModal({
        onSuccess: ({ profile }) => {
            if (profile) {
                profile.must_change_password = false;
                appState.currentSeller = profile;
                headerComponent?.updateSellerState?.(profile);
                bottomNavComponent?.setSeller?.(profile);
                try {
                    localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(profile));
                } catch {}
            }
            showToast('Votre mot de passe a été mis à jour avec succès ! 🔒', 'success');
            navigateToView('seller');
        },
        onLogout: () => {
            appState.currentSeller = null;
            headerComponent?.updateSellerState?.(null);
            bottomNavComponent?.setSeller?.(null);
            try {
                localStorage.removeItem(LOCAL_SELLER_KEY);
            } catch {}
            if (appState.currentView === 'seller' || appState.currentView === 'profile') {
                navigateToView('catalog');
            }
        },
    });

    let pendingSellerSubTab = null;

    const sellerAuthModalController = createSellerAuthModal({
        onAuthenticated: ({ profile, mustChangePassword }) => {
            appState.currentSeller = profile;
            headerComponent?.updateSellerState?.(profile);
            bottomNavComponent?.setSeller?.(profile);
            try {
                localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(profile));
            } catch {}

            if (mustChangePassword || profile?.must_change_password === true) {
                forcePasswordChangeModalController.open(profile);
                return;
            }

            const targetSubTab = pendingSellerSubTab || 'dashboard';
            pendingSellerSubTab = null;
            showToast(`Bienvenue dans votre Espace Vendeur, ${profile.prenom} !`, 'success');
            navigateToView('seller', { subTab: targetSubTab });
        },
    });

    const productDetailModalController = createProductDetailModal({
        getCatalogProducts: () => (appState.allProducts.length > 0 ? appState.allProducts : appState.products),
        onAddToCart: (product, qty = 1) => {
            cartStore.addToCart(product, qty);
            showToast(`Ajouté au panier : ${product.title} (x${qty})`, 'success');
        },
        onOpenSeller: (seller) => {
            if (seller?.id) {
                navigateToView('shop', { sellerId: seller.id });
            }
        },
        onClose: () => {
            if (window.location.hash.toLowerCase().startsWith('#product/')) {
                history.replaceState(null, '', window.location.pathname + window.location.search);
            }
        },
    });

    // Synchronise le compteur en direct du bouton Favoris sans re-rendre toute la grille
    favoritesStore.subscribe(({ count }) => {
        const favFilterBtn = document.getElementById('btn-filter-favorites');
        if (!favFilterBtn) return;
        const labelSpan = favFilterBtn.querySelector('span');
        if (labelSpan) {
            labelSpan.textContent = count > 0 ? `Favoris (${count})` : 'Favoris';
        }
    });

    document.body.appendChild(cartModalController.element);
    document.body.appendChild(buyerAuthModalController.element);
    document.body.appendChild(checkoutModalController.element);
    document.body.appendChild(sellerAuthModalController.element);
    document.body.appendChild(forcePasswordChangeModalController.element);
    document.body.appendChild(productDetailModalController.element);

    // 2. Header
    headerComponent = createHeader({
        onLogoClick: async () => {
            appState.searchQuery = '';
            appState.currentCategory = 'all';
            if (categoryChipsComponent?.setActiveCategory) {
                categoryChipsComponent.setActiveCategory('all');
            }
            const searchInput = document.getElementById('header-search-input');
            if (searchInput) searchInput.value = '';
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            await reloadProducts();
        },
        onOpenCatalog: async () => {
            appState.searchQuery = '';
            appState.currentCategory = 'all';
            if (categoryChipsComponent?.setActiveCategory) {
                categoryChipsComponent.setActiveCategory('all');
            }
            const searchInput = document.getElementById('header-search-input');
            if (searchInput) searchInput.value = '';
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
            await reloadProducts();
        },
        onSearch: async (query) => {
            appState.searchQuery = query;
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            await reloadProducts();
        },
        onOpenCart: () => {
            cartModalController.open();
        },
        onOpenOrders: () => {
            navigateToView('orders');
        },
        onOpenSeller: () => {
            navigateToView('profile');
        },
        onOpenProfile: () => {
            navigateToView('profile');
        },
    });

    rootWrapper.appendChild(headerComponent);

    const headerSpacer = document.createElement('div');
    headerSpacer.id = 'header-spacer';
    headerSpacer.className = 'w-full shrink-0 lg:ml-64 lg:w-[calc(100%-16rem)]';
    headerSpacer.setAttribute('aria-hidden', 'true');
    rootWrapper.appendChild(headerSpacer);

    const syncHeaderSpacer = () => {
        const isHidden = headerComponent.classList.contains('hidden');
        headerSpacer.style.height = isHidden ? '0px' : `${headerComponent.offsetHeight}px`;
    };
    syncHeaderSpacer();
    if (typeof ResizeObserver !== 'undefined') {
        const headerResizeObserver = new ResizeObserver(syncHeaderSpacer);
        headerResizeObserver.observe(headerComponent);
    }

    headerComponent.updateSellerState?.(appState.currentUser);

    // 3. Barre de sélection de catégorie (Chips)
    categoryChipsComponent = createCategoryChips({
        activeCategory: appState.currentCategory,
        onSelectCategory: async (catId) => {
            appState.currentCategory = catId;
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            await reloadProducts();
        },
    });

    rootWrapper.appendChild(categoryChipsComponent);

    // Annonces sponsorisées (250 FCFA) - Discouru et masqué si aucune annonce
    const sponsoredAnnouncementsComponent = createSponsoredAnnouncements();

    // 4. Carrousel 16:9 d'Accueil (Panneau d'Annonces, Pubs & Partenaires)
    const announcementCarouselComponent = createAnnouncementCarousel({
        onNavigate: (targetView) => {
            navigateToView(targetView);
        },
        onSelectCategory: async (category) => {
            appState.searchQuery = '';
            appState.currentCategory = category;
            categoryChipsComponent?.setActiveCategory(category);
            const searchInput = document.getElementById('header-search-input');
            if (searchInput) searchInput.value = '';
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            await reloadProducts();
        },
        onScrollToPartners: () => {
            const partnersEl = document.getElementById('partners-section');
            if (partnersEl) {
                partnersEl.scrollIntoView({ behavior: 'smooth' });
            }
        },
    });

    // 4b. Hub « Services Campus » (façon MyExpresso) + Tiroir complet + Annonces étudiantes
    const servicesDrawerController = createServicesDrawer({
        onSelectService: (service) => handleServiceNavigation(service),
    });

    function handleServiceNavigation(service) {
        if (!service) return;
        if (service.status === 'coming_soon') {
            servicesDrawerController.showComingSoon(service);
            return;
        }
        if (service.view === 'ambassador') {
            navigateToView('profile');
            setTimeout(() => {
                document.getElementById('ambassador-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 120);
            return;
        }
        if (service.view === 'partners') {
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            setTimeout(() => {
                partnersSectionComponent?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }, 80);
            return;
        }
        if (service.view === 'catalog') {
            appState.searchQuery = '';
            appState.currentCategory = 'all';
            categoryChipsComponent?.setActiveCategory('all');
            const searchInput = document.getElementById('header-search-input');
            if (searchInput) searchInput.value = '';
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            reloadProducts();
            return;
        }
        navigateToView(service.view);
    }

    const quickActionsGridComponent = createQuickActionsGrid({
        onSelectService: (service) => handleServiceNavigation(service),
        onOpenAllServices: () => servicesDrawerController.open(),
    });

    const studentAdCtaBannerComponent = createStudentAdCtaBanner({
        onPostAd: () => navigateToView('student-ad'),
    });

    // 4c. Section Nos Partenaires :
    // - partnersTickerComponent : SEULE la bande défilante pure en haut (après quelques lignes de produits)
    // - partnersSectionComponent : Le bloc complet officiel répété tout en bas de page
    const partnersTickerComponent = createPartnersSection({ variant: 'ticker' });
    const partnersSectionComponent = createPartnersSection({ variant: 'full' });

    // Synchronisation asynchrone des données dynamiques carrousel & partenaires
    fetchCarouselSlides().then((slides) => {
        announcementCarouselComponent.setSlides?.(slides);
    }).catch(() => {});

    fetchPartners().then((pts) => {
        partnersTickerComponent.setPartners?.(pts);
        partnersSectionComponent.setPartners?.(pts);
    }).catch(() => {});

    // 5. Conteneur principal (Vues dynamiques - Plein écran fluide)
    const mainContentEl = document.createElement('main');
    mainContentEl.id = 'main-content';
    mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
    rootWrapper.appendChild(mainContentEl);

    // 6. Barre de navigation mobile inférieure (BottomNav) & Sidebar Desktop
    bottomNavComponent = createBottomNav({
        activeTab: appState.currentView,
        seller: appState.currentSeller,
        onNavigate: (viewName) => {
            if (viewName === 'catalog') {
                appState.searchQuery = '';
                appState.currentCategory = 'all';
                categoryChipsComponent?.setActiveCategory('all');
                const searchInput = document.getElementById('header-search-input');
                if (searchInput) searchInput.value = '';
                if (appState.currentView !== 'catalog') {
                    navigateToView('catalog');
                } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
                reloadProducts();
            } else if (viewName === 'seller') {
                openSellerFlow();
            } else if (viewName === 'profile') {
                navigateToView('profile');
            } else {
                navigateToView(viewName);
            }
        },
        onOpenCart: () => {
            cartModalController.open();
        },
        onFocusSearch: () => {
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            headerComponent.focusSearch?.();
        },
        onOpenServices: () => {
            servicesDrawerController.open();
        },
        onSelectService: (service) => {
            handleServiceNavigation(service);
        },
        onPublishProduct: () => {
            openSellerFlow('add-product');
        },
        onPublishHousing: () => {
            navigateToView('housing', { openSubmit: true });
        },
    });
    // Ancrage direct au body (évite le piège du containing block sur Safari iOS et garantit un bottom: 0 universel)
    const existingNav = document.getElementById('app-navigation-container');
    if (existingNav) existingNav.remove();
    document.body.appendChild(bottomNavComponent);
    bottomNavComponent.setSeller?.(appState.currentUser);

    // 7. Footer (Plein écran fluide aligné avec la sidebar)
    const footerEl = document.createElement('footer');
    footerEl.className = 'bg-white border-t border-slate-200/80 py-8 px-4 sm:px-6 lg:px-8 xl:px-10 text-center mt-auto pb-safe-content sm:pb-8 lg:ml-64 lg:w-[calc(100%-16rem)] w-full';
    footerEl.innerHTML = `
        <div class="w-full flex flex-col gap-6 text-xs text-slate-500">
            <!-- Haut du footer : Identité, Liens Rapides & Support -->
            <div class="w-full flex flex-col sm:flex-row items-center justify-between gap-5">
                <!-- Marque & Identité UIDT -->
                <div class="flex flex-col sm:flex-row items-center gap-3">
                    <img src="${logoUrl}" alt="Campus Market — Marketplace des Étudiants de l'UIDT Thiès" class="h-10 sm:h-12 w-auto max-w-[200px] object-contain" onerror="this.src='/assets/logo.webp'">
                    <div class="text-left hidden sm:block">
                        <span class="text-[11px] text-slate-400 block font-medium">Université Iba Der Thiam de Thiès</span>
                    </div>
                </div>

                <!-- Liens de navigation Desktop & Tablette -->
                <div class="hidden sm:flex items-center gap-5 text-slate-600 font-medium flex-wrap justify-center">
                    <button id="footer-link-catalog" class="hover:text-primary transition-colors cursor-pointer">Offres</button>
                    <button id="footer-link-orders" class="hover:text-primary transition-colors cursor-pointer">Mes commandes</button>
                    <button id="footer-link-seller" class="hover:text-primary text-slate-700 font-semibold transition-colors cursor-pointer">Mon Profil / Devenir Vendeur</button>
                    <a href="${SUPPORT_CONFIG.whatsappUrl}" target="_blank" rel="noopener" class="text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1 cursor-pointer">
                        <i class="fa-brands fa-whatsapp text-sm"></i> Aide & Support (${SUPPORT_CONFIG.phoneDisplay})
                    </a>
                </div>

                <!-- Bouton Support WhatsApp Mobile -->
                <div class="flex sm:hidden items-center justify-center w-full">
                    <a href="${SUPPORT_CONFIG.whatsappUrl}" target="_blank" rel="noopener" class="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 rounded-full font-bold text-xs transition-all shadow-sm active:scale-95 min-h-[44px]">
                        <i class="fa-brands fa-whatsapp text-base"></i>
                        <span>Besoin d'aide ? Support WhatsApp (${SUPPORT_CONFIG.phoneDisplay})</span>
                    </a>
                </div>
            </div>

            <!-- Bas du footer : Liens Institutionnels & Légaux -->
            <div class="w-full pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
                <div class="flex items-center gap-3 sm:gap-4 flex-wrap justify-center text-slate-500 font-medium">
                    <button id="footer-link-about" class="hover:text-primary transition-colors cursor-pointer">À propos</button>
                    <span>•</span>
                    <button id="footer-link-terms" class="hover:text-primary transition-colors cursor-pointer">Conditions d'utilisation</button>
                    <span>•</span>
                    <button id="footer-link-privacy" class="hover:text-primary transition-colors cursor-pointer">Confidentialité</button>
                </div>
                <p>© 2026 Campus Market · Université Iba Der Thiam de Thiès · Livraison Pavillon-à-Pavillon.</p>
            </div>
        </div>
    `;

    footerEl.querySelector('#footer-link-catalog')?.addEventListener('click', () => navigateToView('catalog'));
    footerEl.querySelector('#footer-link-orders')?.addEventListener('click', () => navigateToView('orders'));
    footerEl.querySelector('#footer-link-seller')?.addEventListener('click', () => navigateToView('profile'));
    footerEl.querySelector('#footer-link-about')?.addEventListener('click', () => navigateToView('about'));
    footerEl.querySelector('#footer-link-terms')?.addEventListener('click', () => navigateToView('terms'));
    footerEl.querySelector('#footer-link-privacy')?.addEventListener('click', () => navigateToView('privacy'));

    rootWrapper.appendChild(footerEl);
    appEl.appendChild(rootWrapper);

    let activeDashboardEl = null;
    let catalogNeedsRefresh = false;

    window.addEventListener('campus-products-changed', () => {
        clearProductsCache();
        catalogNeedsRefresh = true;
    });

    function promptBuyerAccountBeforeSellerLogin() {
        buyerAuthModalController.open({
            tab: 'login',
            message: 'Connectez-vous avec votre compte étudiant (@univ-thies.sn) pour accéder à votre espace vendeur ou ouvrir votre boutique.',
            onSuccess: ({ profile }) => {
                if (profile?.role === 'amicale') {
                    navigateToView('amicale-dashboard');
                    return;
                }
                if (profile?.role === 'vendeur' || profile?.role === 'superadmin') {
                    appState.currentSeller = profile;
                    try {
                        localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(profile));
                    } catch {}
                    if (profile.must_change_password) {
                        forcePasswordChangeModalController.open(profile);
                        return;
                    }
                    navigateToView('seller');
                    return;
                }
                navigateToView('profile');
            },
        });
    }

    async function openSellerFlow(targetSubTab = 'dashboard') {
        const safeSubTab = targetSubTab || 'dashboard';
        if (appState.currentUser?.role === 'amicale') {
            navigateToView('amicale-dashboard');
            return;
        }
        if (appState.currentSeller) {
            if (appState.currentSeller.must_change_password) {
                pendingSellerSubTab = safeSubTab;
                forcePasswordChangeModalController.open(appState.currentSeller);
                return;
            }
            navigateToView('seller', { subTab: safeSubTab });
            return;
        }
        const sellerSession = await getCurrentSeller();
        if (sellerSession && sellerSession.profile && (sellerSession.profile.role === 'vendeur' || sellerSession.profile.role === 'superadmin')) {
            appState.currentSeller = sellerSession.profile;
            try {
                localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(sellerSession.profile));
            } catch {}
            if (sellerSession.profile.must_change_password) {
                pendingSellerSubTab = safeSubTab;
                forcePasswordChangeModalController.open(sellerSession.profile);
                return;
            }
            navigateToView('seller', { subTab: safeSubTab });
        } else {
            pendingSellerSubTab = safeSubTab;
            const userSession = await getCurrentUserSession();
            if (userSession?.profile) {
                appState.currentUser = userSession.profile;
                if (userSession.profile.role === 'amicale') {
                    navigateToView('amicale-dashboard');
                    return;
                }
                if (safeSubTab === 'add-product') {
                    showToast('Connectez ou activez votre compte vendeur pour publier un produit.', 'info');
                }
                navigateToView('profile');
            } else {
                promptBuyerAccountBeforeSellerLogin();
            }
        }
    }

    // Navigation de vue
    function navigateToView(viewName, params = {}) {
        // Ferme toute modale ouverte (panier, checkout, fiche produit) lors d'un changement de vue
        cartModalController?.close?.();
        checkoutModalController?.close?.();
        productDetailModalController?.close?.();
        if ((viewName === 'profile' || viewName === 'seller') && appState.currentUser?.role === 'amicale') {
            navigateToView('amicale-dashboard');
            return;
        }
        if (appState.currentView === 'housing' && viewName !== 'housing') {
            mainContentEl.querySelector('#amicales-housing-view')?.cleanup?.();
            document.getElementById('student-housing-modal')?.remove();
        }
        // Nettoyage du canal Realtime si on quitte l'espace vendeur ou admin
        if ((appState.currentView === 'seller' || appState.currentView === 'admin') && viewName !== appState.currentView && activeDashboardEl?.cleanup) {
            activeDashboardEl.cleanup();
            activeDashboardEl = null;
        }

        appState.currentView = viewName;
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Animation fluide de changement de vue (sauf seller et admin qui gèrent leurs propres barres et sidebars fixes)
        if (viewName !== 'seller' && viewName !== 'admin') {
            mainContentEl.classList.remove('view-transition-enter');
            void mainContentEl.offsetWidth;
            mainContentEl.classList.add('view-transition-enter');
        } else {
            mainContentEl.classList.remove('view-transition-enter');
        }

        if (bottomNavComponent) {
            bottomNavComponent.setActiveTab(viewName === 'shop' ? 'catalog' : viewName);
            bottomNavComponent.setHidden(viewName === 'admin' || viewName === 'seller');
        }

        let targetHash = viewName === 'catalog' ? '' : `#${viewName}`;
        if (viewName === 'shop' && params.sellerId) {
            targetHash = `#shop/${params.sellerId}`;
        } else if (viewName === 'seller') {
            const sub = params.subTab || 'dashboard';
            targetHash = sub === 'dashboard' ? '#seller' : `#seller/${sub === 'add-product' ? 'add' : sub}`;
        } else if (viewName === 'housing') {
            targetHash = '#logements';
        }
        if (window.location.hash !== targetHash) {
            history.replaceState(null, '', targetHash || window.location.pathname);
        }

        if (viewName === 'orders') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('orders');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(false);
            setOrdersSEO();
            renderOrdersView();
        } else if (viewName === 'seller') {
            mainContentEl.className = 'flex-1 w-full p-0 m-0 pb-0 flex flex-col';
            if (headerComponent.setMode) headerComponent.setMode('hidden');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.add('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(true);
            setSellerSEO();
            renderSellerView(params?.subTab || 'dashboard');
        } else if (viewName === 'admin') {
            mainContentEl.className = 'flex-1 w-full p-0 m-0 pb-0 flex flex-col';
            if (headerComponent.setMode) headerComponent.setMode('hidden');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.add('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(true);
            updateSEO({ title: 'Administration — Campus Market UIDT' });
            renderAdminView();
        } else if (viewName === 'shop') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(false);
            renderShopView(params.sellerId);
        } else if (viewName === 'profile') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(false);
            updateSEO({
                title: 'Mon Profil — Campus Market UIDT',
                description: 'Gérez votre profil étudiant acheteur, vos coordonnées de livraison et votre accès vendeur Campus Market.'
            });
            renderProfileView();
        } else if (viewName === 'about' || viewName === 'terms' || viewName === 'privacy') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(false);

            const titles = {
                about: 'À Propos de Campus Market — Marketplace Étudiante UIDT',
                terms: "Conditions Générales d'Utilisation (CGU) — Campus Market UIDT",
                privacy: 'Politique de Confidentialité & Données Personnelles — Campus Market UIDT',
            };
            const descs = {
                about: "Découvrez la 1ère marketplace des étudiants de l'Université Iba Der Thiam de Thiès : livraison en chambre, économie solidaire et proximité.",
                terms: "Consultez les règles officielles et conditions d'utilisation de Campus Market UIDT : intermédiation, paiements directs et produits interdits.",
                privacy: "Politique de confidentialité et protection des données personnelles à l'UIDT en conformité avec la loi sénégalaise CDP 2008-12.",
            };
            updateSEO({ title: titles[viewName], description: descs[viewName] });
            renderLegalPageView(viewName);
        } else if (viewName === 'leaderboard') {
            // Le classement est strictement réservé aux vendeurs
            if (!appState.currentSeller || (appState.currentSeller.role !== 'vendeur' && appState.currentSeller.role !== 'superadmin')) {
                navigateToView('seller', { subTab: 'leaderboard' });
                return;
            }
            navigateToView('seller', { subTab: 'leaderboard' });
            return;
        } else if (viewName === 'student-ad') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) {
                bottomNavComponent.setHidden(false);
                bottomNavComponent.setActiveTab('catalog');
            }
            updateSEO({
                title: 'Faire Passer une Annonce — Campus Market UIDT',
                description: 'Publiez votre affiche ou annonce sur le carrousel 16:9 de Campus Market pour 250 FCFA pendant 5 jours.'
            });
            renderStudentAdView();
        } else if (viewName === 'housing') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) {
                bottomNavComponent.setHidden(false);
                bottomNavComponent.setActiveTab('catalog');
            }
            updateSEO({
                title: 'Logements & Amicales UIDT — Campus Market',
                description: 'Maisons d’amicales, chambres et colocations près de l’UIDT Thiès.',
            });
            mainContentEl.querySelector('#amicales-housing-view')?.cleanup?.();
            mainContentEl.innerHTML = '';
            mainContentEl.appendChild(createAmicalesHousingView({
                currentUser: appState.currentUser,
                openSubmitModal: Boolean(params?.openSubmit),
                onBackToCatalog: () => navigateToView('catalog'),
                onOpenAmicaleSpace: () => navigateToView('amicale-dashboard'),
                onShowToast: showToast,
            }));
        } else if (viewName === 'events') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) {
                bottomNavComponent.setHidden(false);
                bottomNavComponent.setActiveTab('catalog');
            }
            updateSEO({
                title: 'Événements Campus UIDT — Campus Market',
                description: 'Tournois, conférences, sorties et soirées organisés par les amicales de l’UIDT Thiès.',
            });
            mainContentEl.innerHTML = '';
            mainContentEl.appendChild(createCampusEventsView({
                initialEventId: params?.eventId || null,
                currentUser: appState.currentUser,
                onBackToCatalog: () => navigateToView('catalog'),
                onOpenAmicaleSpace: () => navigateToView('amicale-dashboard'),
                onShowToast: showToast,
            }));
        } else if (viewName === 'donations') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) {
                bottomNavComponent.setHidden(false);
                bottomNavComponent.setActiveTab('catalog');
            }
            setDonationSEO(null);
            mainContentEl.innerHTML = `
                <section class="w-full max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 text-center flex flex-col items-center gap-4 animate-fade-in">
                    <div class="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-hand-holding-heart"></i>
                    </div>
                    <span class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-slate-800 text-white uppercase tracking-wider">
                        Bientôt disponible
                    </span>
                    <h1 class="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">
                        Dons & Solidarité Campus
                    </h1>
                    <p class="text-xs sm:text-sm text-slate-600 max-w-md leading-relaxed">
                        Nous finalisons cet espace avec les amicales de l'UIDT pour vous permettre de soutenir leurs caisses sociales et projets solidaires en toute transparence.
                    </p>
                    <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        <button type="button" id="donations-soon-back-btn" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer transition-colors">
                            Retour à l'accueil
                        </button>
                        <button type="button" id="donations-soon-events-btn" class="px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-extrabold cursor-pointer transition-colors">
                            Voir les Événements Campus
                        </button>
                    </div>
                </section>
            `;
            mainContentEl.querySelector('#donations-soon-back-btn')?.addEventListener('click', () => navigateToView('catalog'));
            mainContentEl.querySelector('#donations-soon-events-btn')?.addEventListener('click', () => navigateToView('events'));
        } else if (viewName === 'amicale-dashboard') {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.add('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) {
                bottomNavComponent.setHidden(false);
                bottomNavComponent.setActiveTab('amicale-dashboard');
            }
            updateSEO({
                title: 'Espace Amicale — Campus Market UIDT',
                description: 'Tableau de bord dédié aux amicales étudiantes de l’UIDT Thiès.',
            });
            mainContentEl.innerHTML = '';
            mainContentEl.appendChild(createAmicaleDashboard({
                profile: appState.currentUser,
                onAuthenticated: ({ profile }) => {
                    appState.currentUser = profile;
                    headerComponent?.updateSellerState?.(profile);
                    bottomNavComponent?.setSeller?.(profile);
                },
                onLoggedOut: () => {
                    appState.currentUser = null;
                    headerComponent?.updateSellerState?.(null);
                    bottomNavComponent?.setSeller?.(null);
                },
                onNavigate: (targetView) => navigateToView(targetView),
                onShowToast: showToast,
            }));
        } else if (viewName === 'partners') {
            navigateToView('catalog');
            setTimeout(() => {
                partnersSectionComponent?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }, 80);
            return;
        } else {
            mainContentEl.className = 'flex-1 w-full lg:ml-64 lg:w-[calc(100%-16rem)] px-4 sm:px-6 lg:px-8 xl:px-10 py-4 sm:py-5 pb-safe-content sm:pb-8 flex flex-col gap-6 view-transition-enter';
            if (headerComponent.setMode) headerComponent.setMode('catalog');
            categoryChipsComponent.classList.remove('hidden');
            footerEl.classList.remove('hidden');
            if (bottomNavComponent) bottomNavComponent.setHidden(false);
            setCatalogSEO(appState.currentCategory, appState.searchQuery);
            renderCatalogView();
            if (catalogNeedsRefresh) {
                catalogNeedsRefresh = false;
                reloadProducts();
            }
        }
    }

    // Rendu de la vitrine marchand publique
    function renderShopView(sellerId) {
        mainContentEl.innerHTML = '';
        const showcaseEl = createSellerShowcase({
            sellerId,
            onBackToCatalog: () => navigateToView('catalog'),
            onAddToCart: (product, qty = 1) => {
                cartStore.addToCart(product, qty);
                showToast(`Ajouté au panier : ${product.title} (x${qty})`, 'success');
            },
            onClickProduct: (product) => {
                productDetailModalController.open(product);
            },
            onShowToast: showToast,
        });
        mainContentEl.appendChild(showcaseEl);
    }

    // Rendu de la vue Commandes acheteur
    function renderOrdersView() {
        mainContentEl.innerHTML = '';
        const orderView = createOrderStatusView({
            onBackToCatalog: () => navigateToView('catalog'),
            onShowToast: showToast,
        });
        mainContentEl.appendChild(orderView);
    }

    // Rendu des pages institutionnelles et légales (À propos, CGU, Confidentialité)
    function renderLegalPageView(tabName) {
        mainContentEl.innerHTML = '';
        const legalEl = createLegalView({
            initialTab: tabName,
            onBackToCatalog: () => navigateToView('catalog'),
            onNavigate: (newTab) => {
                navigateToView(newTab);
            },
        });
        mainContentEl.appendChild(legalEl);
    }

    // Rendu de la vue Classement officiel (réservé aux vendeurs authentifiés)
    function renderLeaderboardView() {
        if (!appState.currentSeller || (appState.currentSeller.role !== 'vendeur' && appState.currentSeller.role !== 'superadmin')) {
            navigateToView('profile');
            return;
        }
        navigateToView('seller', { subTab: 'leaderboard' });
    }

    // Rendu de la vue de publication d'annonce étudiante
    function renderStudentAdView() {
        mainContentEl.innerHTML = '';
        const studentAdEl = createStudentAdView({
            onBackToCatalog: () => navigateToView('catalog'),
            onShowToast: showToast,
        });
        mainContentEl.appendChild(studentAdEl);
    }

    // Rendu de la page unifiée Profil & Paramètres (Acheteur, Visiteur ou Vendeur)
    async function renderProfileView() {
        let activeProfile = appState.currentUser;
        try {
            const sessionRes = await getCurrentUserSession();
            if (sessionRes?.profile) {
                activeProfile = sessionRes.profile;
                appState.currentUser = activeProfile;
                headerComponent?.updateSellerState?.(activeProfile);
                bottomNavComponent?.setSeller?.(activeProfile);
                if (activeProfile.role === 'vendeur' || activeProfile.role === 'superadmin') {
                    appState.currentSeller = activeProfile;
                }
            }
        } catch {}

        mainContentEl.innerHTML = '';
        const profileEl = createUserProfileView({
            profile: activeProfile,
            onOpenAuth: (tab = 'login') => {
                buyerAuthModalController.open({
                    tab,
                    message: 'Connectez-vous ou créez votre compte étudiant (@univ-thies.sn) pour accéder à votre profil.',
                    onSuccess: () => {
                        renderProfileView();
                    },
                });
            },
            onOpenSellerAuth: () => {
                openSellerFlow();
            },
            onProfileUpdated: (updatedProfile) => {
                appState.currentUser = updatedProfile;
                headerComponent?.updateSellerState?.(updatedProfile);
                bottomNavComponent?.setSeller?.(updatedProfile);
                if (updatedProfile?.role === 'vendeur' || updatedProfile?.role === 'superadmin') {
                    appState.currentSeller = updatedProfile;
                }
            },
            onOpenSellerDashboard: (sellerProfile) => {
                if (sellerProfile) {
                    appState.currentSeller = sellerProfile;
                }
                navigateToView('seller');
            },
            onLoggedOut: () => {
                appState.currentUser = null;
                appState.currentSeller = null;
                headerComponent?.updateSellerState?.(null);
                bottomNavComponent?.setSeller?.(null);
            },
            onBackToCatalog: () => navigateToView('catalog'),
            onShowToast: showToast,
        });
        mainContentEl.appendChild(profileEl);
    }

    // Rendu de l'Espace Vendeur
    async function renderSellerView(subTab = 'dashboard') {
        const targetTab = subTab || 'dashboard';

        // 1. Si le tableau de bord est déjà actif dans le DOM, basculer simplement d'onglet
        if (activeDashboardEl && mainContentEl.contains(activeDashboardEl) && typeof activeDashboardEl.setTab === 'function') {
            activeDashboardEl.setTab(targetTab);
            return;
        }

        // 2. Si le profil n'est pas encore en mémoire, afficher un écran d'attente
        if (!appState.currentSeller) {
            mainContentEl.innerHTML = `
                <div class="flex flex-col items-center justify-center py-24 gap-3 text-slate-500 animate-pulse">
                    <i class="fa-solid fa-circle-notch fa-spin text-3xl text-primary"></i>
                    <p class="text-xs font-semibold">Accès à votre Espace Vendeur...</p>
                </div>
            `;
        }

        try {
            const sellerSession = await getCurrentSeller();
            if (sellerSession && sellerSession.profile && (sellerSession.profile.role === 'vendeur' || sellerSession.profile.role === 'superadmin')) {
                appState.currentSeller = sellerSession.profile;
                headerComponent?.updateSellerState?.(sellerSession.profile);
                bottomNavComponent?.setSeller?.(sellerSession.profile);
                try {
                    localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(sellerSession.profile));
                } catch {}
            } else if (!sellerSession) {
                // Session Supabase absente ou révoquée
                appState.currentSeller = null;
                headerComponent?.updateSellerState?.(null);
                bottomNavComponent?.setSeller?.(null);
                try {
                    localStorage.removeItem(LOCAL_SELLER_KEY);
                } catch {}
            }
        } catch (err) {
            console.warn('[Main] Erreur getCurrentSeller lors du rendu vendeur:', err);
        }

        // 3. Si aucune session vendeur n'est active, passer par le Profil Acheteur
        if (!appState.currentSeller) {
            mainContentEl.innerHTML = '';
            navigateToView('profile');
            return;
        }

        // Si le mot de passe doit obligatoirement être changé, bloquer l'accès au tableau de bord
        if (appState.currentSeller.must_change_password) {
            mainContentEl.innerHTML = '';
            forcePasswordChangeModalController.open(appState.currentSeller);
            navigateToView('catalog');
            return;
        }

        // 4. Montage du tableau de bord vendeur
        mainContentEl.innerHTML = `
            <div class="flex flex-col items-center justify-center py-24 gap-3 text-slate-500 animate-pulse">
                <i class="fa-solid fa-circle-notch fa-spin text-3xl text-primary"></i>
                <p class="text-xs font-semibold">Chargement de votre Espace Vendeur...</p>
            </div>
        `;
        const { createSellerDashboard } = await import('./components/seller/SellerDashboard.js');
        mainContentEl.innerHTML = '';
        activeDashboardEl = createSellerDashboard({
            seller: appState.currentSeller,
            initialTab: targetTab,
            onBackToCatalog: () => navigateToView('catalog'),
            onTabChange: (newSubTab) => {
                const subHash = newSubTab === 'dashboard' ? '#seller' : `#seller/${newSubTab}`;
                if (window.location.hash !== subHash) {
                    history.replaceState(null, '', subHash);
                }
            },
            onOpenProfile: () => {
                if (activeDashboardEl && typeof activeDashboardEl.setTab === 'function') {
                    activeDashboardEl.setTab('profile');
                }
            },
            onProfileUpdated: (updatedProfile) => {
                appState.currentSeller = updatedProfile;
                headerComponent?.updateSellerState?.(updatedProfile);
                bottomNavComponent?.setSeller?.(updatedProfile);
                try {
                    localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(updatedProfile));
                } catch {}
            },
            onOpenAdminDashboard: () => {
                navigateToView('admin');
            },
            onLogout: () => {
                appState.currentSeller = null;
                headerComponent?.updateSellerState?.(null);
                bottomNavComponent?.setSeller?.(null);
                try {
                    localStorage.removeItem(LOCAL_SELLER_KEY);
                } catch {}
                navigateToView('catalog');
            },
            onShowToast: showToast,
        });

        mainContentEl.appendChild(activeDashboardEl);
    }

    // Rendu de l'Administration UIDT (accessible exclusivement via /#admin)
    async function renderAdminView() {
        mainContentEl.innerHTML = `
            <div class="flex flex-col items-center justify-center py-24 gap-3 text-slate-500 animate-pulse">
                <i class="fa-solid fa-shield-halved fa-spin text-3xl text-primary"></i>
                <p class="text-xs font-semibold">Accès sécurisé au Portail SuperAdmin...</p>
            </div>
        `;
        const { createSuperAdminDashboard } = await import('./components/admin/SuperAdminDashboard.js');
        mainContentEl.innerHTML = '';
        const adminDashboard = createSuperAdminDashboard({
            admin: appState.currentSeller?.role === 'superadmin' ? appState.currentSeller : null,
            onExit: () => {
                if (window.location.hash.toLowerCase() === '#admin') {
                    history.replaceState(null, '', window.location.pathname);
                }
                navigateToView('catalog');
            },
            onBackToCatalog: () => {
                navigateToView('catalog');
            },
            onOpenSellerDashboard: async (adminSellerProfile) => {
                if (adminSellerProfile) {
                    appState.currentSeller = adminSellerProfile;
                    headerComponent?.updateSellerState?.(adminSellerProfile);
                    bottomNavComponent?.setSeller?.(adminSellerProfile);
                    try {
                        localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(adminSellerProfile));
                    } catch {}
                }
                navigateToView('seller');
            },
            onShowToast: showToast,
        });
        activeDashboardEl = adminDashboard;
        mainContentEl.appendChild(adminDashboard);
    }

    // Rendu du catalogue et Top Shops
    function renderCatalogView() {
        mainContentEl.innerHTML = '';

        // 1. Barre compacte Services Campus (1 ligne) + Carrousel 16:9 compact des partenaires
        if (!appState.searchQuery && appState.currentCategory === 'all') {
            mainContentEl.appendChild(quickActionsGridComponent);
            mainContentEl.appendChild(sponsoredAnnouncementsComponent);
            mainContentEl.appendChild(announcementCarouselComponent);
        }

        // Préparation de la section Top Shops (affichée après les premiers produits pour ne pas masquer les offres au premier regard)
        let topShopsSection = null;
        if (appState.topShops.length > 0 && !appState.searchQuery) {
            topShopsSection = document.createElement('section');
            topShopsSection.className = 'flex flex-col gap-3';
            topShopsSection.innerHTML = `
                <div class="flex items-center justify-between">
                    <h2 class="font-heading font-extrabold text-base text-slate-900 flex items-center gap-1.5">
                        <i class="fa-solid fa-trophy text-accent text-sm"></i>
                        Top Shops du Campus
                    </h2>
                </div>
                <div class="flex items-center gap-3 overflow-x-auto no-scrollbar py-1" style="scrollbar-width: none;">
                    ${appState.topShops.map((shop) => {
                        const displayName = shop.shop_name || `${shop.prenom || ''} ${shop.nom || ''}`.trim() || 'Boutique UIDT';
                        const sellerFullName = `${shop.prenom || ''} ${shop.nom || ''}`.trim();
                        const initial = ((shop.shop_name?.[0] || shop.prenom?.[0] || 'V') + (shop.nom?.[0] || '')).toUpperCase();
                        const ratingDisplay = shop.reviewCount > 0 && shop.avgRating > 0 ? shop.avgRating.toFixed(1) : '—';
                        const reviewsDisplay = shop.reviewCount > 0 ? `${shop.reviewCount} avis` : 'Nouveau';

                        return `
                        <div 
                            data-shop-id="${shop.id}" 
                            title="Visiter ${escapeHTML(displayName)}"
                            class="flex-shrink-0 bg-white border border-slate-200/80 hover:border-primary/50 rounded-2xl p-3 flex items-center gap-3 shadow-card hover:shadow-card-hover transition-all min-w-[210px] cursor-pointer active:scale-95 group"
                        >
                            <div class="w-11 h-11 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white font-heading font-extrabold flex items-center justify-center text-sm shadow-sm transition-colors shrink-0">
                                ${initial}
                            </div>
                            <div class="flex flex-col min-w-0 flex-1">
                                <span class="font-heading font-bold text-slate-900 group-hover:text-primary transition-colors text-xs truncate leading-tight">
                                    ${escapeHTML(displayName)}
                                </span>
                                <span class="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                                    ${escapeHTML(sellerFullName || 'Vendeur certifié')}
                                </span>
                                <div class="flex items-center gap-1.5 mt-1 text-[11px] text-amber-500 font-bold">
                                    <div class="flex items-center gap-1">
                                        <i class="fa-solid fa-star text-[10px]"></i>
                                        <span>${ratingDisplay}</span>
                                    </div>
                                    <span class="text-slate-400 font-normal text-[10px]">(${reviewsDisplay})</span>
                                    ${shop.deliveredOrders > 0 ? `
                                        <span class="text-slate-300">•</span>
                                        <span class="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5" title="${shop.deliveredOrders} commande(s) livrée(s)">
                                            <i class="fa-solid fa-truck-fast text-[9px]"></i>
                                            ${shop.deliveredOrders}
                                        </span>
                                    ` : (shop.activeProducts > 0 ? `
                                        <span class="text-slate-300">•</span>
                                        <span class="text-[10px] text-slate-500 font-medium" title="${shop.activeProducts} article(s) disponible(s)">
                                            ${shop.activeProducts} art.
                                        </span>
                                    ` : '')}
                                </div>
                            </div>
                        </div>
                        `;
                    }).join('')}
                </div>
            `;

            topShopsSection.querySelectorAll('[data-shop-id]').forEach((shopCard) => {
                shopCard.addEventListener('click', () => {
                    const id = shopCard.dataset.shopId;
                    if (id) navigateToView('shop', { sellerId: id });
                });
            });
        }

        // Filtrage & tri côté client (En stock, Favoris, Tri prix)
        const baseProducts = Array.isArray(appState.products) ? appState.products : [];
        const favCount = favoritesStore.getCount();

        const displayedProducts = baseProducts
            .filter((p) => {
                if (appState.inStockOnly && isProductUnavailable(p)) return false;
                if (appState.favoritesOnly && !favoritesStore.isFavorite(p.id)) return false;
                return true;
            })
            .slice();

        if (appState.sortBy === 'price-asc') {
            displayedProducts.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
        } else if (appState.sortBy === 'price-desc') {
            displayedProducts.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
        }

        const canGroupByCategory = !appState.searchQuery && appState.currentCategory === 'all' && appState.sortBy === 'default' && !appState.favoritesOnly;
        const showGroupedView = canGroupByCategory && appState.catalogLayout === 'grouped';

        // 3. Section Titre des offres + contrôles rapides (Rayons/Grille, En stock, Favoris, Tri)
        const productsHeaderSection = document.createElement('div');
        productsHeaderSection.className = 'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5';
        productsHeaderSection.innerHTML = `
            <div>
                <h2 class="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">
                    ${appState.favoritesOnly ? 'Mes favoris' : (appState.searchQuery ? `Résultats pour "${escapeHTML(appState.searchQuery)}"` : (showGroupedView ? 'Explorer par catégorie' : 'Offres disponibles'))}
                </h2>
                <p class="text-xs text-slate-500 mt-0.5">
                    ${appState.isLoading ? 'Recherche des offres...' : `${displayedProducts.length} article${displayedProducts.length > 1 ? 's' : ''} affiché${displayedProducts.length > 1 ? 's' : ''}`}
                </p>
            </div>
            ${!appState.isLoading && baseProducts.length > 0 ? `
                <div class="flex items-center gap-2 flex-wrap">
                    ${canGroupByCategory ? `
                        <div class="inline-flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/80" role="group" aria-label="Mode d'affichage du catalogue">
                            <button
                                type="button"
                                id="btn-layout-grouped"
                                aria-pressed="${showGroupedView ? 'true' : 'false'}"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer min-h-[30px] ${
                                    showGroupedView
                                        ? 'bg-white text-primary shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }"
                            >
                                <i class="fa-solid fa-layer-group text-[10px]"></i>
                                <span>Rayons</span>
                            </button>
                            <button
                                type="button"
                                id="btn-layout-grid"
                                aria-pressed="${!showGroupedView ? 'true' : 'false'}"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer min-h-[30px] ${
                                    !showGroupedView
                                        ? 'bg-white text-primary shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                }"
                            >
                                <i class="fa-solid fa-grip text-[10px]"></i>
                                <span>Grille</span>
                            </button>
                        </div>
                    ` : ''}
                    <button
                        type="button"
                        id="btn-filter-favorites"
                        aria-pressed="${appState.favoritesOnly ? 'true' : 'false'}"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 min-h-[36px] ${
                            appState.favoritesOnly
                                ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200/80 hover:border-rose-300 hover:text-rose-600'
                        }"
                    >
                        <i class="${appState.favoritesOnly ? 'fa-solid' : 'fa-regular'} fa-heart text-[11px]"></i>
                        <span>Favoris${favCount > 0 ? ` (${favCount})` : ''}</span>
                    </button>
                    <button
                        type="button"
                        id="btn-filter-in-stock"
                        aria-pressed="${appState.inStockOnly ? 'true' : 'false'}"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer active:scale-95 min-h-[36px] ${
                            appState.inStockOnly
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200/80 hover:border-emerald-300 hover:text-emerald-700'
                        }"
                    >
                        <i class="fa-solid ${appState.inStockOnly ? 'fa-circle-check' : 'fa-boxes-stacked'} text-[11px]"></i>
                        <span>En stock</span>
                    </button>
                    <label class="inline-flex items-center gap-1.5 bg-white border border-slate-200/80 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 min-h-[36px]">
                        <i class="fa-solid fa-arrow-up-wide-short text-slate-400 text-[11px]"></i>
                        <select id="catalog-sort-select" aria-label="Trier les offres" class="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1">
                            <option value="default" ${appState.sortBy === 'default' ? 'selected' : ''}>Pertinence</option>
                            <option value="price-asc" ${appState.sortBy === 'price-asc' ? 'selected' : ''}>Prix croissant</option>
                            <option value="price-desc" ${appState.sortBy === 'price-desc' ? 'selected' : ''}>Prix décroissant</option>
                        </select>
                    </label>
                </div>
            ` : ''}
        `;
        productsHeaderSection.querySelector('#btn-layout-grouped')?.addEventListener('click', () => {
            if (appState.catalogLayout !== 'grouped') {
                appState.catalogLayout = 'grouped';
                renderCatalogView();
            }
        });
        productsHeaderSection.querySelector('#btn-layout-grid')?.addEventListener('click', () => {
            if (appState.catalogLayout !== 'grid') {
                appState.catalogLayout = 'grid';
                renderCatalogView();
            }
        });
        productsHeaderSection.querySelector('#btn-filter-favorites')?.addEventListener('click', () => {
            appState.favoritesOnly = !appState.favoritesOnly;
            renderCatalogView();
        });
        productsHeaderSection.querySelector('#btn-filter-in-stock')?.addEventListener('click', () => {
            appState.inStockOnly = !appState.inStockOnly;
            renderCatalogView();
        });
        productsHeaderSection.querySelector('#catalog-sort-select')?.addEventListener('change', (e) => {
            appState.sortBy = e.target.value || 'default';
            renderCatalogView();
        });
        mainContentEl.appendChild(productsHeaderSection);

        // État de chargement (Squelettes Shimmer modernes)
        if (appState.isLoading) {
            const skeletonGrid = document.createElement('div');
            skeletonGrid.id = 'catalog-loading-skeleton';
            skeletonGrid.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 w-full';
            skeletonGrid.innerHTML = Array(12).fill(0).map(() => `
                <div class="bg-white rounded-3xl border border-slate-200/70 p-3.5 flex flex-col gap-3 shadow-card overflow-hidden">
                    <div class="w-full aspect-square shimmer-placeholder rounded-2xl"></div>
                    <div class="h-3.5 shimmer-placeholder rounded-md w-3/4"></div>
                    <div class="h-4 shimmer-placeholder rounded-md w-1/2 mt-auto"></div>
                </div>
            `).join('');
            mainContentEl.appendChild(skeletonGrid);
            return;
        }

        // Empty state si aucun produit
        if (displayedProducts.length === 0) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'flex flex-col items-center justify-center text-center py-16 px-4 bg-white rounded-2xl border border-dashed border-slate-300 my-4';
            emptyEl.innerHTML = `
                <div class="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center text-2xl mb-3">
                    <i class="fa-solid ${appState.favoritesOnly ? 'fa-heart' : (appState.searchQuery || appState.inStockOnly ? 'fa-magnifying-glass' : 'fa-wifi')}"></i>
                </div>
                <h3 class="font-heading font-bold text-slate-800 text-lg mb-1">
                    ${appState.favoritesOnly && baseProducts.length > 0
                        ? 'Aucun article en favori pour le moment'
                        : appState.inStockOnly && baseProducts.length > 0
                        ? 'Aucun article en stock dans cette sélection'
                        : appState.searchQuery ? 'Aucun produit trouvé' : 'Aucun produit disponible pour le moment (mode hors-ligne)'}
                </h3>
                <p class="text-sm text-slate-500 max-w-sm mb-5">
                    ${appState.favoritesOnly && baseProducts.length > 0
                        ? 'Cliquez sur le cœur d’un article pour le retrouver rapidement ici.'
                        : appState.inStockOnly && baseProducts.length > 0
                        ? 'Désactivez le filtre "En stock" pour voir toutes les offres (y compris boutiques temporairement fermées ou en rupture).'
                        : appState.searchQuery 
                            ? `Aucun article ne correspond à votre recherche "${escapeHTML(appState.searchQuery)}". Essayez un autre mot-clé ou changez de catégorie.`
                            : `Aucune offre n'a pu être chargée depuis le réseau et le cache local est vide. Vérifiez votre connexion internet.`}
                </p>
                <button id="btn-reset-filters" class="px-5 py-2.5 bg-primary text-white hover:bg-primary-dark font-semibold text-xs rounded-full transition-all min-h-[44px]">
                    ${appState.favoritesOnly || appState.inStockOnly || appState.searchQuery || appState.currentCategory !== 'all' ? 'Afficher toutes les offres' : 'Rafraîchir les offres'}
                </button>
            `;
            emptyEl.querySelector('#btn-reset-filters')?.addEventListener('click', async () => {
                appState.searchQuery = '';
                appState.currentCategory = 'all';
                appState.inStockOnly = false;
                appState.favoritesOnly = false;
                appState.sortBy = 'default';
                if (categoryChipsComponent?.setActiveCategory) {
                    categoryChipsComponent.setActiveCategory('all');
                }
                const searchInput = document.getElementById('header-search-input');
                if (searchInput) searchInput.value = '';
                await reloadProducts();
            });
            mainContentEl.appendChild(emptyEl);
            if (!appState.searchQuery && appState.currentCategory === 'all') {
                mainContentEl.appendChild(partnersSectionComponent);
            }
            return;
        }

        // Fonction d'instanciation réutilisable de carte produit
        const buildProductCard = (product) => createProductCard({
            product,
            onAddToCart: (prod) => {
                cartStore.addToCart(prod, 1);
                showToast(`Ajouté au panier : ${prod.title}`, 'success');
            },
            onClickCard: (prod) => {
                productDetailModalController.open(prod);
            },
            onOpenSeller: (seller) => {
                if (seller?.id) {
                    navigateToView('shop', { sellerId: seller.id });
                }
            },
        });

        // 4. Affichage par rayons / catégories (façon Amazon & Jumia) ou grille classique
        const shouldShowPartners = !appState.searchQuery && appState.currentCategory === 'all';
        const INLINE_PARTNERS_INDEX = 6; // Après 6 produits en mode grille

        if (showGroupedView) {
            // Rayon vedette « Promos & Bons plans » en tête (produits promus ou en réduction, disponibles)
            const nowMs = Date.now();
            const promoDeals = displayedProducts.filter((p) => {
                if (isProductUnavailable(p)) return false;
                const isPromoted = Boolean(p.is_promoted && (!p.promoted_until || new Date(p.promoted_until).getTime() > nowMs));
                const hasDiscount = Boolean(p.old_price && Number(p.old_price) > Number(p.price));
                return isPromoted || hasDiscount;
            });

            if (promoDeals.length > 0) {
                const dealsShelfEl = document.createElement('section');
                dealsShelfEl.className = 'flex flex-col gap-3 bg-amber-50/70 rounded-2xl border border-amber-200/80 p-3.5 sm:p-4';
                dealsShelfEl.setAttribute('data-category-shelf', 'promos');
                dealsShelfEl.innerHTML = `
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center text-xs shrink-0">
                                <i class="fa-solid fa-tag"></i>
                            </span>
                            <div class="min-w-0">
                                <h3 class="font-heading font-extrabold text-base text-slate-900 truncate leading-tight tracking-tight">
                                    Promos &amp; bons plans
                                </h3>
                                <span class="text-xs text-amber-900/80 font-medium">
                                    ${promoDeals.length} offre${promoDeals.length > 1 ? 's' : ''} en vedette sur le campus
                                </span>
                            </div>
                        </div>
                    </div>
                    <div class="shelf-track flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory lg:grid lg:grid-cols-5 xl:grid-cols-6 lg:gap-3.5 lg:overflow-visible" style="scrollbar-width: none; -ms-overflow-style: none;"></div>
                `;
                const dealsTrackEl = dealsShelfEl.querySelector('.shelf-track');
                promoDeals.slice(0, 6).forEach((product) => {
                    const card = buildProductCard(product);
                    card.classList.add('w-[170px]', 'sm:w-[190px]', 'shrink-0', 'snap-start', 'lg:w-auto', 'lg:shrink');
                    dealsTrackEl.appendChild(card);
                });
                mainContentEl.appendChild(dealsShelfEl);
            }

            const categorySections = groupProductsByCategory(displayedProducts);
            const MAX_SHELF_ITEMS = 6;

            categorySections.forEach((section, idx) => {
                const shelfEl = document.createElement('section');
                shelfEl.className = `flex flex-col gap-3 ${idx > 0 ? 'pt-5 border-t border-slate-200/70' : 'pt-1'}`;
                shelfEl.setAttribute('data-category-shelf', section.id);

                const extraCount = Math.max(0, section.products.length - MAX_SHELF_ITEMS);
                shelfEl.innerHTML = `
                    <div class="flex items-baseline justify-between gap-3">
                        <div class="flex items-center gap-2 min-w-0">
                            <i class="fa-solid ${escapeHTML(section.icon || 'fa-box')} text-primary text-sm shrink-0"></i>
                            <h3 class="font-heading font-extrabold text-base sm:text-lg text-slate-900 truncate tracking-tight">
                                ${escapeHTML(section.label)}
                            </h3>
                            <span class="text-xs text-slate-500 font-medium shrink-0">
                                ${section.products.length}
                            </span>
                        </div>
                        <button
                            type="button"
                            data-see-all-category="${escapeHTML(section.id)}"
                            class="shrink-0 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer min-h-[36px]"
                        >
                            <span>${extraCount > 0 ? `Voir tout (${section.products.length})` : 'Voir tout'}</span>
                            <i class="fa-solid fa-chevron-right text-[10px]"></i>
                        </button>
                    </div>
                    <div class="shelf-track flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory lg:grid lg:grid-cols-5 xl:grid-cols-6 lg:gap-3.5 lg:overflow-visible" style="scrollbar-width: none; -ms-overflow-style: none;"></div>
                `;

                const trackEl = shelfEl.querySelector('.shelf-track');
                section.products.slice(0, MAX_SHELF_ITEMS).forEach((product) => {
                    const card = buildProductCard(product);
                    card.classList.add('w-[170px]', 'sm:w-[190px]', 'shrink-0', 'snap-start', 'lg:w-auto', 'lg:shrink');
                    trackEl.appendChild(card);
                });

                shelfEl.querySelector('[data-see-all-category]')?.addEventListener('click', async () => {
                    appState.currentCategory = section.id;
                    if (categoryChipsComponent?.setActiveCategory) {
                        categoryChipsComponent.setActiveCategory(section.id);
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    await reloadProducts();
                });

                mainContentEl.appendChild(shelfEl);

                // Insère partenaires défilants + Top Shops après les 2 premiers rayons
                if (idx === 1 || (categorySections.length === 1 && idx === 0)) {
                    mainContentEl.appendChild(partnersTickerComponent);
                    if (topShopsSection) {
                        mainContentEl.appendChild(topShopsSection);
                    }
                }
            });

            if (categorySections.length === 0 && topShopsSection) {
                mainContentEl.appendChild(topShopsSection);
            }
            mainContentEl.appendChild(partnersSectionComponent);
        } else if (shouldShowPartners && displayedProducts.length > INLINE_PARTNERS_INDEX) {
            // 1ère grille : Les premières rangées de produits
            const firstGridEl = document.createElement('div');
            firstGridEl.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 w-full';
            displayedProducts.slice(0, INLINE_PARTNERS_INDEX).forEach((product) => {
                firstGridEl.appendChild(buildProductCard(product));
            });
            mainContentEl.appendChild(firstGridEl);

            // EN HAUT : Bande défilante partenaires + Top Shops du Campus (après la 1re vague de produits)
            mainContentEl.appendChild(partnersTickerComponent);
            if (topShopsSection) {
                mainContentEl.appendChild(topShopsSection);
            }

            // 2ème grille : Reste des produits du catalogue
            const secondGridEl = document.createElement('div');
            secondGridEl.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 w-full';
            displayedProducts.slice(INLINE_PARTNERS_INDEX).forEach((product) => {
                secondGridEl.appendChild(buildProductCard(product));
            });
            mainContentEl.appendChild(secondGridEl);

            // TOUT EN BAS : Le bloc complet des Partenaires répété (avec en-tête officiel, bouton WhatsApp et bandeau d'appel)
            mainContentEl.appendChild(partnersSectionComponent);
        } else {
            // Grille standard (en cas de recherche, de catégorie filtrée ou de catalogue court <= 6 articles)
            const gridEl = document.createElement('div');
            gridEl.className = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 sm:gap-4 w-full';
            displayedProducts.forEach((product) => {
                gridEl.appendChild(buildProductCard(product));
            });
            mainContentEl.appendChild(gridEl);

            // Si catalogue affiché sans recherche ni filtre, afficher Top Shops + le bloc complet tout en bas
            if (topShopsSection) {
                mainContentEl.appendChild(topShopsSection);
            }
            if (shouldShowPartners) {
                mainContentEl.appendChild(partnersSectionComponent);
            }
        }
    }

    /**
     * Masque impérativement tout loader/squelette restant dans le DOM.
     */
    function hideLoading() {
        appState.isLoading = false;
        const skeleton = document.getElementById('catalog-loading-skeleton');
        if (skeleton) skeleton.remove();
    }

    function updateCategoryCounters(items) {
        if (!categoryChipsComponent?.setCategoryCounts) return;
        const source = (appState.allProducts && appState.allProducts.length > 0)
            ? appState.allProducts
            : (items || []);
        if (!source || source.length === 0) return;
        const counts = { all: source.length };
        source.forEach((p) => {
            if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
        });
        categoryChipsComponent.setCategoryCounts(counts);
    }

    // Chargement dynamique des données
    async function reloadProducts() {
        appState.isLoading = true;
        renderCatalogView();

        try {
            if (appState.searchQuery) {
                appState.products = await searchProducts(
                    appState.searchQuery,
                    appState.currentCategory
                );
            } else {
                const fetched = await fetchActiveProducts({
                    category: appState.currentCategory,
                });
                if (fetched && fetched.length > 0) {
                    appState.products = fetched;
                    if (appState.currentCategory === 'all') {
                        appState.allProducts = fetched;
                    }
                } else if (!appState.products || appState.products.length === 0) {
                    appState.products = [];
                }
            }
        } catch (err) {
            console.error('[Main] Erreur chargement produits:', err);
        } finally {
            hideLoading();
            renderCatalogView();
            updateCategoryCounters(appState.products);
            if (appState.currentView === 'catalog') {
                setCatalogSEO(appState.currentCategory, appState.searchQuery);
            }
        }
    }

    // Gestion du deep-linking vers un produit spécifique
    async function handleProductDeepLink(productId) {
        if (!productId) return;
        let prod = appState.products.find((p) => String(p.id) === String(productId));
        if (!prod) {
            prod = await fetchProductById(productId);
        }
        if (prod) {
            productDetailModalController.open(prod);
        } else {
            showToast('Article introuvable ou plus disponible.', 'warning');
        }
    }

    // Détection du retour de paiement SasPay (?payment=success&session_id=... ou #seller?payment=success&session_id=...)
    async function checkPaymentReturnFlow() {
        const urlParams = new URLSearchParams(window.location.search);
        let payment = urlParams.get('payment');
        let sessionId = urlParams.get('session_id');
        let plan = urlParams.get('plan');
        let operator = urlParams.get('op') || urlParams.get('operator');

        const rawHash = window.location.hash || '';
        const qIndex = rawHash.indexOf('?');
        if (qIndex !== -1) {
            const hashParams = new URLSearchParams(rawHash.slice(qIndex + 1));
            if (!payment) payment = hashParams.get('payment');
            if (!sessionId) sessionId = hashParams.get('session_id');
            if (!plan) plan = hashParams.get('plan');
            if (!operator) operator = hashParams.get('op') || hashParams.get('operator');
        }

        if (payment === 'success' || (sessionId && payment !== 'cancelled')) {
            const planLabel = (plan === 'pro' || plan === 'business') ? 'Pack Business (2 000 FCFA)' : 'Pack Pro (1 000 FCFA)';
            showToast(`⏳ Enregistrement et vérification de votre adhésion / abonnement (${planLabel})...`, 'info');

            let verified = false;
            try {
                if (sessionId && !sessionId.startsWith('saspay_link_')) {
                    const res = await confirmSubscriptionPayment({ sessionId, plan, operator });
                    if (res?.success) {
                        verified = true;
                        showToast('🎉 Félicitations ! Votre abonnement 30 jours est validé et actif !', 'success');
                        if (res.profile) {
                            appState.currentSeller = res.profile;
                            headerComponent?.updateSellerState?.(res.profile);
                            bottomNavComponent?.setSeller?.(res.profile);
                            try {
                                localStorage.setItem(LOCAL_SELLER_KEY, JSON.stringify(res.profile));
                            } catch {}
                        }
                    }
                }
            } catch (err) {
                console.warn('[PaymentReturn] Vérification automatique directe:', err?.message || err);
            }

            // Si non validé immédiatement par l'API (ex: délai passerelle Mobile Money), inscrire systématiquement la demande en attente
            if (!verified) {
                try {
                    await registerPendingSubscriptionReturn({
                        sellerId: appState.currentSeller?.id,
                        plan: plan || 'starter',
                        operator: operator || 'wave',
                        sessionId,
                    });
                    showToast(
                        `🔔 Votre demande pour le ${planLabel} a bien été enregistrée et transmise aux administrateurs. Votre compte sera activé dès confirmation !`,
                        'success'
                    );
                } catch (regErr) {
                    console.warn('[PaymentReturn] Erreur enregistrement attente:', regErr);
                }
            }

            const cleanHash = rawHash.startsWith('#seller') ? '#seller' : (rawHash.split('?')[0] || '');
            history.replaceState(null, '', cleanHash || window.location.pathname);
        } else if (payment === 'cancelled') {
            showToast('Paiement annulé. Vous pouvez réessayer quand vous le souhaitez.', 'info');
            const cleanHash = rawHash.startsWith('#seller') ? '#seller' : (rawHash.split('?')[0] || '');
            history.replaceState(null, '', cleanHash || window.location.pathname);
        }
    }

    // Gestion unifiée de la navigation selon l'URL (hash & paramètres de requête)
    function handleCurrentRoute() {
        const route = resolveRoute(window.location.hash, window.location.search);
        if (route.view === 'seller') {
            checkPaymentReturnFlow();
            navigateToView('seller', route.params);
        } else if (route.view === 'product') {
            if (appState.currentView !== 'catalog') {
                navigateToView('catalog');
            }
            handleProductDeepLink(route.params.productId);
        } else {
            navigateToView(route.view, route.params);
            if (route.params?.partnerId) {
                partnersSectionComponent?.openPartnerModal?.(route.params.partnerId);
            }
        }
    }

    // Écoute des changements de fragment d'URL pour navigation directe
    window.addEventListener('hashchange', () => {
        handleCurrentRoute();
    });

    // Rendu immédiat selon l'URL courante
    checkPaymentReturnFlow();
    handleCurrentRoute();

    // Capture d'un éventuel lien de parrainage ambassadeur (?amb=CODE)
    try {
        const ambRefParam = normalizeAmbassadorCode(new URLSearchParams(window.location.search).get('amb') || '');
        if (ambRefParam) {
            sessionStorage.setItem('campus_market_amb_ref', ambRefParam);
            if (!appState.currentUser) {
                buyerAuthModalController.open({
                    tab: 'register',
                    message: 'Vous avez été invité par un ambassadeur Campus Market ! Créez votre compte étudiant (@univ-thies.sn) avec son code déjà pré-rempli.',
                });
            }
        }
    } catch {}

    // Chargement asynchrone progressif des offres & boutiques (découplé pour résilience mobile)
    try {
        const products = await fetchActiveProducts({ category: 'all' });
        if (products && products.length > 0) {
            appState.products = products;
            appState.allProducts = products;
            updateCategoryCounters(appState.products);
            hideLoading();
            if (appState.currentView === 'catalog') {
                renderCatalogView();
            }
        }
    } catch (err) {
        console.warn('[Main] Erreur chargement initial produits:', err);
    }

    try {
        const topShops = await fetchTopShops(appState.products);
        if (topShops && topShops.length > 0) {
            appState.topShops = topShops;
            if (appState.currentView === 'catalog') {
                renderCatalogView();
            }
        }
    } catch (err) {
        console.warn('[Main] Erreur chargement Top Shops:', err);
    } finally {
        hideLoading();
        if (appState.currentView === 'catalog') {
            renderCatalogView();
        }
    }
}

// Initialisation Vercel Web Analytics & compteur de visites journalier (non-bloquant)
if (typeof window !== 'undefined') {
    inject();
    try {
        if (!sessionStorage.getItem('cm_session_visited')) {
            sessionStorage.setItem('cm_session_visited', '1');
            const todayDakar = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Africa/Dakar',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(new Date());
            const isUniqueToday = localStorage.getItem('cm_last_visit_date') !== todayDakar;
            if (isUniqueToday) {
                localStorage.setItem('cm_last_visit_date', todayDakar);
            }
            supabase.rpc('record_site_visit', { p_is_unique_today: isUniqueToday }).catch(() => {});
        }
    } catch {}
}

// Lancement au chargement du DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

// Enregistrement PWA Service Worker et invite d'installation
// Initialisation précoce de l'écouteur d'installation PWA (évite de rater beforeinstallprompt)
initPwaInstallPrompt();

if (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
) {
    const registerServiceWorker = () => {
        let isRefreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
                if (!isRefreshing) {
                    isRefreshing = true;
                    window.location.reload();
                }
        });

        navigator.serviceWorker
            .register('/sw.js')
            .then((reg) => {
                // Auto-actualisation automatique dès qu'une mise à jour est détectée
                reg.addEventListener('updatefound', () => {
                    const newWorker = reg.installing;
                    if (newWorker) {
                        newWorker.addEventListener('statechange', () => {
                            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                window.location.reload();
                            }
                        });
                    }
                });
            })
            .catch((err) => console.warn('[SW] Ignoré:', err.message));

        initPushNotificationPrompt();
    };

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
        registerServiceWorker();
    } else {
        window.addEventListener('load', registerServiceWorker);
    }
}
