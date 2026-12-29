/**
 * Composant SuperAdminDashboard (Panneau d'administration centrale de l'UIDT)
 * Supervision globale, modération des demandes d'adhésion, suspension des boutiques,
 * modération du catalogue produits et traçabilité des commandes.
 * Architecture responsive Bento et conversion automatique Table -> Cartes sur smartphone.
 */

import {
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
    loginAdmin,
    isSellerSuspended,
    ensureAdminSellerProfile,
    grantSellerTrialExtension,
    manuallyActivateSubscription,
    adminResetSellerPassword,
    adminCreateAccount,
    fetchPendingSubscriptionPayments,
    approveSubscriptionPayment,
    rejectSubscriptionPayment,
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
    fetchPushBroadcasts,
    fetchPushSubscribersCount,
    computeSellerOrderStats,
    buildAllSellersStatsMap,
    fetchSuperAdminLeaderboard,
    fetchAdminDailyVisits,
} from '../../services/admin-service.js';
import {
    fetchAmicaleAccountsAdmin,
    fetchAllEventsAdmin,
    fetchAllHousingsAdmin,
} from '../../services/campus-life-service.js';
import {
    bindCampusLifeEvents,
    renderCampusLifeTab,
} from './SuperAdminCampusTab.js';
import {
    getCurrentPeriodMonth,
    adminGetAmbassadorsReport,
    adminReviewAmbassador,
    adminToggleAmbassadorPayout,
    adminRemoveAmbassador,
    formatAmbassadorsWhatsAppSummary,
} from '../../services/ambassador-service.js';
import { CAROUSEL_TYPES } from '../../config/announcements.js';
import { PARTNER_CATEGORIES } from '../../config/partners.js';
import { computeSubscriptionStatus, getPlanDetails, SUBSCRIPTION_PLANS, FEATURE_FLAGS } from '../../config/subscription.js';
import { getSellerTier } from '../../services/seller-ranking-service.js';
import { getCategoryLabel } from '../../services/catalog-service.js';
import { supabase } from '../../services/supabase.js';
import { getMfaStatus } from '../../services/mfa-service.js';
import { openAdminMfaModal } from './AdminMfaModal.js';

function formatCleanAddress(addr) {
    if (!addr) return 'Non spécifié';
    return String(addr).replace(/\bChambre\s+Chambre\b/gi, 'Chambre').trim() || 'Non spécifié';
}
import { escapeHTML, formatSenegalPhone } from '../../utils/security.js';
import { showToast, showConfirm } from '../../utils/notifications.js';
import { exportOrdersToCSV, exportSellersToCSV, exportAccountsToCSV, exportLeaderboardToCSV } from '../../utils/export-csv.js';
import logoUrl from '../../assets/logo.webp';

/**
 * Crée le tableau de bord SuperAdmin.
 * @param {Object} props
 * @param {Function} props.onExit - Callback lors de la fermeture ou déconnexion
 * @param {Function} [props.onBackToCatalog] - Callback pour retourner au site public
 * @param {Function} [props.onOpenSellerDashboard] - Callback pour ouvrir l'espace vendeur de l'admin
 * @param {Object} [props.admin] - Profil admin pré-authentifié
 * @param {Function} props.onShowToast - Callback pour afficher les toasts
 * @returns {HTMLElement}
 */
export function createSuperAdminDashboard({ onExit, onBackToCatalog, onOpenSellerDashboard, onShowToast, admin } = {}) {
    const containerEl = document.createElement('div');
    containerEl.className = 'w-full flex flex-col min-h-[100dvh] text-slate-900';

    let currentAdmin = null;
    let mfaEnabled = false;
    let mfaChecked = false;
    let metrics = null;
    let pendingSellers = [];
    let activeSellers = [];
    let allProducts = [];
    let allOrders = [];
    let deliveryLocations = [];
    let carouselSlides = [];
    let partners = [];
    let allProfiles = [];
    let pushBroadcasts = [];
    let pushHistoryError = null;
    let pushSubscribersCount = { total: 0, sellers: 0, buyers: 0 };

    function mergeBroadcastRecord(list, record) {
        if (!record) return Array.isArray(list) ? list : [];
        const current = Array.isArray(list) ? list : [];
        const filtered = record.id ? current.filter((item) => item.id !== record.id) : current;
        return [record, ...filtered].slice(0, 30);
    }

    async function refreshPushBroadcastsState() {
        const [broadcastRes, countsRes] = await Promise.allSettled([
            fetchPushBroadcasts({ throwOnError: true }),
            fetchPushSubscribersCount(),
        ]);

        if (broadcastRes.status === 'fulfilled') {
            pushBroadcasts = broadcastRes.value || [];
            pushHistoryError = null;
        } else {
            pushHistoryError = broadcastRes.reason?.message || 'Impossible de charger l\'historique push_broadcasts.';
        }

        if (countsRes.status === 'fulfilled' && countsRes.value) {
            pushSubscribersCount = countsRes.value;
        }

        return broadcastRes.status === 'fulfilled';
    }
    let allAdvertisements = [];
    let campusHousings = [];
    let campusEvents = [];
    let amicaleAccounts = [];
    let isMobileMenuOpen = false;
    let annonceFilterTab = 'a_valider'; // 'a_valider' | 'all' | 'publiee' | 'refusee' | 'expiree'
    let activeTab = 'overview'; // 'overview' | 'classement' | 'annonces' | 'ambassadors' | 'sellers' | 'accounts' | 'products' | 'orders' | 'locations' | 'carousels' | 'partners' | 'broadcast'
    let ambassadorPeriodMonth = getCurrentPeriodMonth();
    let ambassadorReport = { period_month: ambassadorPeriodMonth, pending_requests: [], ambassadors: [] };
    let isLoadingAmbassadors = false;
    let dailyVisitsStats = { today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] };
    let rankingSearchQuery = '';
    let rankingTierFilter = 'all'; // 'all' | 'diamant' | 'or' | 'argent' | 'bronze'
    let adminLeaderboardData = [];
    let productSearchQuery = '';
    let sellerSearchQuery = '';
    let sellerFilterTab = 'all'; // 'all' | 'pending' | 'active' | 'suspended' | 'payments'
    let sellerSortBy = 'ca_desc'; // 'ca_desc' | 'orders_desc' | 'name_asc' | 'recent'
    let pendingSubscriptionPayments = [];
    let accountSearchQuery = '';
    let accountRoleFilter = 'all'; // 'all' | 'acheteur' | 'vendeur' | 'superadmin' | 'suspendu'
    let orderSearchQuery = '';
    let orderPavillonFilter = 'all';
    let orderPaymentFilter = 'all';
    let orderSellerFilter = 'all'; // 'all' | seller_id
    let orderStatusFilter = 'all'; // 'all' | 'delivered' | 'undelivered' | 'cancelled'
    let isLoading = true;
    let isAuthenticated = false;

    async function checkExistingAuth() {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .maybeSingle();

                if (profile && profile.role === 'superadmin') {
                    currentAdmin = profile;
                    isAuthenticated = true;
                    await loadAdminData();
                    return;
                }
            }
        } catch {
            // Ignorer
        }
        isAuthenticated = false;
        isLoading = false;
        render();
    }


    async function fetchAds() {
        const [resAds, resStudent] = await Promise.all([
            supabase
                .from('advertisements')
                .select('*, seller:seller_id(prenom, nom, telephone, shop_name)')
                .order('created_at', { ascending: false }),
            supabase
                .from('student_announcements')
                .select('*')
                .order('created_at', { ascending: false }),
        ]);

        if (resAds.error) throw resAds.error;
        if (resStudent.error) throw resStudent.error;

        const adsList = resAds.data || [];
        const studentAdsList = (resStudent.data || [])
            // L'admin ne reçoit dans sa page Annonces que les annonces dont le paiement est confirmé (ou historiques déjà traitées)
            .filter((sa) => sa.status !== 'paiement_en_attente' || sa.payment_status === 'paid')
            .map((sa) => ({
                id: sa.id,
                title: sa.title || `Annonce ${sa.prenom || ''} ${sa.nom || ''}`.trim(),
                content: sa.description
                    ? sa.description
                    : `Annonce étudiante de ${sa.prenom || ''} ${sa.nom || ''} (${sa.student_email})`,
                image_url: sa.image_url,
                amount: sa.amount || 250,
                status: sa.status || 'a_valider',
                is_student_ad: true,
                student_nom: sa.nom,
                student_prenom: sa.prenom,
                student_email: sa.student_email,
                telephone: sa.telephone || '',
                txn_ref: sa.txn_ref || '',
                payment_operator: sa.payment_operator || 'SasPay',
                payment_status: sa.payment_status || 'paid',
                paid_at: sa.paid_at || null,
                carousel_slide_id: sa.carousel_slide_id || null,
                duration_days: sa.duration_days || 5,
                payment_link: sa.payment_link,
                created_at: sa.created_at,
            }));

        return [...studentAdsList, ...adsList];
    }

    async function loadAdminData() {
        isLoading = true;
        render();

        try {
            const [m, p, a, prods, ords, locs, profs, subPays, carSlides, pts, bCasts, pSubs, ads, lboard, ambRep, dVisits, cHousings, cEvents, aAccounts] = await Promise.all([
                fetchGlobalMetrics(),
                fetchPendingSellers(),
                fetchActiveSellers(),
                fetchAllProductsAdmin().catch(() => []),
                fetchAllOrdersAdmin().catch(() => []),
                fetchDeliveryLocations(true).catch(() => []),
                fetchAllProfilesAdmin().catch(() => []),
                fetchPendingSubscriptionPayments().catch(() => []),
                fetchCarouselSlides(true).catch(() => []),
                fetchPartners(true).catch(() => []),
                fetchPushBroadcasts({ throwOnError: true })
                    .then((rows) => {
                        pushHistoryError = null;
                        return rows;
                    })
                    .catch((err) => {
                        pushHistoryError = err?.message || 'Impossible de charger l\'historique push_broadcasts.';
                        return pushBroadcasts;
                    }),
                fetchPushSubscribersCount().catch(() => ({ total: 0, sellers: 0, buyers: 0 })),
                fetchAds(),
                fetchSuperAdminLeaderboard().catch(() => []),
                adminGetAmbassadorsReport(ambassadorPeriodMonth).catch(() => ({ period_month: ambassadorPeriodMonth, pending_requests: [], ambassadors: [] })),
                fetchAdminDailyVisits(7).catch(() => ({ today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] })),
                fetchAllHousingsAdmin().catch(() => []),
                fetchAllEventsAdmin().catch(() => []),
                fetchAmicaleAccountsAdmin().catch(() => []),
            ]);
            metrics = m;
            pendingSellers = p || [];
            activeSellers = a || [];
            allProducts = prods || [];
            allOrders = ords || [];
            deliveryLocations = locs || [];
            allProfiles = (profs && profs.length > 0) ? profs : [...pendingSellers, ...activeSellers];
            pendingSubscriptionPayments = subPays || [];
            carouselSlides = carSlides || [];
            partners = pts || [];
            pushBroadcasts = bCasts || [];
            pushSubscribersCount = pSubs || { total: 0, sellers: 0, buyers: 0 };
            allAdvertisements = ads || [];
            adminLeaderboardData = lboard || [];
            ambassadorReport = ambRep || { period_month: ambassadorPeriodMonth, pending_requests: [], ambassadors: [] };
            dailyVisitsStats = dVisits || { today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] };
            campusHousings = cHousings || [];
            campusEvents = cEvents || [];
            amicaleAccounts = aAccounts || [];
        } catch (err) {
            console.error('[SuperAdmin] Erreur chargement données:', err);
            if (typeof onShowToast === 'function') {
                onShowToast(err.message, 'warning');
            }
        } finally {
            isLoading = false;
            render();
            initSuperAdminRealtime();
        }
    }

    let realtimeOrdersChannel = null;

    function initSuperAdminRealtime() {
        if (!isAuthenticated || realtimeOrdersChannel) return;

        realtimeOrdersChannel = supabase
            .channel('superadmin-orders-stream')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'orders',
                },
                async (payload) => {
                    console.log('[SuperAdmin Realtime] Événement commande:', payload);

                    if (payload.eventType === 'UPDATE' && payload.new?.status === 'cancelled') {
                        const ref = payload.new.reference || `#CMD-${(payload.new.id || '').slice(0, 6).toUpperCase()}`;
                        if (typeof onShowToast === 'function') {
                            onShowToast(`⚠️ Commande ${ref} annulée par le client`, 'warning');
                        }
                    } else if (payload.eventType === 'INSERT') {
                        const ref = payload.new.reference || `#CMD-${(payload.new.id || '').slice(0, 6).toUpperCase()}`;
                        if (typeof onShowToast === 'function') {
                            onShowToast(`🛍️ Nouvelle commande ${ref} reçue`, 'info');
                        }
                    }

                    // Rafraîchissement silencieux des commandes et métriques
                    try {
                        const [freshOrds, freshMetrics] = await Promise.all([
                            fetchAllOrdersAdmin().catch(() => allOrders),
                            fetchGlobalMetrics().catch(() => metrics),
                        ]);
                        allOrders = freshOrds;
                        metrics = freshMetrics;

                        if (activeTab === 'orders' || activeTab === 'overview') {
                            const isSearching = document.activeElement && document.activeElement.id === 'admin-order-search';
                            if (!isSearching) {
                                render();
                            }
                        }
                    } catch (err) {
                        console.warn('[SuperAdmin] Erreur mise à jour temps réel:', err);
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'push_broadcasts',
                },
                async (payload) => {
                    console.log('[SuperAdmin Realtime] Événement push_broadcasts:', payload?.eventType);
                    try {
                        await refreshPushBroadcastsState();

                        if (activeTab === 'broadcast') {
                            render();
                        }
                    } catch (err) {
                        console.warn('[SuperAdmin] Erreur mise à jour temps réel push:', err);
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'seller_payments',
                },
                async (payload) => {
                    console.log('[SuperAdmin Realtime] Événement seller_payments:', payload);
                    if (payload.eventType === 'INSERT' || (payload.eventType === 'UPDATE' && payload.new?.status === 'pending')) {
                        const planLabel = payload.new?.plan === 'pro' ? 'Pack Business (2 000 FCFA)' : 'Pack Pro (1 000 FCFA)';
                        if (typeof onShowToast === 'function') {
                            onShowToast(`🔔 Nouvelle demande d'adhésion (${planLabel} SasPay) reçue !`, 'info');
                        }
                    }
                    try {
                        const [freshPendingPayments, freshMetrics, freshPendingSellers] = await Promise.all([
                            fetchPendingSubscriptionPayments().catch(() => pendingSubscriptionPayments),
                            fetchGlobalMetrics().catch(() => metrics),
                            fetchPendingSellers().catch(() => pendingSellers),
                        ]);
                        pendingSubscriptionPayments = freshPendingPayments;
                        metrics = freshMetrics;
                        pendingSellers = freshPendingSellers;

                        render();
                    } catch (err) {
                        console.warn('[SuperAdmin] Erreur mise à jour temps réel paiements:', err);
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'profiles',
                },
                async (payload) => {
                    if (payload.eventType === 'INSERT' && payload.new?.role === 'vendeur_pending') {
                        if (typeof onShowToast === 'function') {
                            onShowToast(`🔔 Nouvelle candidature d'adhésion vendeur reçue !`, 'info');
                        }
                        try {
                            const [freshPendingSellers, freshMetrics] = await Promise.all([
                                fetchPendingSellers().catch(() => pendingSellers),
                                fetchGlobalMetrics().catch(() => metrics),
                            ]);
                            pendingSellers = freshPendingSellers;
                            metrics = freshMetrics;
                            render();
                        } catch (e) {
                            console.warn('[SuperAdmin Realtime] Erreur refresh profiles:', e);
                        }
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'advertisements',
                },
                async (payload) => {
                    console.log('[SuperAdmin Realtime] Événement advertisements:', payload);
                    if (payload.eventType === 'INSERT' || (payload.eventType === 'UPDATE' && (payload.new?.status === 'a_valider' || payload.new?.status === 'paiement_en_attente'))) {
                        const studentName = (payload.new?.student_prenom || payload.new?.student_nom)
                            ? `${payload.new?.student_prenom || ''} ${payload.new?.student_nom || ''}`.trim()
                            : (payload.new?.title || 'Nouvelle annonce');
                        if (typeof onShowToast === 'function') {
                            onShowToast(`📢 Nouvelle annonce reçue : ${studentName} (250 FCFA) !`, 'info');
                        }
                    }
                    try {
                        allAdvertisements = await fetchAds();
                        render();
                    } catch (err) {
                        console.warn('[SuperAdmin Realtime] Erreur refresh advertisements:', err);
                    }
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'student_announcements',
                },
                async (payload) => {
                    console.log('[SuperAdmin Realtime] Événement student_announcements:', payload);
                    if ((payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') && payload.new?.status === 'a_valider') {
                        const studentName = `${payload.new?.prenom || ''} ${payload.new?.nom || ''}`.trim() || 'Un étudiant';
                        if (typeof onShowToast === 'function') {
                            onShowToast(`📢 Annonce payée reçue de ${studentName} (250 FCFA) — prête à lancer dans le carrousel !`, 'info');
                        }
                    }
                    try {
                        allAdvertisements = await fetchAds();
                        render();
                    } catch (err) {
                        console.warn('[SuperAdmin Realtime] Erreur refresh student_announcements:', err);
                    }
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'amicale_housings' },
                async (payload) => {
                    if (payload.eventType === 'INSERT' && payload.new?.status === 'pending') {
                        onShowToast?.(`🏠 Nouvelle maison proposée (${payload.new.title || 'Logement'}) à valider !`, 'info');
                    }
                    try {
                        campusHousings = await fetchAllHousingsAdmin();
                        if (activeTab === 'campus') render();
                    } catch {}
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'campus_events' },
                async (payload) => {
                    if (payload.eventType === 'INSERT') {
                        onShowToast?.(`🎉 Nouvel événement campus : ${payload.new?.title || 'Événement'}`, 'info');
                    }
                    try {
                        campusEvents = await fetchAllEventsAdmin();
                        if (activeTab === 'campus') render();
                    } catch {}
                }
            )
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'event_registrations' },
                async () => {
                    try {
                        campusEvents = await fetchAllEventsAdmin();
                        if (activeTab === 'campus') render();
                    } catch {}
                }
            )
            .subscribe();
    }

    function render() {
        if (!isAuthenticated) {
            renderLoginModal();
            return;
        }

        if (isLoading) {
            containerEl.innerHTML = `
                <div class="flex flex-col gap-5 animate-pulse py-8">
                    <div class="h-24 bg-slate-200/70 rounded-3xl w-full"></div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        ${Array(4).fill(0).map(() => `<div class="h-28 bg-slate-200/70 rounded-3xl"></div>`).join('')}
                    </div>
                </div>
            `;
            return;
        }

        const m = metrics || {
            activeSellersCount: 0,
            pendingSellersCount: 0,
            totalOrdersCount: 0,
            totalDeliveredRevenue: 0,
            totalSubscriptionRevenue: 0,
            activePaidSellersCount: 0,
            trialSellersCount: 0,
            sellerMonthlyFee: 1500,
        };

        const pendingAdsCount = allAdvertisements.filter(a => a.status === 'a_valider' || a.status === 'paiement_en_attente').length;
        const pendingAlert = pendingSellers.length > 0 || pendingSubscriptionPayments.length > 0;
        const pendingAmbassadorsCount = ambassadorReport.pending_requests?.length || 0;
        const pendingCampusCount =
            campusHousings.filter((h) => h.status === 'pending').length +
            campusEvents.filter((e) => e.status === 'pending').length;
        const navTabs = [
            { id: 'overview', label: "Vue d'ensemble", icon: 'fa-chart-pie', badge: null },
            { id: 'classement', label: "Classement", icon: 'fa-trophy', badge: adminLeaderboardData.length || 'Top', badgeAlert: false },
            { id: 'annonces', label: "Annonces", icon: 'fa-bullhorn', badge: pendingAdsCount || null, badgeAlert: pendingAdsCount > 0 },
            { id: 'campus', label: "Vie Campus", icon: 'fa-graduation-cap', badge: pendingCampusCount || (campusHousings.length + campusEvents.length) || null, badgeAlert: pendingCampusCount > 0 },
            { id: 'ambassadors', label: "Ambassadeurs", icon: 'fa-medal', badge: pendingAmbassadorsCount || ambassadorReport.ambassadors?.length || null, badgeAlert: pendingAmbassadorsCount > 0 },
            { id: 'sellers', label: "Marchands", icon: 'fa-users-gear', badge: pendingSellers.length + activeSellers.length + pendingSubscriptionPayments.length, badgeAlert: pendingAlert },
            { id: 'accounts', label: "Comptes", icon: 'fa-id-card-clip', badge: allProfiles.length || (pendingSellers.length + activeSellers.length + 1) },
            { id: 'products', label: "Produits", icon: 'fa-box', badge: allProducts.length },
            { id: 'orders', label: "Commandes", icon: 'fa-truck-ramp-box', badge: allOrders.length },
            { id: 'locations', label: "Lieux", icon: 'fa-location-dot', badge: deliveryLocations.length },
            { id: 'carousels', label: "Carrousel", icon: 'fa-sliders', badge: carouselSlides.length },
            { id: 'partners', label: "Partenaires", icon: 'fa-handshake', badge: partners.length },
            { id: 'broadcast', label: "Diffusions Push", icon: 'fa-paper-plane', badge: pushSubscribersCount.total || null },
        ];

        containerEl.innerHTML = `
            <!-- 1. SIDEBAR SUPERADMIN DESKTOP : Collée TOUT À GAUCHE de l'écran (w-64 fixed h-screen) -->
            <aside id="admin-desktop-sidebar" aria-label="Navigation SuperAdmin desktop" class="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 h-screen bg-white border-r border-slate-200/80 text-slate-900 z-40 flex-col justify-between p-5 select-none shadow-xs">
                <!-- Haut : Identité SuperAdmin & Marque Campus Market -->
                <div class="flex flex-col gap-6">
                    <div class="flex flex-col items-start gap-1.5 px-1 py-1">
                        <img src="${logoUrl}" alt="Campus Market" class="h-11 w-auto max-w-[190px] object-contain shrink-0" onerror="this.src='/assets/logo.webp'">
                        <span class="text-[10px] font-bold text-primary uppercase tracking-widest pl-1">Supervision Centrale</span>
                    </div>

                    <!-- Superviseur actif -->
                    <div class="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                        <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Superviseur actif</span>
                        <span class="text-xs font-extrabold text-slate-900 block truncate mt-0.5">${escapeHTML(currentAdmin?.prenom || '')} ${escapeHTML(currentAdmin?.nom || 'Admin')}</span>
                    </div>

                    <!-- Liens verticaux sidebar desktop -->
                    <div class="flex flex-col gap-1.5">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-3 py-1">
                            Navigation Centrale
                        </span>
                        ${navTabs.map(tab => `
                            <button 
                                data-tab-target="${tab.id}"
                                id="admin-sidebar-${tab.id}"
                                class="flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs transition-all min-h-[44px] cursor-pointer group active:scale-95 ${
                                    activeTab === tab.id
                                        ? 'bg-primary text-white shadow-md shadow-primary/20 font-bold'
                                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
                                }"
                            >
                                <div class="flex items-center gap-3">
                                    <i class="fa-solid ${tab.icon} text-xs w-4 text-center ${activeTab === tab.id ? 'text-white' : 'text-slate-400 group-hover:text-primary'}"></i>
                                    <span>${tab.label}</span>
                                </div>
                                ${tab.badge !== null ? `
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                                        activeTab === tab.id 
                                            ? 'bg-white/20 text-white' 
                                            : (tab.badgeAlert ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse' : 'bg-slate-100 text-slate-700')
                                    }">
                                        ${tab.badge}
                                    </span>
                                ` : ''}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <!-- Bas de Sidebar : Actions SuperAdmin Desktop -->
                <div class="flex flex-col gap-2 pt-4 border-t border-slate-100">
                    <div class="grid grid-cols-2 gap-2">
                        <button 
                            id="hdr-btn-refresh-admin" 
                            title="Actualiser toutes les données"
                            class="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 transition-all cursor-pointer"
                        >
                            <i class="fa-solid fa-arrows-rotate text-xs"></i>
                            <span>Actualiser</span>
                        </button>

                        <button 
                            id="hdr-btn-admin-view-site" 
                            title="Voir la marketplace publique"
                            class="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-all cursor-pointer"
                        >
                            <i class="fa-solid fa-store text-xs"></i>
                            <span>Boutique</span>
                        </button>
                    </div>

                    <!-- Mon Profil Vendeur -->
                    <button 
                        type="button"
                        id="sidebar-btn-switch-to-seller" 
                        title="Gérer mes articles et ma boutique en tant que vendeur"
                        class="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition-all cursor-pointer active:scale-95 shadow-xs"
                    >
                        <i class="fa-solid fa-shop text-xs text-emerald-600"></i>
                        <span>Mon Profil Vendeur</span>
                    </button>

                    <button 
                        id="hdr-btn-exit-admin" 
                        title="Quitter l'administration"
                        class="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 transition-all cursor-pointer"
                    >
                        <i class="fa-solid fa-arrow-right-from-bracket text-xs"></i>
                        <span>Quitter l'administration</span>
                    </button>

                    <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2 mt-1">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                        <span class="text-[10px] text-slate-500 font-medium truncate">Système UIDT Actif • v2.1</span>
                    </div>
                </div>
            </aside>

            <!-- 2. HEADER MOBILE SUPERADMIN : Épuré blanc avec Logo + Titre + Menu ⋮ unique (lg:hidden) -->
            <header class="lg:hidden sticky-gpu-top z-40 bg-white border-b border-slate-200/80 text-slate-900 shadow-xs w-full pt-safe">
                <div class="w-full px-4 py-2.5 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <img src="${logoUrl}" alt="Campus Market" class="h-8 w-auto max-w-[130px] object-contain shrink-0" onerror="this.src='/assets/logo.webp'">
                        <div class="min-w-0">
                            <span class="font-heading font-extrabold text-primary text-sm leading-none block truncate">CAMPUS MARKET</span>
                            <span class="text-[10px] text-slate-500 font-medium leading-tight mt-0.5 block truncate">Administration UIDT • ${escapeHTML(currentAdmin?.prenom || 'Admin')}</span>
                        </div>
                    </div>

                    <!-- Droite : Sortie Directe & Bouton Menu Unique Mobile ⋮ -->
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button 
                            type="button" 
                            id="top-hdr-btn-switch-to-seller-mobile" 
                            title="Mon Profil Vendeur"
                            class="flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition-all active:scale-95 cursor-pointer"
                        >
                            <i class="fa-solid fa-shop text-xs"></i>
                        </button>
                        <button 
                            type="button" 
                            id="top-hdr-btn-exit-admin-mobile" 
                            title="Quitter l'administration"
                            class="flex items-center justify-center w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 transition-all active:scale-95 cursor-pointer"
                        >
                            <i class="fa-solid fa-arrow-right-from-bracket text-xs"></i>
                        </button>
                        <button 
                            type="button" 
                            id="hdr-btn-admin-menu-mobile" 
                            title="Menu actions administration"
                            class="flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all active:scale-95 cursor-pointer"
                        >
                            <i class="fa-solid fa-ellipsis-vertical text-sm"></i>
                        </button>
                    </div>
                </div>
            </header>

            <!-- 3. TIROIR MOBILE (Bottom Sheet) pour actions SuperAdmin (z-[60] au-dessus de la barre fixe) -->
            <div id="admin-mobile-drawer" class="hidden fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-xs flex flex-col justify-end transition-opacity duration-300 select-none">
                <div class="flex-1 w-full" id="admin-drawer-backdrop"></div>
                <div class="bg-white border-t border-slate-200/80 text-slate-900 rounded-t-3xl p-5 pb-28 sm:pb-8 shadow-2xl flex flex-col gap-4 animate-slide-up w-full max-h-[85vh] overflow-y-auto">
                    <div class="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-1"></div>
                    
                    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div class="flex items-center gap-2.5">
                            <img src="${logoUrl}" alt="Campus Market" class="h-7 w-auto max-w-[120px] object-contain" onerror="this.src='/assets/logo.webp'">
                            <div>
                                <h4 class="font-heading font-extrabold text-sm text-slate-900">Administration Centrale</h4>
                                <p class="text-[11px] text-slate-500">Actions et supervision UIDT</p>
                            </div>
                        </div>
                        <button type="button" id="btn-close-admin-drawer" class="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs cursor-pointer">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>

                    <div class="flex flex-col gap-2">
                        <!-- Actualiser -->
                        <button type="button" id="drawer-btn-refresh-admin" class="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200/80 font-bold text-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-arrows-rotate text-sm text-primary w-5 text-center"></i>
                            <span>Actualiser toutes les données</span>
                        </button>

                        <!-- Mon Profil Vendeur -->
                        <button type="button" id="drawer-btn-switch-to-seller" class="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 font-bold text-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-shop text-sm text-emerald-600 w-5 text-center"></i>
                            <span>Mon Profil Vendeur (Boutique UIDT)</span>
                        </button>

                        <!-- Voir Boutique -->
                        <button type="button" id="drawer-btn-admin-view-site" class="flex items-center gap-3 px-4 py-3 rounded-2xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-bold text-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-store text-sm text-primary w-5 text-center"></i>
                            <span>Voir la marketplace publique</span>
                        </button>

                        <!-- Quitter -->
                        <button type="button" id="drawer-btn-exit-admin" class="flex items-center gap-3 px-4 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 font-bold text-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-arrow-right-from-bracket text-sm text-rose-600 w-5 text-center"></i>
                            <span>Quitter l'administration centrale</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- 4. NAVIGATION TABLETTE (sm à lg) : Barre d'onglets compacte sticky -->
            <nav class="hidden sm:flex lg:hidden sticky top-[53px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs w-full">
                <div class="px-3 sm:px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    ${navTabs.map(tab => `
                        <button 
                            data-tab-target="${tab.id}"
                            id="admin-nav-${tab.id}"
                            class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap min-h-[44px] active:scale-95 cursor-pointer ${
                                activeTab === tab.id
                                    ? 'bg-primary text-white shadow-xs font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                            }"
                        >
                            <i class="fa-solid ${tab.icon} text-xs"></i>
                            <span>${tab.label}</span>
                            ${tab.badge !== null ? `
                                <span class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                                    activeTab === tab.id ? 'bg-white/20 text-white' : (tab.badgeAlert ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse' : 'bg-slate-100 text-slate-700')
                                }">
                                    ${tab.badge}
                                </span>
                            ` : ''}
                        </button>
                    `).join('')}
                </div>
            </nav>

            <!-- 5. CONTENU PRINCIPAL PLEIN ÉCRAN (w-full lg:ml-64 lg:w-[calc(100%-16rem)]) -->
            <main class="w-full lg:ml-64 lg:w-[calc(100%-16rem)] min-h-[100dvh] bg-[#F8FAFC] flex flex-col flex-1 min-w-0 pb-safe-content sm:pb-8">
                <!-- TOP HEADER SUPERADMIN DESKTOP (hidden lg:flex, sticky top-0, z-30) -->
                <header class="hidden lg:flex sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 w-full px-5 xl:px-8 py-3 items-center justify-between gap-3 select-none shadow-xs">
                    <!-- Gauche : Fil d'Ariane & Titre de section -->
                    <div class="flex items-center gap-2.5 min-w-0 shrink">
                        <img src="${logoUrl}" alt="Campus Market" class="h-7 w-auto max-w-[125px] object-contain shrink-0" onerror="this.src='/assets/logo.webp'">
                        <div class="flex items-center gap-1.5 text-xs text-slate-400 font-semibold min-w-0 whitespace-nowrap">
                            <span class="hidden xl:inline hover:text-slate-600 transition-colors">Supervision UIDT</span>
                            <i class="hidden xl:inline fa-solid fa-chevron-right text-[10px] text-slate-300"></i>
                            <span class="text-primary font-bold truncate">${(navTabs.find(t => t.id === activeTab) || navTabs[0]).label}</span>
                        </div>
                    </div>

                    <!-- Droite : Statut Opérationnel + Actions Rapides + Profil -->
                    <div class="flex items-center gap-2 shrink-0">
                        <!-- Statut Système -->
                        <div class="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-bold shadow-2xs whitespace-nowrap">
                            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span>Système Opérationnel</span>
                        </div>

                        <div class="hidden xl:block h-4 w-px bg-slate-200"></div>

                        <!-- Bouton Sécurité 2FA SuperAdmin -->
                        <button 
                            type="button" 
                            id="top-hdr-btn-admin-mfa" 
                            title="Configurer ou vérifier la double authentification (2FA)"
                            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold ${mfaEnabled ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300' : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300'} active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap"
                        >
                            <i class="fa-solid fa-shield-halved text-xs ${mfaEnabled ? 'text-emerald-600' : 'text-amber-600'}"></i>
                            <span>${mfaEnabled ? '2FA' : '2FA !'}</span>
                        </button>

                        <!-- Bouton Actualiser Top -->
                        <button 
                            type="button" 
                            id="top-hdr-btn-refresh-admin" 
                            title="Actualiser les données"
                            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap"
                        >
                            <i class="fa-solid fa-arrows-rotate text-xs"></i>
                            <span>Actualiser</span>
                        </button>

                        <!-- Bouton Marketplace Top -->
                        <button 
                            type="button" 
                            id="top-hdr-btn-admin-view-site" 
                            title="Voir la marketplace publique"
                            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap"
                        >
                            <i class="fa-solid fa-store text-xs"></i>
                            <span>Boutique</span>
                        </button>

                        <!-- Bouton Mon Profil Vendeur Top -->
                        <button 
                            type="button" 
                            id="top-hdr-btn-switch-to-seller" 
                            title="Accéder à mon espace marchand et gérer mes articles"
                            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap"
                        >
                            <i class="fa-solid fa-shop text-xs text-emerald-600"></i>
                            <span>Espace Vendeur</span>
                        </button>

                        <div class="h-4 w-px bg-slate-200"></div>

                        <!-- Profil Superviseur & Bouton Quitter -->
                        <div class="flex items-center gap-2 pl-0.5 whitespace-nowrap">
                            <div class="w-8 h-8 rounded-xl bg-primary text-white flex items-center justify-center font-extrabold text-xs shadow-xs shrink-0">
                                ${escapeHTML(((currentAdmin?.prenom?.[0] || '') + (currentAdmin?.nom?.[0] || 'A')).toUpperCase())}
                            </div>
                            <div class="hidden xl:flex flex-col text-left">
                                <span class="text-xs font-extrabold text-slate-900 leading-tight truncate max-w-[120px]">${escapeHTML(currentAdmin?.prenom || '')} ${escapeHTML(currentAdmin?.nom || 'Admin')}</span>
                                <span class="text-[10px] text-slate-400 font-bold uppercase leading-none">SuperAdmin</span>
                            </div>
                            <button 
                                type="button" 
                                id="top-hdr-btn-exit-admin" 
                                title="Quitter la session d'administration"
                                class="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 flex items-center justify-center text-xs active:scale-95 transition-all cursor-pointer shrink-0"
                            >
                                <i class="fa-solid fa-arrow-right-from-bracket"></i>
                            </button>
                        </div>
                    </div>
                </header>

                <div class="p-4 sm:p-6 lg:p-6 xl:p-8 flex-1 min-w-0 max-w-full overflow-x-hidden">
                    <div id="admin-tab-content" class="w-full min-w-0">
                        ${activeTab === 'overview' ? renderOverviewTab() : ''}
                        ${activeTab === 'classement' ? renderClassementTab() : ''}
                        ${activeTab === 'annonces' ? renderAnnoncesTab() : ''}
                        ${activeTab === 'campus' ? renderCampusLifeTab({ housings: campusHousings, events: campusEvents, partners, amicaleAccounts }) : ''}
                        ${activeTab === 'ambassadors' ? renderAmbassadorsTab() : ''}
                        ${activeTab === 'sellers' ? renderSellersTab() : ''}
                        ${activeTab === 'accounts' ? renderAccountsTab() : ''}
                        ${activeTab === 'products' ? renderProductsTab() : ''}
                        ${activeTab === 'orders' ? renderOrdersTab() : ''}
                        ${activeTab === 'locations' ? renderLocationsTab() : ''}
                        ${activeTab === 'carousels' ? renderCarouselsTab() : ''}
                        ${activeTab === 'partners' ? renderPartnersTab() : ''}
                        ${activeTab === 'broadcast' ? renderBroadcastTab() : ''}
                    </div>
                </div>
            </main>

            <!-- 6. BARRE INFÉRIEURE FIXE MOBILE SUPERADMIN STRUCTURÉE (5 boutons fixes, 0 scroll horizontal) -->
            ${(() => {
                const primaryMobileIds = ['overview', 'orders', 'campus', 'sellers'];
                const primaryMobileTabs = primaryMobileIds
                    .map((id) => navTabs.find((t) => t.id === id))
                    .filter(Boolean);
                const secondaryGroups = [
                    {
                        title: 'Modération & Catalogue',
                        ids: ['annonces', 'products', 'locations'],
                    },
                    {
                        title: 'Communauté & Partenaires',
                        ids: ['accounts', 'partners', 'ambassadors', 'classement'],
                    },
                    {
                        title: 'Vitrine & Communication',
                        ids: ['carousels', 'broadcast'],
                    },
                ];
                const isSecondaryActive = !primaryMobileIds.includes(activeTab);
                const hasSecondaryAlert = navTabs
                    .filter((t) => !primaryMobileIds.includes(t.id))
                    .some((t) => t.badgeAlert);

                return `
                    ${
                        isMobileMenuOpen
                            ? `
                                <div id="admin-mobile-menu-backdrop" class="lg:hidden fixed inset-0 z-[55] bg-slate-900/50 backdrop-blur-xs animate-fade-in"></div>
                                <div id="admin-mobile-menu-drawer" class="lg:hidden fixed left-0 right-0 bottom-[64px] z-[60] bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl p-4 pb-6 max-h-[75vh] overflow-y-auto animate-fade-in">
                                    <div class="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                                        <div>
                                            <h3 class="font-heading font-extrabold text-sm text-slate-900">Menu SuperAdmin</h3>
                                            <p class="text-[11px] text-slate-500">Accès rapide aux outils de gestion</p>
                                        </div>
                                        <button type="button" id="admin-mobile-menu-close" class="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer">
                                            <i class="fa-solid fa-xmark"></i>
                                        </button>
                                    </div>
                                    <div class="flex flex-col gap-4">
                                        ${secondaryGroups
                                            .map((grp) => {
                                                const items = grp.ids
                                                    .map((id) => navTabs.find((t) => t.id === id))
                                                    .filter(Boolean);
                                                return `
                                                    <div class="flex flex-col gap-2">
                                                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1">${grp.title}</span>
                                                        <div class="grid grid-cols-2 gap-2">
                                                            ${items
                                                                .map(
                                                                    (tab) => `
                                                                    <button
                                                                        type="button"
                                                                        data-tab-target="${tab.id}"
                                                                        class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer active:scale-95 ${
                                                                            activeTab === tab.id
                                                                                ? 'bg-primary text-white border-primary shadow-sm font-bold'
                                                                                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200/80 font-semibold'
                                                                        }"
                                                                    >
                                                                        <div class="flex items-center gap-2 min-w-0">
                                                                            <i class="fa-solid ${tab.icon} text-xs shrink-0"></i>
                                                                            <span class="text-xs truncate">${tab.label}</span>
                                                                        </div>
                                                                        ${
                                                                            tab.badge !== null && tab.badge > 0
                                                                                ? `<span class="px-1.5 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                                                                                    activeTab === tab.id
                                                                                        ? 'bg-white/25 text-white'
                                                                                        : tab.badgeAlert
                                                                                            ? 'bg-amber-100 text-amber-900'
                                                                                            : 'bg-slate-200 text-slate-700'
                                                                                }">${tab.badge > 99 ? '99+' : tab.badge}</span>`
                                                                                : ''
                                                                        }
                                                                    </button>
                                                                `
                                                                )
                                                                .join('')}
                                                        </div>
                                                    </div>
                                                `;
                                            })
                                            .join('')}
                                    </div>
                                </div>
                            `
                            : ''
                    }
                    <nav class="lg:hidden fixed-gpu-bottom z-[65] w-full bg-white border-t border-slate-200/80 text-slate-900 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.08)] select-none" aria-label="Navigation admin mobile">
                        <div class="w-full px-1.5 py-1.5 grid grid-cols-5 gap-1">
                            ${primaryMobileTabs
                                .map(
                                    (tab) => `
                                    <button 
                                        type="button"
                                        data-tab-target="${tab.id}"
                                        class="relative flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-200 min-h-[48px] cursor-pointer active:scale-95 ${
                                            activeTab === tab.id
                                                ? 'text-primary font-bold'
                                                : 'text-slate-500 hover:text-slate-800 font-medium'
                                        }"
                                    >
                                        ${activeTab === tab.id ? '<span class="absolute top-0 w-7 h-1 bg-primary rounded-full"></span>' : ''}
                                        <div class="relative">
                                            <i class="fa-solid ${tab.icon} text-base mb-0.5"></i>
                                            ${
                                                tab.badge !== null && tab.badge > 0
                                                    ? `<span class="absolute -top-1.5 -right-2.5 bg-primary text-white font-black text-[9px] px-1.5 py-0.2 rounded-full border-2 border-white shadow-sm min-w-[16px] text-center ${tab.badgeAlert ? 'animate-pulse' : ''}">
                                                            ${tab.badge > 99 ? '99+' : tab.badge}
                                                        </span>`
                                                    : ''
                                            }
                                        </div>
                                        <span class="text-[10px] leading-tight mt-0.5 truncate max-w-full">${tab.id === 'overview' ? 'Accueil' : tab.label}</span>
                                    </button>
                                `
                                )
                                .join('')}
                            <button
                                type="button"
                                id="admin-mobile-menu-toggle"
                                class="relative flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all duration-200 min-h-[48px] cursor-pointer active:scale-95 ${
                                    isMobileMenuOpen || isSecondaryActive
                                        ? 'text-primary font-bold'
                                        : 'text-slate-600 hover:text-slate-900 font-medium'
                                }"
                            >
                                ${isSecondaryActive ? '<span class="absolute top-0 w-7 h-1 bg-primary rounded-full"></span>' : ''}
                                <div class="relative">
                                    <i class="fa-solid ${isMobileMenuOpen ? 'fa-xmark' : 'fa-grip'} text-base mb-0.5"></i>
                                    ${hasSecondaryAlert ? '<span class="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-white animate-pulse"></span>' : ''}
                                </div>
                                <span class="text-[10px] leading-tight mt-0.5">Menu</span>
                            </button>
                        </div>
                    </nav>
                `;
            })()}
        `;

        bindEvents();
    }

    function renderOverviewTab() {
        const m = metrics || {
            activeSellersCount: 0,
            pendingSellersCount: 0,
            totalOrdersCount: 0,
            totalDeliveredRevenue: 0,
            totalSubscriptionRevenue: 0,
            activePaidSellersCount: 0,
            trialSellersCount: 0,
            sellerMonthlyFee: 1500,
        };

        const sV2 = m.statsV2 || {};
        const totalOrdersCount = sV2.total_count !== undefined ? sV2.total_count : allOrders.length;
        const totalOrdersRevenue = sV2.total_amount !== undefined ? sV2.total_amount : allOrders.reduce((sum, o) => sum + (Number(o.price) || 0), 0);

        const deliveredOrdersCount = sV2.delivered_count !== undefined ? sV2.delivered_count : allOrders.filter((o) => o.status === 'delivered').length;
        const deliveredOrdersRevenue = sV2.delivered_amount !== undefined ? sV2.delivered_amount : (m.totalDeliveredRevenue || allOrders.filter((o) => o.status === 'delivered').reduce((sum, o) => sum + (Number(o.price) || 0), 0));

        const pendingOrdersCount = sV2.undelivered_count !== undefined ? sV2.undelivered_count : allOrders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).length;
        const pendingOrdersRevenue = sV2.undelivered_amount !== undefined ? sV2.undelivered_amount : allOrders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).reduce((sum, o) => sum + (Number(o.price) || 0), 0);

        const cancelledOrdersCount = sV2.cancelled_count !== undefined ? sV2.cancelled_count : allOrders.filter((o) => o.status === 'cancelled').length;
        const cancelledOrdersRevenue = sV2.cancelled_amount !== undefined ? sV2.cancelled_amount : allOrders.filter((o) => o.status === 'cancelled').reduce((sum, o) => sum + (Number(o.price) || 0), 0);

        const deliveryRate = totalOrdersCount > 0 ? ((deliveredOrdersCount / totalOrdersCount) * 100).toFixed(1) : '0.0';
        const cancellationRate = totalOrdersCount > 0 ? ((cancelledOrdersCount / totalOrdersCount) * 100).toFixed(1) : '0.0';

        // Calcul de la répartition des commandes par Pavillon / Zone
        const locationCounts = {};
        allOrders.forEach((o) => {
            const loc = formatCleanAddress(o.delivery_address);
            locationCounts[loc] = (locationCounts[loc] || 0) + 1;
        });
        const sortedLocations = Object.entries(locationCounts).sort((a, b) => b[1] - a[1]);
        const maxLocationCount = sortedLocations.length > 0 ? sortedLocations[0][1] : 1;

        const totalPendingPayments = (pendingSubscriptionPayments || []).length;
        const totalPendingApplicants = m.totalPendingApplicants !== undefined
            ? m.totalPendingApplicants
            : ((m.pendingSellersCount || 0) + totalPendingPayments);

        return `
            <div class="flex flex-col gap-5 sm:gap-6">
                <!-- Grille Bento KPI réelles (4 Métriques Clés : 2 col mobile / 4 col desktop) -->
                <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                    <!-- Marchands certifiés -->
                    <div 
                        data-stat-target="sellers-active" 
                        title="Cliquer pour afficher la liste des marchands certifiés"
                        class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-emerald-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-slate-500 mb-2">
                            <span class="text-xs font-semibold text-slate-600 truncate group-hover:text-emerald-700 transition-colors">Marchands certifiés</span>
                            <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs shrink-0 group-hover:bg-emerald-100 transition-colors">
                                <i class="fa-solid fa-store"></i>
                            </div>
                        </div>
                        <span class="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">${m.activeSellersCount}</span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-emerald-600 mt-1">
                            <span class="flex items-center gap-1"><i class="fa-solid fa-circle-check text-[9px]"></i> Boutiques actives</span>
                            <span class="text-[10px] font-bold text-slate-400 group-hover:text-emerald-600 flex items-center gap-0.5 transition-colors">Détail <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>

                    <!-- Demandes d'ambassadeur -->
                    <div 
                        data-stat-target="ambassadors" 
                        title="Cliquer pour afficher et modérer les demandes d'ambassadeur en attente"
                        class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between relative overflow-hidden cursor-pointer group hover:border-amber-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-slate-500 mb-2">
                            <span class="text-xs font-semibold text-slate-600 truncate group-hover:text-amber-700 transition-colors">Demandes d'ambassadeur</span>
                            <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs shrink-0 group-hover:bg-amber-100 transition-colors">
                                <i class="fa-solid fa-medal"></i>
                            </div>
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">${(ambassadorReport?.pending_requests || []).length}</span>
                            ${(ambassadorReport?.pending_requests || []).length > 0 ? `
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 animate-pulse">
                                    Action requise
                                </span>
                            ` : ''}
                        </div>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-400 mt-1">
                            <span>${(ambassadorReport?.ambassadors || []).length} ambassadeur${(ambassadorReport?.ambassadors || []).length > 1 ? 's' : ''} actif${(ambassadorReport?.ambassadors || []).length > 1 ? 's' : ''}</span>
                            <span class="text-[10px] font-bold text-slate-400 group-hover:text-amber-600 flex items-center gap-0.5 transition-colors">Détail <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>

                    <!-- Total Commandes -->
                    <div 
                        data-stat-target="orders-all" 
                        title="Cliquer pour afficher la liste de toutes les commandes"
                        class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-primary hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-slate-500 mb-2">
                            <span class="text-xs font-semibold text-slate-600 truncate group-hover:text-primary transition-colors">Total Commandes</span>
                            <div class="w-8 h-8 rounded-xl bg-blue-50 text-primary flex items-center justify-center text-xs shrink-0 group-hover:bg-blue-100 transition-colors">
                                <i class="fa-solid fa-boxes-packing"></i>
                            </div>
                        </div>
                        <span class="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">${totalOrdersCount}</span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-400 mt-1">
                            <span>${Number(totalOrdersRevenue).toLocaleString('fr-FR')} FCFA brut</span>
                            <span class="text-[10px] font-bold text-slate-400 group-hover:text-primary flex items-center gap-0.5 transition-colors">Détail <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>

                    <!-- Volume Brut (Livrées + Annulées) — distinct du CA livré réel -->
                    <div 
                        data-stat-target="orders-all" 
                        title="Volume cumulé des commandes livrées et annulées (voir la carte Commandes Livrées pour le CA encaissé réel)"
                        class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-emerald-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-slate-500 mb-1.5">
                            <span class="text-xs font-semibold text-slate-600 truncate group-hover:text-emerald-700 transition-colors">Volume Brut (Livr. + Annul.)</span>
                            <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs shrink-0 group-hover:bg-emerald-100 transition-colors">
                                <i class="fa-solid fa-coins"></i>
                            </div>
                        </div>
                        <span class="font-heading font-extrabold text-xl sm:text-2xl text-emerald-600 tracking-tight tabular-nums">
                            ${Number(deliveredOrdersRevenue + cancelledOrdersRevenue).toLocaleString('fr-FR')} <span class="text-xs font-bold text-slate-500">FCFA</span>
                        </span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-600 mt-1">
                            <span><strong class="text-emerald-700">${Number(deliveredOrdersRevenue).toLocaleString('fr-FR')} F</strong> livrées • <span class="text-rose-600">${Number(cancelledOrdersRevenue).toLocaleString('fr-FR')} F</span> annulées</span>
                            <span class="text-[10px] font-bold text-slate-400 group-hover:text-emerald-600 flex items-center gap-0.5 transition-colors">Détail <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>
                </div>

                <!-- Visites Journalières -->
                <div id="admin-daily-visits-card" class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-base shrink-0">
                            <i class="fa-solid fa-eye"></i>
                        </div>
                        <div>
                            <span class="text-xs font-semibold text-slate-500 block">Visites du jour (Campus Market)</span>
                            <div class="flex items-baseline gap-2.5 flex-wrap">
                                <span class="font-heading font-extrabold text-2xl text-slate-900 tabular-nums">${Number(dailyVisitsStats.today_visits || 0).toLocaleString('fr-FR')}</span>
                                <span class="text-xs font-semibold text-indigo-600">${Number(dailyVisitsStats.today_unique || 0).toLocaleString('fr-FR')} visiteur${Number(dailyVisitsStats.today_unique || 0) > 1 ? 's' : ''} unique${Number(dailyVisitsStats.today_unique || 0) > 1 ? 's' : ''}</span>
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 text-xs">
                        <span class="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 font-semibold text-slate-700">
                            Hier : <strong>${Number(dailyVisitsStats.yesterday_visits || 0).toLocaleString('fr-FR')}</strong>
                        </span>
                        <span class="px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70 font-semibold text-indigo-900">
                            7 derniers jours : <strong>${Number(dailyVisitsStats.last_7_days_visits || 0).toLocaleString('fr-FR')}</strong>
                        </span>
                    </div>
                </div>

                <!-- Décomposition des Flux : Livrées, En attente, Annulées -->
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                    <!-- Livrées (CA réel) -->
                    <div 
                        data-stat-target="orders-delivered"
                        title="Cliquer pour afficher les commandes livrées"
                        class="bg-gradient-to-br from-white to-emerald-50/50 p-4 sm:p-5 rounded-2xl border border-emerald-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-emerald-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-emerald-800 mb-1">
                            <span class="text-xs font-bold flex items-center gap-1.5">
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                                Commandes Livrées (CA Réel)
                            </span>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                ${deliveryRate}%
                            </span>
                        </div>
                        <span class="font-heading font-extrabold text-xl sm:text-2xl text-emerald-700 tracking-tight tabular-nums mt-1">
                            ${Number(deliveredOrdersRevenue).toLocaleString('fr-FR')} <span class="text-xs font-bold text-slate-500">FCFA</span>
                        </span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-500 mt-2 pt-2 border-t border-emerald-100">
                            <span>${deliveredOrdersCount} commande${deliveredOrdersCount > 1 ? 's' : ''} encaissée${deliveredOrdersCount > 1 ? 's' : ''}</span>
                            <span class="text-[10px] font-bold text-emerald-700 group-hover:underline flex items-center gap-0.5">Voir livrées <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>

                    <!-- En attente (En cours) -->
                    <div 
                        data-stat-target="orders-pending"
                        title="Cliquer pour afficher les commandes en attente de livraison"
                        class="bg-gradient-to-br from-white to-amber-50/50 p-4 sm:p-5 rounded-2xl border border-amber-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-amber-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-amber-800 mb-1">
                            <span class="text-xs font-bold flex items-center gap-1.5">
                                <span class="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></span>
                                En Attente & En Cours
                            </span>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                                ${pendingOrdersCount} commande${pendingOrdersCount > 1 ? 's' : ''}
                            </span>
                        </div>
                        <span class="font-heading font-extrabold text-xl sm:text-2xl text-amber-700 tracking-tight tabular-nums mt-1">
                            ${Number(pendingOrdersRevenue).toLocaleString('fr-FR')} <span class="text-xs font-bold text-slate-500">FCFA</span>
                        </span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-500 mt-2 pt-2 border-t border-amber-100">
                            <span>En cours de traitement/livraison</span>
                            <span class="text-[10px] font-bold text-amber-700 group-hover:underline flex items-center gap-0.5">Voir en attente <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>

                    <!-- Annulées -->
                    <div 
                        data-stat-target="orders-cancelled"
                        title="Cliquer pour afficher les commandes annulées"
                        class="bg-gradient-to-br from-white to-rose-50/50 p-4 sm:p-5 rounded-2xl border border-rose-200/80 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-rose-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between text-rose-800 mb-1">
                            <span class="text-xs font-bold flex items-center gap-1.5">
                                <span class="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
                                Commandes Annulées
                            </span>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                                ${cancellationRate}%
                            </span>
                        </div>
                        <span class="font-heading font-extrabold text-xl sm:text-2xl text-rose-700 tracking-tight tabular-nums mt-1">
                            ${Number(cancelledOrdersRevenue).toLocaleString('fr-FR')} <span class="text-xs font-bold text-slate-500">FCFA</span>
                        </span>
                        <div class="flex items-center justify-between text-[11px] font-medium text-slate-500 mt-2 pt-2 border-t border-rose-100">
                            <span>${cancelledOrdersCount} commande${cancelledOrdersCount > 1 ? 's' : ''} non aboutie${cancelledOrdersCount > 1 ? 's' : ''}</span>
                            <span class="text-[10px] font-bold text-rose-700 group-hover:underline flex items-center gap-0.5">Voir annulées <i class="fa-solid fa-chevron-right text-[8px]"></i></span>
                        </div>
                    </div>
                </div>
                </div>

                <!-- Analyse Financière et Modèle Économique UIDT -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div 
                        data-stat-target="sellers-active" 
                        title="Cliquer pour gérer les marchands et leurs abonnements"
                        class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-indigo-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between gap-3">
                            <div class="flex items-center gap-2.5">
                                <div class="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs shrink-0 group-hover:bg-indigo-100 transition-colors">
                                    <i class="fa-solid fa-hand-holding-dollar"></i>
                                </div>
                                <div>
                                    <h3 class="font-heading font-bold text-sm text-slate-900 group-hover:text-indigo-700 transition-colors">Abonnements Plateforme</h3>
                                    <p class="text-xs text-slate-500">${m.activePaidSellersCount || 0} payant(s) • ${m.decouverteSellersCount || m.trialSellersCount || 0} Découverte</p>
                                </div>
                            </div>
                            <span class="font-heading font-extrabold text-lg text-indigo-600 tabular-nums">
                                ${Number(m.totalSubscriptionRevenue || 0).toLocaleString('fr-FR')} FCFA
                            </span>
                        </div>
                        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span class="text-[11px] text-slate-400">Recettes réelles (${m.activePaidSellersCount || 0} abonnement${(m.activePaidSellersCount || 0) > 1 ? 's' : ''} actif${(m.activePaidSellersCount || 0) > 1 ? 's' : ''})</span>
                            <span class="text-xs font-bold text-primary group-hover:text-primary-hover flex items-center gap-1">
                                <span>Gérer</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </span>
                        </div>
                    </div>

                    <div 
                        data-stat-target="orders-delivered" 
                        title="Cliquer pour analyser les transactions livrées"
                        class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between cursor-pointer group hover:border-emerald-400 hover:shadow-md transition-all active:scale-[0.99]"
                    >
                        <div class="flex items-center justify-between gap-3">
                            <div class="flex items-center gap-2.5">
                                <div class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs shrink-0 group-hover:bg-emerald-100 transition-colors">
                                    <i class="fa-solid fa-chart-line"></i>
                                </div>
                                <div>
                                    <h3 class="font-heading font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors">Volume d'Affaires Brut (GMV)</h3>
                                    <p class="text-xs text-slate-500">${deliveredOrdersCount} commande${deliveredOrdersCount > 1 ? 's' : ''} livrée${deliveredOrdersCount > 1 ? 's' : ''}</p>
                                </div>
                            </div>
                            <span class="font-heading font-extrabold text-lg text-emerald-600 tabular-nums">
                                ${Number(m.totalDeliveredRevenue).toLocaleString('fr-FR')} FCFA
                            </span>
                        </div>
                        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span class="text-[11px] text-slate-400">Transactions Pavillon-à-Pavillon</span>
                            <span class="text-xs font-bold text-primary group-hover:text-primary-hover flex items-center gap-1">
                                <span>Consulter</span>
                                <i class="fa-solid fa-arrow-right text-[10px]"></i>
                            </span>
                        </div>
                    </div>
                </div>

                <!-- Bento Card : Podium Top 3 Classement Vendeurs -->
                <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col gap-4">
                    <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 pb-3">
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs shrink-0">
                                <i class="fa-solid fa-trophy"></i>
                            </div>
                            <div>
                                <h3 class="font-heading font-bold text-sm text-slate-900">Podium & Classement Marchands</h3>
                                <p class="text-xs text-slate-500">Autorité méritocratique calculée par le SuperAdmin (Livraisons, Fiabilité, Qualité)</p>
                            </div>
                        </div>
                        <button 
                            type="button" 
                            data-jump-tab="classement" 
                            class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                        >
                            <span>Voir le classement complet</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>

                    ${adminLeaderboardData.length === 0 ? `
                        <div class="py-6 text-center text-slate-400 text-xs">
                            <i class="fa-solid fa-trophy text-2xl text-slate-300 mb-1.5 block"></i>
                            Aucun marchand classé pour le moment.
                        </div>
                    ` : `
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            ${adminLeaderboardData.slice(0, 3).map((s, idx) => {
                                const medals = ['🥇', '🥈', '🥉'];
                                const borderColors = ['border-amber-200 bg-amber-50/40', 'border-slate-200 bg-slate-50/40', 'border-orange-200 bg-orange-50/40'];
                                const medal = medals[idx] || `#${idx + 1}`;
                                return `
                                    <div class="p-3.5 rounded-xl border ${borderColors[idx] || 'border-slate-100 bg-slate-50/30'} flex flex-col justify-between gap-3">
                                        <div class="flex items-center justify-between gap-2">
                                            <span class="text-lg font-black">${medal}</span>
                                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${s.tier?.badgeClass || 'bg-slate-100 text-slate-700'}">
                                                ${escapeHTML(s.tier?.name || 'Bronze')}
                                            </span>
                                        </div>
                                        <div class="min-w-0">
                                            <span class="font-bold text-xs text-slate-900 block truncate">${escapeHTML(s.shopName)}</span>
                                            <span class="text-[11px] text-slate-500 block truncate">${escapeHTML(s.prenom || '')} ${escapeHTML(s.nom || '')}</span>
                                        </div>
                                        <div class="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60">
                                            <span class="font-extrabold text-amber-700 tabular-nums">${s.points} pts</span>
                                            <span class="text-[10px] text-slate-500 font-medium">${s.deliveredCount} livrée${s.deliveredCount > 1 ? 's' : ''}</span>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>

                <!-- Répartition Géographique des Commandes (Pavillons & Campus UIDT) -->
                <div class="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col gap-4">
                    <div class="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 pb-3">
                        <div class="flex items-center gap-2.5">
                            <div class="w-8 h-8 rounded-xl bg-blue-50 text-primary flex items-center justify-center text-xs shrink-0">
                                <i class="fa-solid fa-chart-column"></i>
                            </div>
                            <div>
                                <h3 class="font-heading font-bold text-sm text-slate-900">Répartition Logistique par Pavillon / Zone</h3>
                                <p class="text-xs text-slate-500">Volume de commandes par destination sur le campus UIDT (Cliquer pour filtrer)</p>
                            </div>
                        </div>
                        <span class="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                            ${allOrders.length} commande${allOrders.length > 1 ? 's' : ''} au total
                        </span>
                    </div>

                    ${sortedLocations.length === 0 ? `
                        <div class="py-8 text-center text-slate-400 text-xs">
                            <i class="fa-solid fa-map-location-dot text-2xl text-slate-300 mb-1.5 block"></i>
                            Aucune commande enregistrée pour établir la répartition géographique.
                        </div>
                    ` : `
                        <div class="flex flex-col gap-2 pt-1">
                            ${sortedLocations.slice(0, 6).map(([locName, count], idx) => {
                                const percent = Math.round((count / (allOrders.length || 1)) * 100);
                                const barPercent = Math.max(8, Math.round((count / maxLocationCount) * 100));
                                const isTop = idx === 0;

                                return `
                                    <div 
                                        data-stat-pavillon="${escapeHTML(locName)}" 
                                        title="Cliquer pour afficher les commandes expédiées à ${escapeHTML(locName)}"
                                        class="flex flex-col gap-1.5 p-2 rounded-xl cursor-pointer hover:bg-slate-50 transition-all group active:scale-[0.99]"
                                    >
                                        <div class="flex items-center justify-between text-xs">
                                            <span class="font-semibold text-slate-800 flex items-center gap-2 truncate max-w-[70%] group-hover:text-primary transition-colors">
                                                <i class="fa-solid fa-location-dot text-[11px] ${isTop ? 'text-primary' : 'text-slate-400 group-hover:text-primary'}"></i>
                                                <span class="truncate">${escapeHTML(locName)}</span>
                                            </span>
                                            <div class="flex items-center gap-2 shrink-0">
                                                <span class="font-bold text-slate-900 tabular-nums">${count} cmd</span>
                                                <span class="text-[11px] font-bold ${isTop ? 'text-primary bg-primary/10' : 'text-slate-500 bg-slate-100 group-hover:bg-primary/10 group-hover:text-primary'} tabular-nums px-2 py-0.5 rounded-md transition-colors">(${percent}%)</span>
                                                <i class="fa-solid fa-chevron-right text-[9px] text-slate-300 group-hover:text-primary transition-colors"></i>
                                            </div>
                                        </div>
                                        <div class="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                            <div class="h-full rounded-full transition-all duration-500 ${isTop ? 'bg-primary' : 'bg-slate-300 group-hover:bg-primary/70'}" style="width: ${barPercent}%"></div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>

                <!-- Raccourcis Opérationnels et Actions Rapides -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <button data-jump-tab="classement" class="p-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-amber-400 hover:shadow-card transition-all text-left flex items-center gap-3 group active:scale-95 cursor-pointer min-h-[44px]">
                        <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
                            <i class="fa-solid fa-trophy"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <span class="font-heading font-bold text-xs sm:text-sm text-slate-900 block truncate group-hover:text-amber-700 transition-colors">Classement Vendeurs</span>
                            <span class="text-[11px] text-slate-500 block truncate">${adminLeaderboardData.length} marchands classés</span>
                        </div>
                        <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:text-amber-600 transition-colors"></i>
                    </button>

                    <button data-jump-tab="sellers" class="p-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-primary/40 hover:shadow-card transition-all text-left flex items-center gap-3 group active:scale-95 cursor-pointer min-h-[44px]">
                        <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
                            <i class="fa-solid fa-user-plus"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <span class="font-heading font-bold text-xs sm:text-sm text-slate-900 block truncate group-hover:text-primary transition-colors">Candidatures</span>
                            <span class="text-[11px] text-slate-500 block truncate">${m.pendingSellersCount} en attente</span>
                        </div>
                        <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:text-primary transition-colors"></i>
                    </button>

                    <button data-jump-tab="accounts" class="p-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-primary/40 hover:shadow-card transition-all text-left flex items-center gap-3 group active:scale-95 cursor-pointer min-h-[44px]">
                        <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
                            <i class="fa-solid fa-id-card-clip"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <span class="font-heading font-bold text-xs sm:text-sm text-slate-900 block truncate group-hover:text-primary transition-colors">Gestion Comptes</span>
                            <span class="text-[11px] text-slate-500 block truncate">${allProfiles.length || 0} profils</span>
                        </div>
                        <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:text-primary transition-colors"></i>
                    </button>

                    <button data-jump-tab="locations" class="p-3.5 bg-white rounded-2xl border border-slate-200/80 hover:border-primary/40 hover:shadow-card transition-all text-left flex items-center gap-3 group active:scale-95 cursor-pointer min-h-[44px]">
                        <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
                            <i class="fa-solid fa-map-location-dot"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <span class="font-heading font-bold text-xs sm:text-sm text-slate-900 block truncate group-hover:text-primary transition-colors">Zones Livraison</span>
                            <span class="text-[11px] text-slate-500 block truncate">${deliveryLocations.length} lieux</span>
                        </div>
                        <i class="fa-solid fa-chevron-right text-slate-300 text-xs group-hover:text-primary transition-colors"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function renderAccountsTab() {
        const query = (accountSearchQuery || '').toLowerCase().trim();
        const matchesQuery = (p) => {
            if (!query) return true;
            return (
                (p.prenom || '').toLowerCase().includes(query) ||
                (p.nom || '').toLowerCase().includes(query) ||
                (p.telephone || '').toLowerCase().includes(query) ||
                (p.email || '').toLowerCase().includes(query) ||
                (p.role || '').toLowerCase().includes(query)
            );
        };

        const filtered = allProfiles.filter((p) => {
            if (!matchesQuery(p)) return false;
            const suspended = isSellerSuspended(p);
            if (accountRoleFilter === 'acheteur') return p.role === 'acheteur';
            if (accountRoleFilter === 'vendeur') return (p.role === 'vendeur' || p.role === 'vendeur_pending') && !suspended;
            if (accountRoleFilter === 'superadmin') return p.role === 'superadmin';
            if (accountRoleFilter === 'suspendu') return suspended;
            return true;
        });

        return `
            <div class="flex flex-col gap-5">
                <!-- Barre d'outils comptes -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div class="relative flex-1 max-w-md">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                            type="text" 
                            id="admin-account-search" 
                            placeholder="Rechercher par nom, téléphone, email..." 
                            value="${escapeHTML(accountSearchQuery)}"
                            class="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[40px]"
                        >
                        ${accountSearchQuery ? `
                            <button id="btn-clear-account-search" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                <i class="fa-solid fa-circle-xmark text-xs"></i>
                            </button>
                        ` : ''}
                    </div>

                    <div class="flex items-center gap-2 flex-wrap">
                        <!-- Filtres rôles -->
                        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                            <button type="button" data-account-filter="all" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${accountRoleFilter === 'all' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                Tous (${allProfiles.length})
                            </button>
                            <button type="button" data-account-filter="acheteur" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${accountRoleFilter === 'acheteur' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                Acheteurs
                            </button>
                            <button type="button" data-account-filter="vendeur" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${accountRoleFilter === 'vendeur' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                Vendeurs
                            </button>
                            <button type="button" data-account-filter="suspendu" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${accountRoleFilter === 'suspendu' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                Suspendus
                            </button>
                            <button type="button" data-account-filter="superadmin" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${accountRoleFilter === 'superadmin' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                SuperAdmin
                            </button>
                        </div>

                        <!-- Créer un compte -->
                        <button type="button" id="btn-open-create-account-modal" class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] bg-primary text-white hover:bg-primary-dark shadow-xs flex items-center gap-1.5 shrink-0">
                            <i class="fa-solid fa-user-plus text-xs"></i>
                            <span>Créer un compte</span>
                        </button>

                        <!-- Export CSV -->
                        <button type="button" id="btn-export-accounts-csv" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80 flex items-center gap-1.5 shrink-0">
                            <i class="fa-solid fa-file-csv text-emerald-600 text-sm"></i>
                            <span class="hidden sm:inline">Exporter CSV</span>
                            <span class="sm:hidden">CSV</span>
                        </button>
                    </div>
                </div>

                <!-- Liste des comptes -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h2 class="font-heading font-extrabold text-base text-slate-900">Comptes Utilisateurs</h2>
                            <p class="text-xs text-slate-500">Supervision des rôles et statuts d'accès de la plateforme</p>
                        </div>
                        <span class="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full">${filtered.length} compte${filtered.length > 1 ? 's' : ''}</span>
                    </div>

                    ${filtered.length === 0 ? `
                        <div class="text-center py-12 text-slate-400 text-xs">Aucun compte ne correspond à votre filtre.</div>
                    ` : `
                        <!-- Version Desktop (Tableau HTML stylisé) -->
                        <div class="hidden md:block overflow-x-auto">
                            <table class="w-full text-left text-xs border-collapse">
                                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-200/80">
                                    <tr>
                                        <th class="py-3 px-4">Utilisateur</th>
                                        <th class="py-3 px-4">Rôle</th>
                                        <th class="py-3 px-4">Téléphone</th>
                                        <th class="py-3 px-4">Inscription</th>
                                        <th class="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${filtered.map((prof) => {
                                        const suspended = isSellerSuspended(prof);
                                        const isSelf = currentAdmin?.id === prof.id;

                                        return `
                                            <tr class="even:bg-slate-50/40 hover:bg-slate-50/80 transition-colors">
                                                <td class="py-3 px-4">
                                                    <div class="flex items-center gap-3">
                                                        <div class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                                            suspended ? 'bg-rose-100 text-rose-700' : prof.role === 'superadmin' ? 'bg-primary text-white shadow-xs' : prof.role === 'vendeur' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                                                        }">
                                                            ${escapeHTML(((prof.prenom?.[0] || '') + (prof.nom?.[0] || '')).toUpperCase() || 'U')}
                                                        </div>
                                                        <div class="min-w-0">
                                                            <div class="flex items-center gap-1.5">
                                                                <span class="font-bold text-slate-900 block truncate">${escapeHTML(prof.prenom || '')} ${escapeHTML(prof.nom || '')}</span>
                                                                ${isSelf ? `<span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-primary/10 text-primary">Vous</span>` : ''}
                                                            </div>
                                                            ${prof.email ? `<span class="text-[11px] text-slate-400 block truncate">${escapeHTML(prof.email)}</span>` : ''}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td class="py-3 px-4">
                                                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                        suspended ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                                        prof.role === 'superadmin' ? 'bg-primary text-white font-extrabold shadow-xs' :
                                                        prof.role === 'vendeur' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                                        prof.role === 'vendeur_pending' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                                                        'bg-primary/10 text-primary border border-primary/20'
                                                    }">
                                                        ${suspended ? 'Suspendu' : prof.role === 'superadmin' ? 'SuperAdmin' : prof.role === 'vendeur' ? 'Vendeur' : prof.role === 'vendeur_pending' ? 'Candidat' : 'Acheteur'}
                                                    </span>
                                                </td>
                                                <td class="py-3 px-4 text-slate-600">
                                                    ${escapeHTML(prof.telephone || 'Non renseigné')}
                                                </td>
                                                <td class="py-3 px-4 text-slate-400 text-[11px]">
                                                    ${prof.created_at ? new Date(prof.created_at).toLocaleDateString('fr-FR') : '-'}
                                                </td>
                                                <td class="py-3 px-4 text-right">
                                                    ${prof.role === 'superadmin' ? `
                                                        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200/90 shadow-xs select-none">
                                                            <i class="fa-solid fa-shield-halved text-primary"></i> SuperAdmin Protégé
                                                        </span>
                                                    ` : (!isSelf ? `
                                                        <div class="flex items-center justify-end gap-1.5">
                                                            <button 
                                                                type="button" 
                                                                data-action="toggle-account-suspend" 
                                                                data-id="${prof.id}" 
                                                                data-suspended="${suspended ? 'true' : 'false'}"
                                                                class="px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                                                    suspended ? 'bg-emerald-600 text-white' : 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                                                                }"
                                                            >
                                                                ${suspended ? 'Réactiver' : 'Suspendre'}
                                                            </button>
                                                            <button 
                                                                type="button" 
                                                                data-action="change-account-role" 
                                                                data-id="${prof.id}" 
                                                                data-current-role="${prof.role}" 
                                                                data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                                class="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                                                            >
                                                                Rôle
                                                            </button>
                                                            ${prof.ambassador_status !== 'approved' ? `
                                                                <button
                                                                    type="button"
                                                                    data-action="make-ambassador"
                                                                    data-id="${prof.id}"
                                                                    data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                                    class="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer"
                                                                    title="Nommer directement ambassadeur"
                                                                >
                                                                    + Ambassadeur
                                                                </button>
                                                            ` : `<span class="px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold">${escapeHTML(prof.ambassador_code || 'Ambassadeur')}</span>`}
                                                            <button 
                                                                type="button" 
                                                                data-action="delete-account" 
                                                                data-id="${prof.id}" 
                                                                data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                                class="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors flex items-center justify-center cursor-pointer"
                                                                title="Supprimer définitivement"
                                                            >
                                                                <i class="fa-solid fa-trash-can text-xs"></i>
                                                            </button>
                                                        </div>
                                                    ` : '')}
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>

                        <!-- Version Mobile (< md) : Cartes compactes avec zones tactiles confortables -->
                        <div class="md:hidden flex flex-col divide-y divide-slate-100 p-3">
                            ${filtered.map((prof) => {
                                const suspended = isSellerSuspended(prof);
                                const isSelf = currentAdmin?.id === prof.id;

                                return `
                                    <div class="py-3 flex flex-col gap-2.5">
                                        <div class="flex items-center gap-3">
                                            <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                                suspended ? 'bg-rose-100 text-rose-700' : prof.role === 'superadmin' ? 'bg-primary text-white shadow-xs' : prof.role === 'vendeur' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-700'
                                            }">
                                                ${escapeHTML(((prof.prenom?.[0] || '') + (prof.nom?.[0] || '')).toUpperCase() || 'U')}
                                            </div>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex items-center gap-1.5 flex-wrap">
                                                    <span class="font-bold text-slate-900 text-sm truncate">${escapeHTML(prof.prenom || '')} ${escapeHTML(prof.nom || '')}</span>
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                        suspended ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                                        prof.role === 'superadmin' ? 'bg-primary text-white font-extrabold shadow-xs' :
                                                        prof.role === 'vendeur' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                                        'bg-primary/10 text-primary border border-primary/20'
                                                    }">
                                                        ${suspended ? 'Suspendu' : prof.role === 'superadmin' ? 'SuperAdmin' : prof.role === 'vendeur' ? 'Vendeur' : 'Acheteur'}
                                                    </span>
                                                    ${isSelf ? `<span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-primary/10 text-primary">Vous</span>` : ''}
                                                </div>
                                                <div class="text-xs text-slate-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                                    <span><i class="fa-solid fa-phone text-[9px] mr-1"></i>${escapeHTML(prof.telephone || 'Non renseigné')}</span>
                                                    ${prof.email ? `<span>•</span><span class="truncate">${escapeHTML(prof.email)}</span>` : ''}
                                                </div>
                                            </div>
                                        </div>

                                        ${prof.role === 'superadmin' ? `
                                            <div class="pt-1 flex items-center justify-center py-2 px-3 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200/90 shadow-xs select-none">
                                                <i class="fa-solid fa-shield-halved text-primary mr-1.5"></i> Compte SuperAdmin Protégé
                                            </div>
                                        ` : (!isSelf ? `
                                            <div class="flex items-center gap-2 pt-1">
                                                <button 
                                                    type="button" 
                                                    data-action="toggle-account-suspend" 
                                                    data-id="${prof.id}" 
                                                    data-suspended="${suspended ? 'true' : 'false'}"
                                                    class="flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all min-h-[44px] active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 ${
                                                        suspended ? 'bg-emerald-600 text-white' : 'border border-rose-200 text-rose-600 bg-rose-50/50'
                                                    }"
                                                >
                                                    <i class="fa-solid ${suspended ? 'fa-rotate-left' : 'fa-ban'} text-[11px]"></i>
                                                    <span>${suspended ? 'Réactiver' : 'Suspendre'}</span>
                                                </button>
                                                <button 
                                                    type="button" 
                                                    data-action="change-account-role" 
                                                    data-id="${prof.id}" 
                                                    data-current-role="${prof.role}" 
                                                    data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                    class="py-2 px-3.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold min-h-[44px] cursor-pointer"
                                                >
                                                    Rôle
                                                </button>
                                                ${prof.ambassador_status !== 'approved' ? `
                                                    <button
                                                        type="button"
                                                        data-action="make-ambassador"
                                                        data-id="${prof.id}"
                                                        data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                        class="py-2 px-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-bold min-h-[44px] cursor-pointer"
                                                    >
                                                        + Ambassadeur
                                                    </button>
                                                ` : ''}
                                                <button 
                                                    type="button" 
                                                    data-action="delete-account" 
                                                    data-id="${prof.id}" 
                                                    data-name="${escapeHTML(prof.prenom)} ${escapeHTML(prof.nom)}"
                                                    class="w-11 h-11 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                                                    title="Supprimer"
                                                >
                                                    <i class="fa-solid fa-trash-can text-xs"></i>
                                                </button>
                                            </div>
                                        ` : '')}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderSellersTab() {
        const query = (sellerSearchQuery || '').toLowerCase().trim();
        const matchesQuery = (s) => {
            if (!query) return true;
            return (
                (s.prenom || '').toLowerCase().includes(query) ||
                (s.nom || '').toLowerCase().includes(query) ||
                (s.telephone || '').toLowerCase().includes(query) ||
                (s.shop_name || '').toLowerCase().includes(query) ||
                (s.email || '').toLowerCase().includes(query)
            );
        };

        const totalPending = pendingSellers.length;
        const totalPendingPayments = pendingSubscriptionPayments.length;
        const activeCount = activeSellers.filter((s) => !isSellerSuspended(s)).length;
        const suspendedCount = activeSellers.filter((s) => isSellerSuspended(s)).length;
        const totalAccounts = totalPending + activeSellers.length;

        const filteredPending = pendingSellers.filter(matchesQuery);
        const filteredPendingPayments = pendingSubscriptionPayments.filter((p) => {
            if (!query) return true;
            const prof = p.seller || p.profiles || {};
            const ref = p.transaction_reference || p.provider_session_id || p.metadata?.transaction_ref || '';
            const phone = p.customer_phone || p.metadata?.payer_phone || prof.telephone || '';
            return (
                (prof.prenom || '').toLowerCase().includes(query) ||
                (prof.nom || '').toLowerCase().includes(query) ||
                (prof.shop_name || '').toLowerCase().includes(query) ||
                ref.toLowerCase().includes(query) ||
                phone.toLowerCase().includes(query)
            );
        });
        const sellerStatsMap = buildAllSellersStatsMap(allOrders);

        const filteredActive = activeSellers.filter((s) => {
            if (!matchesQuery(s)) return false;
            const suspended = isSellerSuspended(s);
            if (sellerFilterTab === 'active') return !suspended;
            if (sellerFilterTab === 'suspended') return suspended;
            return true;
        });

        // Tri des marchands actifs (Chiffre d'Affaires Réel = Livrées + Annulées)
        filteredActive.sort((a, b) => {
            const statA = sellerStatsMap[a.id] || { totalOrders: 0, deliveredAmount: 0, realRevenue: 0 };
            const statB = sellerStatsMap[b.id] || { totalOrders: 0, deliveredAmount: 0, realRevenue: 0 };

            const revA = statA.realRevenue !== undefined ? statA.realRevenue : ((statA.deliveredAmount || 0) + (statA.cancelledAmount || 0));
            const revB = statB.realRevenue !== undefined ? statB.realRevenue : ((statB.deliveredAmount || 0) + (statB.cancelledAmount || 0));

            if (sellerSortBy === 'points_desc' || sellerSortBy === 'ranking_desc') {
                const ptsA = statA.points !== undefined ? statA.points : Math.max(0, (statA.deliveredCount || 0) * 10 - (statA.cancelledCount || 0) * 5);
                const ptsB = statB.points !== undefined ? statB.points : Math.max(0, (statB.deliveredCount || 0) * 10 - (statB.cancelledCount || 0) * 5);
                if (ptsB !== ptsA) return ptsB - ptsA;
                return revB - revA;
            }
            if (sellerSortBy === 'ca_desc') {
                if (revB !== revA) {
                    return revB - revA;
                }
                return statB.totalOrders - statA.totalOrders;
            }
            if (sellerSortBy === 'orders_desc') {
                if (statB.totalOrders !== statA.totalOrders) {
                    return statB.totalOrders - statA.totalOrders;
                }
                return revB - revA;
            }
            if (sellerSortBy === 'name_asc') {
                const nameA = (a.shop_name || `${a.prenom || ''} ${a.nom || ''}`).toLowerCase();
                const nameB = (b.shop_name || `${b.prenom || ''} ${b.nom || ''}`).toLowerCase();
                return nameA.localeCompare(nameB);
            }
            return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        });

        const showPaymentsSection = (sellerFilterTab === 'all' || sellerFilterTab === 'payments' || sellerFilterTab === 'pending') && (filteredPendingPayments.length > 0 || sellerFilterTab === 'payments');
        const showPendingSection = sellerFilterTab !== 'payments' && (sellerFilterTab === 'all' || sellerFilterTab === 'pending') && (filteredPending.length > 0 || sellerFilterTab === 'pending');
        const showActiveSection = sellerFilterTab !== 'payments' && (sellerFilterTab === 'all' || sellerFilterTab === 'active' || sellerFilterTab === 'suspended');

        return `
            <div class="flex flex-col gap-5">
                <!-- Barre d'outils marchands -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div class="relative flex-1 max-w-md">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                            type="text" 
                            id="admin-seller-search" 
                            placeholder="Rechercher nom, boutique, référence, téléphone..." 
                            value="${escapeHTML(sellerSearchQuery)}"
                            class="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[40px]"
                        >
                        ${sellerSearchQuery ? `
                            <button id="btn-clear-seller-search" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                <i class="fa-solid fa-circle-xmark text-xs"></i>
                            </button>
                        ` : ''}
                    </div>

                    <div class="flex items-center gap-2 flex-wrap">
                        <!-- Sélecteur de tri par CA / Commandes / Nom -->
                        <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs min-h-[36px]">
                            <i class="fa-solid fa-arrow-down-wide-short text-slate-400 text-[11px]"></i>
                            <label for="admin-seller-sort" class="text-[11px] font-semibold text-slate-500 whitespace-nowrap hidden sm:inline">Tri :</label>
                            <select id="admin-seller-sort" class="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer">
                                <option value="points_desc" ${sellerSortBy === 'points_desc' ? 'selected' : ''}>🏆 Classement (Top Points)</option>
                                <option value="ca_desc" ${sellerSortBy === 'ca_desc' ? 'selected' : ''}>Top CA Réalisé</option>
                                <option value="orders_desc" ${sellerSortBy === 'orders_desc' ? 'selected' : ''}>Plus de commandes</option>
                                <option value="name_asc" ${sellerSortBy === 'name_asc' ? 'selected' : ''}>Nom (A-Z)</option>
                                <option value="recent" ${sellerSortBy === 'recent' ? 'selected' : ''}>Récents d'abord</option>
                            </select>
                        </div>

                        <!-- Filtres statut -->
                        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                            <button type="button" data-seller-filter="all" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${sellerFilterTab === 'all' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                Tous (${totalAccounts})
                            </button>
                            <button type="button" data-seller-filter="payments" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] flex items-center gap-1.5 ${sellerFilterTab === 'payments' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <i class="fa-solid fa-receipt text-[11px] ${sellerFilterTab === 'payments' ? 'text-white' : 'text-emerald-600'}"></i>
                                <span>Paiements</span>
                                ${totalPendingPayments > 0 ? `
                                    <span class="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${sellerFilterTab === 'payments' ? 'bg-white/20 text-white' : 'bg-amber-400 text-slate-950 animate-pulse'}">${totalPendingPayments}</span>
                                ` : ''}
                            </button>
                            <button type="button" data-seller-filter="pending" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] flex items-center gap-1.5 ${sellerFilterTab === 'pending' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <span>En attente</span>
                                <span class="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${sellerFilterTab === 'pending' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}">${totalPending + totalPendingPayments}</span>
                            </button>
                            <button type="button" data-seller-filter="active" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] flex items-center gap-1.5 ${sellerFilterTab === 'active' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <span>Actifs</span>
                                <span class="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${sellerFilterTab === 'active' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}">${activeCount}</span>
                            </button>
                            <button type="button" data-seller-filter="suspended" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] flex items-center gap-1.5 ${sellerFilterTab === 'suspended' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                                <span>Suspendus</span>
                                <span class="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${sellerFilterTab === 'suspended' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}">${suspendedCount}</span>
                            </button>
                        </div>

                        <!-- Export CSV -->
                        <button type="button" id="btn-export-sellers-csv" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80 flex items-center gap-1.5 shrink-0">
                            <i class="fa-solid fa-file-csv text-emerald-600 text-sm"></i>
                            <span class="hidden sm:inline">Exporter CSV</span>
                            <span class="sm:hidden">CSV</span>
                        </button>
                    </div>
                </div>

                ${totalPendingPayments > 0 && sellerFilterTab !== 'payments' ? `
                    <!-- Bannière alerte paiements en attente -->
                    <div class="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                        <div class="flex items-start sm:items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center text-sm font-black shrink-0 animate-pulse">
                                <i class="fa-solid fa-receipt"></i>
                            </div>
                            <div>
                                <h4 class="font-heading font-extrabold text-xs sm:text-sm text-slate-900">
                                    ${totalPendingPayments} preuve${totalPendingPayments > 1 ? 's' : ''} de paiement SasPay en attente de vérification
                                </h4>
                                <p class="text-[11px] text-slate-600">
                                    Des marchands ont soumis leur référence de transaction pour activer leur abonnement 30 jours.
                                </p>
                            </div>
                        </div>
                        <button 
                            type="button" 
                            data-seller-filter="payments" 
                            class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-slate-950 font-extrabold text-xs transition-all cursor-pointer shadow-xs whitespace-nowrap self-start sm:self-auto"
                        >
                            Vérifier (${totalPendingPayments})
                        </button>
                    </div>
                ` : ''}

                ${showPaymentsSection ? `
                    <!-- Paiements SasPay en attente -->
                    <div class="bg-white rounded-2xl border border-amber-200/90 shadow-xs p-4 sm:p-5 flex flex-col gap-3.5">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <div class="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center text-xs">
                                    <i class="fa-solid fa-receipt"></i>
                                </div>
                                <div>
                                    <h2 class="font-heading font-extrabold text-base text-slate-900">Paiements d'Abonnement en Attente</h2>
                                    <p class="text-xs text-slate-500">Validation manuelle des preuves de règlement SasPay / Mobile Money</p>
                                </div>
                            </div>
                            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${filteredPendingPayments.length > 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-600'}">
                                ${filteredPendingPayments.length}
                            </span>
                        </div>

                        ${renderPendingPaymentsList(filteredPendingPayments)}
                    </div>
                ` : ''}

                ${showPendingSection ? `
                    <!-- Demandes en attente -->
                    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 sm:p-5 flex flex-col gap-3.5">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <h2 class="font-heading font-extrabold text-base text-slate-900">Demandes d'adhésion Vendeurs</h2>
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${filteredPending.length > 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-600'}">
                                    ${filteredPending.length}
                                </span>
                            </div>
                        </div>

                        ${renderPendingSellersList(filteredPending)}
                    </div>
                ` : ''}

                ${showActiveSection ? `
                    <!-- Marchands enregistrés -->
                    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                            <div>
                                <h2 class="font-heading font-extrabold text-base text-slate-900">
                                    ${sellerFilterTab === 'suspended' ? 'Marchands Suspendus' : sellerFilterTab === 'active' ? 'Marchands Actifs' : 'Marchands Enregistrés'}
                                </h2>
                                <p class="text-xs text-slate-500">Supervision, disponibilité de boutique et modération</p>
                            </div>
                            <span class="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full">${filteredActive.length} compte${filteredActive.length > 1 ? 's' : ''}</span>
                        </div>

                        ${renderActiveSellersList(filteredActive)}
                    </div>
                ` : ''}
            </div>
        `;
    }

    function renderPendingPaymentsList(list = pendingSubscriptionPayments) {
        if (list.length === 0) {
            return `
                <div class="text-center py-8 text-slate-400">
                    <i class="fa-solid fa-circle-check text-emerald-500 text-2xl mb-1 block"></i>
                    <p class="text-xs font-semibold">Aucun paiement d'abonnement en attente de validation.</p>
                </div>
            `;
        }

        return `
            <!-- Version Desktop (Tableau) -->
            <div class="hidden md:block overflow-x-auto">
                <table class="w-full text-left text-xs border-collapse">
                    <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-200/80">
                        <tr>
                            <th class="py-3 px-4">Marchand</th>
                            <th class="py-3 px-4">Montant & Formule</th>
                            <th class="py-3 px-4">Opérateur & Réf</th>
                            <th class="py-3 px-4">Contact</th>
                            <th class="py-3 px-4">Date soumission</th>
                            <th class="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        ${list.map((pay) => {
                            const prof = pay.seller || pay.profiles || {};
                            const planLabel = pay.amount >= 2000 ? `${SUBSCRIPTION_PLANS.pro.name} (10 arts)` : `${SUBSCRIPTION_PLANS.starter.name} (5 arts)`;
                            const txnRef = pay.transaction_reference || pay.provider_session_id || pay.metadata?.transaction_ref || 'SasPay Web';
                            const phone = pay.customer_phone || pay.metadata?.payer_phone || prof.telephone || 'Non renseigné';
                            const dateStr = pay.created_at ? new Date(pay.created_at).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                            }) : 'Récemment';

                            return `
                                <tr class="even:bg-slate-50/40 hover:bg-slate-50/80 transition-colors">
                                    <td class="py-3 px-4">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0">
                                                ${escapeHTML(((prof.prenom?.[0] || '') + (prof.nom?.[0] || '')).toUpperCase() || 'V')}
                                            </div>
                                            <div class="min-w-0">
                                                <span class="font-bold text-slate-900 block truncate">${escapeHTML(prof.prenom || '')} ${escapeHTML(prof.nom || '')}</span>
                                                <span class="text-[10px] text-slate-400 block">${escapeHTML(prof.shop_name || 'Boutique')}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex flex-col">
                                            <span class="font-extrabold text-slate-900">${(pay.amount || 0).toLocaleString('fr-FR')} ${pay.currency || 'FCFA'}</span>
                                            <span class="text-[10px] font-semibold text-primary">${planLabel}</span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex flex-col">
                                            <span class="font-bold text-slate-800 uppercase text-[11px] flex items-center gap-1">
                                                <i class="fa-solid fa-mobile-screen text-[10px] text-slate-400"></i>
                                                ${escapeHTML(pay.operator || 'SasPay')}
                                            </span>
                                            <span class="font-mono text-[10px] text-slate-500 select-all">${escapeHTML(txnRef)}</span>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex flex-col text-[11px]">
                                            <span class="text-slate-700">${escapeHTML(phone)}</span>
                                            ${prof.email ? `<span class="text-slate-400 text-[10px] truncate">${escapeHTML(prof.email)}</span>` : ''}
                                        </div>
                                    </td>
                                    <td class="py-3 px-4 text-slate-500 text-[11px]">
                                        ${dateStr}
                                    </td>
                                    <td class="py-3 px-4 text-right">
                                        <div class="flex items-center justify-end gap-1.5">
                                            <button 
                                                type="button" 
                                                data-action="approve-sub-payment" 
                                                data-id="${pay.id}" 
                                                data-seller-id="${pay.seller_id}"
                                                data-shop="${escapeHTML(prof.shop_name || `${prof.prenom || ''} ${prof.nom || ''}`)}"
                                                class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs transition-all shadow-2xs flex items-center gap-1 min-h-[34px] cursor-pointer"
                                                title="Valider et activer 30 jours"
                                            >
                                                <i class="fa-solid fa-check text-xs"></i>
                                                <span>Valider (30j)</span>
                                            </button>
                                            <button 
                                                type="button" 
                                                data-action="reject-sub-payment" 
                                                data-id="${pay.id}" 
                                                data-shop="${escapeHTML(prof.shop_name || `${prof.prenom || ''} ${prof.nom || ''}`)}"
                                                class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 font-bold text-xs border border-rose-200 transition-all min-h-[34px] cursor-pointer"
                                                title="Rejeter"
                                            >
                                                <i class="fa-solid fa-xmark text-xs"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Version Mobile (Cartes) -->
            <div class="md:hidden flex flex-col gap-3">
                ${list.map((pay) => {
                    const prof = pay.seller || pay.profiles || {};
                    const planLabel = pay.amount >= 2000 ? `${SUBSCRIPTION_PLANS.pro.name} (10 arts)` : `${SUBSCRIPTION_PLANS.starter.name} (5 arts)`;
                    const txnRef = pay.transaction_reference || pay.provider_session_id || pay.metadata?.transaction_ref || 'SasPay Web';
                    const phone = pay.customer_phone || pay.metadata?.payer_phone || prof.telephone || 'Non renseigné';
                    const dateStr = pay.created_at ? new Date(pay.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                    }) : 'Récemment';

                    return `
                        <div class="p-4 rounded-2xl border border-amber-200/90 bg-amber-50/40 flex flex-col gap-3 shadow-2xs">
                            <div class="flex items-center justify-between gap-2">
                                <div>
                                    <h3 class="font-heading font-extrabold text-slate-900 text-sm truncate">
                                        ${escapeHTML(prof.prenom || '')} ${escapeHTML(prof.nom || '')}
                                    </h3>
                                    <span class="text-xs text-slate-500">${escapeHTML(prof.shop_name || 'Boutique')}</span>
                                </div>
                                <div class="text-right shrink-0">
                                    <span class="font-extrabold text-slate-900 text-sm block">${(pay.amount || 0).toLocaleString('fr-FR')} ${pay.currency || 'FCFA'}</span>
                                    <span class="text-[10px] font-bold text-primary block">${planLabel}</span>
                                </div>
                            </div>

                            <div class="bg-white/80 p-2.5 rounded-xl border border-amber-100 flex flex-col gap-1 text-xs">
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-500">Opérateur :</span>
                                    <span class="font-bold text-slate-800 uppercase">${escapeHTML(pay.operator || 'SasPay')}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-500">Réf / Trans ID :</span>
                                    <span class="font-mono text-[11px] font-bold text-slate-900 select-all">${escapeHTML(txnRef)}</span>
                                </div>
                                <div class="flex items-center justify-between">
                                    <span class="text-slate-500">Téléphone :</span>
                                    <span class="font-semibold text-slate-700">${escapeHTML(phone)}</span>
                                </div>
                                <div class="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                                    <span>Date :</span>
                                    <span>${dateStr}</span>
                                </div>
                            </div>

                            <div class="flex items-center gap-2 pt-1 border-t border-amber-200/60">
                                <button 
                                    type="button" 
                                    data-action="approve-sub-payment" 
                                    data-id="${pay.id}" 
                                    data-seller-id="${pay.seller_id}"
                                    data-shop="${escapeHTML(prof.shop_name || `${prof.prenom || ''} ${prof.nom || ''}`)}"
                                    class="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                                >
                                    <i class="fa-solid fa-check text-xs"></i>
                                    <span>Valider (30 jours)</span>
                                </button>
                                <button 
                                    type="button" 
                                    data-action="reject-sub-payment" 
                                    data-id="${pay.id}" 
                                    data-shop="${escapeHTML(prof.shop_name || `${prof.prenom || ''} ${prof.nom || ''}`)}"
                                    class="py-2.5 px-4 bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 font-bold text-xs rounded-xl border border-rose-200 transition-all min-h-[44px] cursor-pointer"
                                >
                                    Rejeter
                                </button>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderPendingSellersList(list = pendingSellers) {
        if (list.length === 0) {
            return `
                <div class="text-center py-6 text-slate-400">
                    <i class="fa-solid fa-circle-check text-emerald-500 text-2xl mb-1 block"></i>
                    <p class="text-xs font-semibold">Toutes les candidatures de vendeurs sont à jour.</p>
                </div>
            `;
        }

        return `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                ${list.map((s) => `
                    <div class="p-4 rounded-2xl border border-amber-200/80 bg-amber-50/40 flex flex-col justify-between gap-3 shadow-2xs">
                        <div>
                            <div class="flex items-center justify-between gap-2 mb-1.5">
                                <h3 class="font-heading font-extrabold text-slate-900 text-sm truncate">
                                    ${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}
                                </h3>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 shrink-0">En attente</span>
                            </div>

                            <!-- Badge Formule Choisie -->
                            <div class="flex items-center gap-2 mb-2 flex-wrap">
                                ${s.subscription_plan === 'pro' ? `
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 border border-amber-500/30 shadow-2xs">
                                        <i class="fa-solid fa-crown text-[9px]"></i>
                                        <span>${SUBSCRIPTION_PLANS.pro.name} • 10 produits (${SUBSCRIPTION_PLANS.pro.priceDisplay}/mois)</span>
                                    </span>
                                ` : (s.subscription_plan === 'starter' ? `
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                        <i class="fa-solid fa-cube text-[9px]"></i>
                                        <span>${SUBSCRIPTION_PLANS.starter.name} • 5 produits (${SUBSCRIPTION_PLANS.starter.priceDisplay}/mois)</span>
                                    </span>
                                ` : `
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        <i class="fa-solid fa-store text-[9px]"></i>
                                        <span>Candidature Vendeur • Pack Découverte (1 article)</span>
                                    </span>
                                `)}
                            </div>

                            <!-- Informations Boutique et Contact -->
                            <div class="flex flex-col gap-1 text-xs text-slate-600 bg-white/70 p-2.5 rounded-xl border border-amber-100">
                                <div class="flex items-center justify-between">
                                    <span class="font-bold text-slate-800 flex items-center gap-1.5 truncate">
                                        <i class="fa-solid fa-store text-slate-400 text-[10px]"></i>
                                        <span class="truncate">${escapeHTML(s.shop_name || 'Boutique Étudiante')}</span>
                                    </span>
                                    <span class="text-[10px] text-slate-400 uppercase font-semibold shrink-0">
                                        ${escapeHTML(s.shop_category || 'autres')}
                                    </span>
                                </div>
                                <div class="flex items-center gap-1.5 text-slate-500">
                                    <i class="fa-solid fa-phone text-slate-400 text-[10px]"></i>
                                    <span>${escapeHTML(s.telephone || 'Non renseigné')}</span>
                                    ${s.email ? `<span class="text-slate-300">•</span><span class="truncate text-[11px]">${escapeHTML(s.email)}</span>` : ''}
                                </div>
                                ${s.pavillon ? `
                                    <div class="flex items-center gap-1.5 text-slate-500">
                                        <i class="fa-solid fa-location-dot text-amber-500 text-[10px]"></i>
                                        <span>${escapeHTML(s.pavillon)}${s.chambre ? ` • Ch. ${escapeHTML(s.chambre)}` : ''}</span>
                                    </div>
                                ` : ''}
                            </div>

                            <p class="text-[10px] text-slate-400 mt-1.5">
                                Candidature reçue le ${s.created_at ? new Date(s.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Récemment'}
                            </p>
                        </div>

                        <div class="flex items-center gap-2 pt-2 border-t border-amber-200/60">
                            <button 
                                data-action="approve" 
                                data-id="${s.id}" 
                                class="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                                <i class="fa-solid fa-check text-xs"></i>
                                <span>Approuver (Essai 7j • 3 prod.)</span>
                            </button>
                            <button 
                                data-action="reject" 
                                data-id="${s.id}" 
                                class="py-2.5 px-4 bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 font-bold text-xs rounded-xl border border-rose-200 transition-all min-h-[44px] cursor-pointer"
                            >
                                Rejeter
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    function renderActiveSellersList(list = activeSellers, statsMap = null) {
        if (list.length === 0) {
            return `
                <div class="text-center py-10 text-slate-400 text-xs">
                    <i class="fa-solid fa-users-slash text-2xl text-slate-300 mb-2 block"></i>
                    Aucun marchand ne correspond à ces critères.
                </div>
            `;
        }

        const effectiveStatsMap = statsMap || buildAllSellersStatsMap(allOrders);

        const getPlanBadgeHTML = (plan, isSuperAdmin = false) => {
            if (isSuperAdmin) {
                return '<span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-2xs">Admin Pro (∞)</span>';
            }
            if (plan === 'pro') {
                return '<span class="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-amber-400 text-slate-950">Business</span>';
            }
            if (plan === 'starter') {
                return '<span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-primary text-white">Pro</span>';
            }
            return '<span class="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-slate-100 text-slate-600">Découverte</span>';
        };

        const getSubscriptionBadgeHTML = (seller) => {
            const subCalc = computeSubscriptionStatus(seller);
            if (subCalc.status === 'superadmin') {
                return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">Pack Pro Admin</span>';
            }
            if (subCalc.status === 'decouverte') {
                return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">Découverte (1 art.)</span>';
            }
            if (subCalc.status === 'trial_active') {
                return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200" title="Fin essai : ${seller.trial_ends_at ? new Date(seller.trial_ends_at).toLocaleDateString('fr-FR') : ''}">Essai (${subCalc.daysRemaining}j)</span>`;
            }
            if (subCalc.status === 'trial_expiring') {
                return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200" title="Fin essai : ${seller.trial_ends_at ? new Date(seller.trial_ends_at).toLocaleDateString('fr-FR') : ''}">Essai J-${subCalc.daysRemaining}</span>`;
            }
            if (subCalc.status === 'active') {
                return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200" title="Expire le : ${seller.subscription_expires_at ? new Date(seller.subscription_expires_at).toLocaleDateString('fr-FR') : ''}">Actif (${subCalc.daysRemaining}j)</span>`;
            }
            return '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">Découverte</span>';
        };

        return `
            <!-- Version Desktop (Tableau HTML stylisé) -->
            <div class="hidden md:block overflow-x-auto">
                <table class="w-full text-left text-xs border-collapse">
                    <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-200/80">
                        <tr>
                            <th class="py-3 px-4">Marchand</th>
                            <th class="py-3 px-4">Chiffre d'Affaires & Ventes</th>
                            <th class="py-3 px-4">Classement</th>
                            <th class="py-3 px-4">Articles & Pack</th>
                            <th class="py-3 px-4">Abonnement</th>
                            <th class="py-3 px-4">Contact</th>
                            <th class="py-3 px-4">Boutique</th>
                            <th class="py-3 px-4">Statut</th>
                            <th class="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        ${list.map((s) => {
                            const isSuspended = isSellerSuspended(s);
                            const isSuperAdmin = s.role === 'superadmin';
                            const subCalc = computeSubscriptionStatus(s);
                            const maxQuota = isSuperAdmin ? 10 : (subCalc.isTrial ? 3 : (s.max_products || (s.subscription_plan === 'pro' ? 10 : 5)));
                            const prodCount = allProducts.filter((p) => p.seller_id === s.id).length;
                            const cleanPhone = (s.telephone || '').replace(/\D/g, '');
                            const waUrl = cleanPhone ? `https://wa.me/221${cleanPhone.slice(-9)}` : null;
                            const stat = effectiveStatsMap[s.id] || {
                                totalOrders: 0,
                                totalAmount: 0,
                                deliveredCount: 0,
                                deliveredAmount: 0,
                                pendingCount: 0,
                                pendingAmount: 0,
                                cancelledCount: 0,
                                cancelledAmount: 0,
                            };

                            // Calcul du rang et du palier dans le classement
                            const sortedSellerIds = Object.keys(effectiveStatsMap).sort((idA, idB) => {
                                const pA = effectiveStatsMap[idA]?.points || 0;
                                const pB = effectiveStatsMap[idB]?.points || 0;
                                if (pB !== pA) return pB - pA;
                                return (effectiveStatsMap[idB]?.realRevenue || 0) - (effectiveStatsMap[idA]?.realRevenue || 0);
                            });
                            const sRankIndex = sortedSellerIds.indexOf(s.id);
                            const sellerRank = sRankIndex >= 0 ? sRankIndex + 1 : list.indexOf(s) + 1;
                            const sellerPoints = stat.points !== undefined ? stat.points : Math.max(0, (stat.deliveredCount || 0) * 10 - (stat.cancelledCount || 0) * 5);
                            const sellerTier = getSellerTier(sellerPoints);

                            return `
                                <tr class="even:bg-slate-50/40 hover:bg-slate-50/80 transition-colors">
                                    <td class="py-3 px-4">
                                        <div class="flex items-center gap-3">
                                            <div class="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                                isSuspended ? 'bg-slate-200 text-slate-500' : (isSuperAdmin ? 'bg-primary text-white shadow-2xs' : 'bg-primary/10 text-primary')
                                            }">
                                                ${escapeHTML(((s.prenom?.[0] || '') + (s.nom?.[0] || '')).toUpperCase() || 'V')}
                                            </div>
                                            <div class="min-w-0">
                                                <span class="font-bold text-slate-900 block truncate">${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}</span>
                                                <span class="text-[10px] text-slate-400 block">${escapeHTML(s.shop_name || 'Boutique')}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex flex-col gap-1 min-w-[170px]">
                                            <div class="flex items-baseline gap-1.5">
                                                <span class="font-extrabold text-sm text-emerald-600 tabular-nums">
                                                    ${Number(stat.realRevenue !== undefined ? stat.realRevenue : (stat.deliveredAmount || 0) + (stat.cancelledAmount || 0)).toLocaleString('fr-FR')} <span class="text-[10px] text-slate-500 font-bold">FCFA</span>
                                                </span>
                                                <span class="text-[10px] text-slate-400 font-medium">Livr. + Annul.</span>
                                            </div>
                                            <div class="flex items-center gap-1.5 flex-wrap text-[10px]">
                                                <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60" title="Commandes livrées avec succès (${Number(stat.deliveredAmount || 0).toLocaleString('fr-FR')} FCFA)">
                                                    <i class="fa-solid fa-circle-check text-[9px]"></i> ${stat.deliveredCount} livrée${stat.deliveredCount > 1 ? 's' : ''}
                                                </span>
                                                ${stat.cancelledCount > 0 ? `
                                                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 font-semibold border border-rose-200/60" title="Commandes annulées (${Number(stat.cancelledAmount || 0).toLocaleString('fr-FR')} FCFA)">
                                                        <i class="fa-solid fa-ban text-[9px]"></i> ${stat.cancelledCount} annulée${stat.cancelledCount > 1 ? 's' : ''}
                                                    </span>
                                                ` : ''}
                                                ${stat.pendingCount > 0 ? `
                                                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold border border-amber-200/60" title="Commandes en attente de livraison (${Number(stat.pendingAmount || 0).toLocaleString('fr-FR')} FCFA)">
                                                        <i class="fa-solid fa-hourglass-half text-[9px]"></i> ${stat.pendingCount} en attente
                                                    </span>
                                                ` : ''}
                                            </div>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4 whitespace-nowrap">
                                        <div class="flex items-center gap-2">
                                            <span class="w-7 h-7 rounded-lg ${sellerRank <= 3 ? 'bg-amber-100 text-amber-900 font-black' : 'bg-slate-100 text-slate-700 font-bold'} flex items-center justify-center text-xs tabular-nums shrink-0 shadow-2xs">
                                                #${sellerRank}
                                            </span>
                                            <div class="flex flex-col">
                                                <span class="font-heading font-black text-xs text-slate-900 tabular-nums">
                                                    ${sellerPoints} pts
                                                </span>
                                                <span class="text-[9px] font-bold ${sellerTier.badgeClass} px-1.5 py-0.2 rounded-md border inline-flex items-center gap-1 w-fit mt-0.5">
                                                    ${sellerTier.icon} ${sellerTier.name}
                                                </span>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex items-center gap-1.5 flex-wrap">
                                            <span class="font-bold text-slate-800">${prodCount} / ${maxQuota}</span>
                                            ${getPlanBadgeHTML(s.subscription_plan, isSuperAdmin)}
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        ${getSubscriptionBadgeHTML(s)}
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex items-center gap-2">
                                            <span class="text-slate-700">${escapeHTML(s.telephone || 'Non renseigné')}</span>
                                            ${waUrl ? `
                                                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:text-emerald-700" title="WhatsApp">
                                                    <i class="fa-brands fa-whatsapp"></i>
                                                </a>
                                            ` : ''}
                                        </div>
                                    </td>
                                    <td class="py-3 px-4">
                                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${s.is_open !== false ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
                                            ${s.is_open !== false ? 'Ouverte' : 'En pause'}
                                        </span>
                                    </td>
                                    <td class="py-3 px-4">
                                        <div class="flex flex-col gap-1">
                                            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-center ${isSuspended ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
                                                ${isSuspended ? 'Suspendu' : 'Actif'}
                                            </span>
                                            ${s.must_change_password ? `
                                                <span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 text-center" title="Le vendeur doit obligatoirement changer son mot de passe lors de sa reconnexion">
                                                    <i class="fa-solid fa-key text-[8px]"></i> MDP à changer
                                                </span>
                                            ` : ''}
                                        </div>
                                    </td>
                                    <td class="py-3 px-4 text-right">
                                        <div class="flex items-center justify-end gap-1.5 flex-wrap">
                                            <!-- Bouton Filtrer Commandes Vendeur -->
                                            <button 
                                                type="button" 
                                                data-action="view-seller-orders" 
                                                data-seller-id="${s.id}" 
                                                data-seller-name="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                                class="px-2 py-1.5 rounded-lg border border-primary/30 text-primary bg-primary/5 hover:bg-primary/10 text-[11px] font-bold cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
                                                title="Afficher toutes les commandes de ce vendeur"
                                            >
                                                <i class="fa-solid fa-boxes-packing text-[10px]"></i>
                                                <span>Commandes (${stat.totalOrders})</span>
                                            </button>

                                            ${isSuperAdmin ? `
                                                <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200/90 shadow-xs select-none">
                                                    <i class="fa-solid fa-shield-halved text-primary"></i> SuperAdmin Protégé (Illimité)
                                                </span>
                                            ` : `
                                                <!-- Bouton Activer Pack Pro (1 000 FCFA) -->
                                                <button 
                                                    type="button" 
                                                    data-action="activate-plan" 
                                                    data-plan="starter"
                                                    data-price="1000"
                                                    data-id="${s.id}" 
                                                    data-shop="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                                    class="px-2.5 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
                                                    title="Activer Pack Pro (1 000 FCFA / 30 jours)"
                                                >
                                                    <i class="fa-solid fa-crown text-[10px] text-indigo-600"></i>
                                                    <span>Pack 1 000 F</span>
                                                </button>

                                                <!-- Bouton Activer Pack Business (2 000 FCFA) -->
                                                <button 
                                                    type="button" 
                                                    data-action="activate-plan" 
                                                    data-plan="pro"
                                                    data-price="2000"
                                                    data-id="${s.id}" 
                                                    data-shop="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                                    class="px-2.5 py-1.5 rounded-lg border border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 text-[11px] font-bold cursor-pointer flex items-center gap-1 shadow-2xs transition-colors"
                                                    title="Activer Pack Business (2 000 FCFA / 30 jours)"
                                                >
                                                    <i class="fa-solid fa-gem text-[10px] text-amber-600"></i>
                                                    <span>Pack 2 000 F</span>
                                                </button>
                                                <button 
                                                    type="button" 
                                                    data-action="reset-password" 
                                                    data-id="${s.id}" 
                                                    data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                                    class="px-2 py-1.5 rounded-lg border border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 text-[11px] font-semibold cursor-pointer flex items-center gap-1 shadow-2xs"
                                                    title="Générer un mot de passe temporaire unique"
                                                >
                                                    <i class="fa-solid fa-key text-[10px]"></i>
                                                    <span>Reset MDP</span>
                                                </button>
                                                <button 
                                                    type="button" 
                                                    data-action="toggle-suspend" 
                                                    data-id="${s.id}" 
                                                    data-suspended="${isSuspended ? 'true' : 'false'}"
                                                    class="px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                                        isSuspended ? 'bg-emerald-600 text-white' : 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                                                    }"
                                                >
                                                    ${isSuspended ? 'Réactiver' : 'Suspendre'}
                                                </button>
                                                <button 
                                                    type="button" 
                                                    data-action="revoke-seller" 
                                                    data-id="${s.id}" 
                                                    data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                                    class="px-2 py-1.5 rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 text-xs font-semibold cursor-pointer"
                                                    title="Rétrograder en simple acheteur"
                                                >
                                                    Rétrograder
                                                </button>
                                                <button 
                                                    type="button" 
                                                    data-action="delete-seller" 
                                                    data-id="${s.id}" 
                                                    data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                                    class="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors flex items-center justify-center cursor-pointer"
                                                    title="Supprimer"
                                                >
                                                    <i class="fa-solid fa-trash-can text-xs"></i>
                                                </button>
                                            `}
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Version Mobile (< md) : Cartes compactes -->
            <div class="md:hidden flex flex-col divide-y divide-slate-100 p-3">
                ${list.map((s) => {
                    const isSuspended = isSellerSuspended(s);
                    const isSuperAdmin = s.role === 'superadmin';
                    const subCalc = computeSubscriptionStatus(s);
                    const maxQuota = isSuperAdmin ? 10 : (subCalc.isTrial ? 3 : (s.max_products || (s.subscription_plan === 'pro' ? 10 : 5)));
                    const prodCount = allProducts.filter((p) => p.seller_id === s.id).length;
                    const cleanPhone = (s.telephone || '').replace(/\D/g, '');
                    const waUrl = cleanPhone ? `https://wa.me/221${cleanPhone.slice(-9)}` : null;
                    const stat = effectiveStatsMap[s.id] || {
                        totalOrders: 0,
                        totalAmount: 0,
                        deliveredCount: 0,
                        deliveredAmount: 0,
                        pendingCount: 0,
                        pendingAmount: 0,
                        cancelledCount: 0,
                        cancelledAmount: 0,
                    };

                    const sortedSellerIds = Object.keys(effectiveStatsMap).sort((idA, idB) => {
                        const pA = effectiveStatsMap[idA]?.points || 0;
                        const pB = effectiveStatsMap[idB]?.points || 0;
                        if (pB !== pA) return pB - pA;
                        return (effectiveStatsMap[idB]?.realRevenue || 0) - (effectiveStatsMap[idA]?.realRevenue || 0);
                    });
                    const sRankIndex = sortedSellerIds.indexOf(s.id);
                    const sellerRank = sRankIndex >= 0 ? sRankIndex + 1 : list.indexOf(s) + 1;
                    const sellerPoints = stat.points !== undefined ? stat.points : Math.max(0, (stat.deliveredCount || 0) * 10 - (stat.cancelledCount || 0) * 5);
                    const sellerTier = getSellerTier(sellerPoints);

                    return `
                        <div class="py-3 flex flex-col gap-2.5">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                                    isSuspended ? 'bg-slate-200 text-slate-500' : (isSuperAdmin ? 'bg-primary text-white shadow-2xs' : 'bg-primary/10 text-primary')
                                }">
                                    ${escapeHTML(((s.prenom?.[0] || '') + (s.nom?.[0] || '')).toUpperCase() || 'V')}
                                </div>
                                <div class="min-w-0 flex-1">
                                    <div class="flex items-center gap-1.5 flex-wrap">
                                        <span class="font-bold text-slate-900 text-sm truncate">${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}</span>
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isSuspended ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}">
                                            ${isSuspended ? 'Suspendu' : 'Actif'}
                                        </span>
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-medium ${s.is_open !== false ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'}">
                                            ${s.is_open !== false ? 'Ouverte' : 'En pause'}
                                        </span>
                                        ${s.must_change_password ? `
                                            <span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                                                <i class="fa-solid fa-key text-[8px]"></i> MDP à changer
                                            </span>
                                        ` : ''}
                                    </div>
                                    <div class="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                                        <span>${escapeHTML(s.telephone || 'Non renseigné')}</span>
                                        <span>•</span>
                                        <span class="font-bold text-slate-800">${prodCount} / ${maxQuota} prod.</span>
                                        ${getPlanBadgeHTML(s.subscription_plan, isSuperAdmin)}
                                        ${getSubscriptionBadgeHTML(s)}
                                    </div>
                                </div>
                            </div>

                            <!-- Bloc Chiffre d'Affaires & Ventes du Vendeur -->
                            <div class="bg-slate-50/80 p-2.5 rounded-xl border border-slate-200/70 flex flex-col gap-1.5">
                                <div class="flex items-center justify-between">
                                    <span class="text-[11px] font-semibold text-slate-500">Volume (Livr. + Annul.) :</span>
                                    <span class="font-extrabold text-sm text-emerald-600 tabular-nums">
                                        ${Number(stat.realRevenue !== undefined ? stat.realRevenue : (stat.deliveredAmount || 0) + (stat.cancelledAmount || 0)).toLocaleString('fr-FR')} FCFA
                                    </span>
                                </div>
                                <div class="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/50">
                                    <span class="text-slate-500 font-semibold">Classement :</span>
                                    <div class="flex items-center gap-1.5">
                                        <span class="font-black text-slate-900 tabular-nums">#${sellerRank} (${sellerPoints} pts)</span>
                                        <span class="px-1.5 py-0.2 rounded-md ${sellerTier.badgeClass} border text-[9px] font-bold">
                                            ${sellerTier.icon} ${sellerTier.name}
                                        </span>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5 flex-wrap text-[10px] pt-1 border-t border-slate-200/50">
                                    <span class="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                                        ${stat.deliveredCount} livrée${stat.deliveredCount > 1 ? 's' : ''} (${Number(stat.deliveredAmount || 0).toLocaleString('fr-FR')} F)
                                    </span>
                                    ${stat.cancelledCount > 0 ? `
                                        <span class="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 font-semibold">
                                            ${stat.cancelledCount} annulée${stat.cancelledCount > 1 ? 's' : ''} (${Number(stat.cancelledAmount || 0).toLocaleString('fr-FR')} F)
                                        </span>
                                    ` : ''}
                                    ${stat.pendingCount > 0 ? `
                                        <span class="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold">
                                            ${stat.pendingCount} en attente (${Number(stat.pendingAmount || 0).toLocaleString('fr-FR')} F)
                                        </span>
                                    ` : ''}
                                    <button 
                                        type="button" 
                                        data-action="view-seller-orders" 
                                        data-seller-id="${s.id}" 
                                        data-seller-name="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                        class="ml-auto text-primary font-bold text-[11px] hover:underline flex items-center gap-1 cursor-pointer"
                                    >
                                        <span>Voir commandes (${stat.totalOrders})</span>
                                        <i class="fa-solid fa-chevron-right text-[8px]"></i>
                                    </button>
                                </div>
                            </div>

                            <div class="flex items-center gap-2 pt-1 flex-wrap">
                                ${waUrl ? `
                                    <a 
                                        href="${waUrl}" 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        class="w-11 h-11 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-center justify-center min-h-[44px] min-w-[44px]"
                                        title="WhatsApp"
                                    >
                                        <i class="fa-brands fa-whatsapp text-sm"></i>
                                    </a>
                                ` : ''}

                                ${isSuperAdmin ? `
                                    <div class="flex-1 py-2 px-3 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200/90 shadow-xs flex items-center justify-center gap-1.5 select-none">
                                        <i class="fa-solid fa-shield-halved text-primary text-[11px]"></i>
                                        <span>SuperAdmin Protégé (Illimité)</span>
                                    </div>
                                ` : `
                                    <!-- Bouton Activer Pack Pro (1 000 FCFA) -->
                                    <button 
                                        type="button" 
                                        data-action="activate-plan" 
                                        data-plan="starter"
                                        data-price="1000"
                                        data-id="${s.id}" 
                                        data-shop="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                        class="py-2 px-2.5 rounded-xl border border-indigo-200 text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100 text-xs font-bold min-h-[44px] cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Activer Pack Pro (1 000 FCFA / 30 jours)"
                                    >
                                        <i class="fa-solid fa-crown text-[10px] text-indigo-600"></i>
                                        <span>Pack 1 000 F</span>
                                    </button>

                                    <!-- Bouton Activer Pack Business (2 000 FCFA) -->
                                    <button 
                                        type="button" 
                                        data-action="activate-plan" 
                                        data-plan="pro"
                                        data-price="2000"
                                        data-id="${s.id}" 
                                        data-shop="${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}"
                                        class="py-2 px-2.5 rounded-xl border border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 text-xs font-bold min-h-[44px] cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Activer Pack Business (2 000 FCFA / 30 jours)"
                                    >
                                        <i class="fa-solid fa-gem text-[10px] text-amber-600"></i>
                                        <span>Pack 2 000 F</span>
                                    </button>

                                    <button 
                                        type="button" 
                                        data-action="reset-password" 
                                        data-id="${s.id}" 
                                        data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                        class="py-2 px-2.5 rounded-xl border border-amber-300 text-amber-800 bg-amber-50 text-xs font-semibold min-h-[44px] cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Générer un mot de passe temporaire unique"
                                    >
                                        <i class="fa-solid fa-key text-xs"></i>
                                        <span>Reset MDP</span>
                                    </button>

                                    <button 
                                        type="button" 
                                        data-action="toggle-suspend" 
                                        data-id="${s.id}" 
                                        data-suspended="${isSuspended ? 'true' : 'false'}"
                                        class="flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all min-h-[44px] active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 ${
                                            isSuspended ? 'bg-emerald-600 text-white' : 'border border-rose-200 text-rose-600 bg-rose-50/50'
                                        }"
                                    >
                                        <i class="fa-solid ${isSuspended ? 'fa-rotate-left' : 'fa-ban'} text-[11px]"></i>
                                        <span>${isSuspended ? 'Réactiver' : 'Suspendre'}</span>
                                    </button>

                                    <button 
                                        type="button" 
                                        data-action="revoke-seller" 
                                        data-id="${s.id}" 
                                        data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                        class="py-2 px-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-semibold min-h-[44px] cursor-pointer"
                                    >
                                        Rétrograder
                                    </button>

                                    <button 
                                        type="button" 
                                        data-action="delete-seller" 
                                        data-id="${s.id}" 
                                        data-name="${escapeHTML(s.prenom)} ${escapeHTML(s.nom)}"
                                        class="w-11 h-11 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                                        title="Supprimer"
                                    >
                                        <i class="fa-solid fa-trash-can text-xs"></i>
                                    </button>
                                `}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    function renderProductsTab() {
        const filtered = allProducts.filter((p) => {
            if (!productSearchQuery) return true;
            const q = productSearchQuery.toLowerCase();
            return (
                (p.title || '').toLowerCase().includes(q) ||
                (p.category || '').toLowerCase().includes(q) ||
                (p.seller?.prenom || '').toLowerCase().includes(q) ||
                (p.seller?.nom || '').toLowerCase().includes(q)
            );
        });

        return `
            <div class="flex flex-col gap-5">
                <!-- Barre d'outils recherche produits -->
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 class="font-heading font-extrabold text-base text-slate-900">Modération du Catalogue Produits</h2>
                        <p class="text-xs text-slate-500">Supervision et suppression des articles non conformes aux chartes UIDT</p>
                    </div>

                    <div class="relative w-full sm:w-72">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                            type="text" 
                            id="admin-product-search" 
                            value="${escapeHTML(productSearchQuery)}"
                            placeholder="Rechercher produit, vendeur..." 
                            class="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[40px]"
                        >
                    </div>
                </div>

                ${filtered.length === 0 ? `
                    <div class="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs">
                        <i class="fa-solid fa-box-open text-3xl text-slate-300 mb-2 block"></i>
                        Aucun produit ne correspond à votre recherche.
                    </div>
                ` : `
                    <!-- 1. Version Mobile (< md) : Cartes compactes horizontales (vignette w-24 h-24 object-cover arrondie à gauche, infos au centre, bouton supprimer à droite) -->
                    <div class="md:hidden flex flex-col gap-3">
                        ${filtered.map((prod) => {
                            const rawImg = prod.image_url;
                            const safeImg = (rawImg && rawImg.includes('photo-1611591475823-3882f0592965'))
                                ? 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&auto=format&fit=crop&q=80'
                                : rawImg;
                            const sellerName = prod.seller ? `${prod.seller.prenom || ''} ${prod.seller.nom || ''}`.trim() : 'Vendeur UIDT';

                            return `
                                <div class="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
                                    <!-- Vignette carrée object-cover rounded-xl w-20 h-20 à gauche -->
                                    <div class="w-20 h-20 min-w-[5rem] rounded-xl overflow-hidden bg-slate-100 relative shrink-0 border border-slate-100 flex items-center justify-center">
                                        ${safeImg ? `
                                            <img 
                                                src="${escapeHTML(safeImg)}" 
                                                alt="${escapeHTML(prod.title)}" 
                                                loading="lazy"
                                                class="w-full h-full object-cover"
                                                onerror="this.onerror=null; this.src='/assets/placeholder.webp';"
                                            >
                                        ` : `
                                            <i class="fa-solid ${escapeHTML(prod.icon || 'fa-box')} text-2xl text-slate-400"></i>
                                        `}
                                    </div>

                                    <!-- Infos produit / prix / vendeur au centre -->
                                    <div class="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                                        <div>
                                            <h4 class="font-heading font-bold text-xs sm:text-sm text-slate-900 truncate">${escapeHTML(prod.title)}</h4>
                                            <span class="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                                ${escapeHTML(getCategoryLabel(prod.category))}
                                            </span>
                                        </div>
                                        <div class="mt-1.5 flex flex-col gap-0.5">
                                            <span class="font-heading font-extrabold text-sm text-primary tabular-nums">
                                                ${Number(prod.price).toLocaleString('fr-FR')} FCFA
                                            </span>
                                            <span class="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                                <i class="fa-solid fa-store text-[9px] text-slate-400"></i>
                                                ${escapeHTML(sellerName)}
                                            </span>
                                        </div>
                                    </div>

                                    <!-- Bouton supprimer/action à droite -->
                                    <button 
                                        data-action="delete-product" 
                                        data-id="${prod.id}" 
                                        title="Supprimer du catalogue"
                                        class="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 active:scale-95 transition-all shrink-0 cursor-pointer"
                                    >
                                        <i class="fa-solid fa-trash-can text-sm"></i>
                                    </button>
                                </div>
                            `;
                        }).join('')}
                    </div>

                    <!-- 2. Version Desktop (>= md) : Grille fluide soignée (grid-cols-3 xl:grid-cols-4) -->
                    <div class="hidden md:grid md:grid-cols-3 xl:grid-cols-4 gap-4.5">
                        ${filtered.map((prod) => {
                            const rawImg = prod.image_url;
                            const safeImg = (rawImg && rawImg.includes('photo-1611591475823-3882f0592965'))
                                ? 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&auto=format&fit=crop&q=80'
                                : rawImg;
                            const sellerName = prod.seller ? `${prod.seller.prenom || ''} ${prod.seller.nom || ''}`.trim() : 'Vendeur UIDT';

                            return `
                                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-card hover:border-slate-300 transition-all flex flex-col overflow-hidden group">
                                    <div class="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                                        ${safeImg ? `
                                            <img 
                                                src="${escapeHTML(safeImg)}" 
                                                alt="${escapeHTML(prod.title)}" 
                                                loading="lazy"
                                                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                onerror="this.onerror=null; this.src='/assets/placeholder.webp';"
                                            >
                                        ` : `
                                            <i class="fa-solid ${escapeHTML(prod.icon || 'fa-box')} text-3xl text-slate-400"></i>
                                        `}
                                        <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-white/95 text-slate-700 backdrop-blur-md shadow-xs border border-slate-200/60">
                                            ${escapeHTML(getCategoryLabel(prod.category))}
                                        </span>
                                    </div>

                                    <div class="p-4 flex flex-col justify-between flex-1">
                                        <div>
                                            <h4 class="font-heading font-bold text-sm text-slate-900 truncate" title="${escapeHTML(prod.title)}">
                                                ${escapeHTML(prod.title)}
                                            </h4>
                                            <div class="flex items-center gap-1.5 mt-1 text-xs text-slate-500 truncate">
                                                <i class="fa-solid fa-store text-[10px] text-slate-400"></i>
                                                <span class="truncate">${escapeHTML(sellerName)}</span>
                                            </div>
                                            <div class="mt-2 font-heading font-extrabold text-base text-primary tabular-nums">
                                                ${Number(prod.price).toLocaleString('fr-FR')} FCFA
                                            </div>
                                        </div>

                                        <button 
                                            data-action="delete-product" 
                                            data-id="${prod.id}" 
                                            class="w-full mt-3.5 py-2 px-3 rounded-xl border border-rose-200/80 bg-rose-50/50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer min-h-[38px]"
                                        >
                                            <i class="fa-solid fa-trash-can text-xs"></i>
                                            <span>Supprimer du catalogue</span>
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    }

    const renderPaymentBadge = (method) => {
        if (method === 'wave') {
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#1DA1F2]/10 text-[#0c7abf] border border-[#1DA1F2]/30"><i class="fa-solid fa-mobile-screen"></i> Wave</span>`;
        }
        if (method === 'om') {
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF7900]/10 text-[#d95f00] border border-[#FF7900]/30"><i class="fa-solid fa-wallet"></i> OM</span>`;
        }
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"><i class="fa-solid fa-money-bill-wave"></i> Espèces</span>`;
    };

    const renderOrderStatusBadge = (status) => {
        const isV2 = FEATURE_FLAGS.ADMIN_STATS_V2;
        const statusMap = {
            pending: { label: 'En attente', class: 'bg-amber-50 text-amber-800 border border-amber-200' },
            confirmed: { label: 'Confirmée', class: 'bg-sky-50 text-sky-800 border border-sky-200' },
            shipped: { label: 'En livraison', class: 'bg-indigo-50 text-indigo-800 border border-indigo-200' },
            delivered: { label: 'Livrée', class: 'bg-emerald-50 text-emerald-800 border border-emerald-200' },
            cancelled: { label: 'Annulée', class: isV2 ? 'bg-rose-100 text-rose-800 border border-rose-300 font-extrabold ring-1 ring-rose-200' : 'bg-rose-50 text-rose-800 border border-rose-200' },
        };
        const config = statusMap[status] || { label: status || 'En attente', class: 'bg-slate-100 text-slate-700 border border-slate-200' };
        if (isV2 && status === 'cancelled') {
            return `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${config.class}"><i class="fa-solid fa-ban text-[9px] text-rose-600"></i> ${config.label}</span>`;
        }
        return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${config.class}">${config.label}</span>`;
    };

    const renderPaymentStatusBadge = (status) => {
        if (status === 'paid') {
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300"><i class="fa-solid fa-circle-check"></i> Payé</span>`;
        }
        if (status === 'failed') {
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300"><i class="fa-solid fa-circle-xmark"></i> Échoué</span>`;
        }
        if (status === 'refunded') {
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-300"><i class="fa-solid fa-rotate-left"></i> Remboursé</span>`;
        }
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><i class="fa-solid fa-clock"></i> Non payé</span>`;
    };

    function renderOrdersTab() {
        const query = (orderSearchQuery || '').toLowerCase().trim();

        // Calculs des métriques sur l'ensemble des commandes
        const v2TotalOrders = allOrders.length;
        const v2CancelledOrders = allOrders.filter((o) => o.status === 'cancelled').length;
        const v2DeliveredOrders = allOrders.filter((o) => o.status === 'delivered').length;
        const v2PendingOrders = allOrders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).length;
        const deliveredOrdersRevenue = allOrders.filter((o) => o.status === 'delivered').reduce((sum, o) => sum + (Number(o.price) || 0), 0);
        const pendingOrdersRevenue = allOrders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).reduce((sum, o) => sum + (Number(o.price) || 0), 0);
        const cancelledOrdersRevenue = allOrders.filter((o) => o.status === 'cancelled').reduce((sum, o) => sum + (Number(o.price) || 0), 0);

        const v2CancellationRate = v2TotalOrders > 0 ? ((v2CancelledOrders / v2TotalOrders) * 100).toFixed(1) : '0.0';
        const v2DeliveryRate = v2TotalOrders > 0 ? ((v2DeliveredOrders / v2TotalOrders) * 100).toFixed(1) : '0.0';
        const v2SameRoomOrders = allOrders.filter((o) => Boolean(o.is_same_room)).length;

        const selectedSellerObj = orderSellerFilter !== 'all' ? activeSellers.find((s) => s.id === orderSellerFilter) : null;
        const selectedSellerName = selectedSellerObj ? (selectedSellerObj.shop_name || `${selectedSellerObj.prenom || ''} ${selectedSellerObj.nom || ''}`) : '';

        const filteredOrders = allOrders.filter((ord) => {
            if (query) {
                const ref = (ord.reference || ('#CMD-' + (ord.id ? ord.id.slice(0, 6) : ''))).toLowerCase();
                const buyer = (ord.buyer_name || '').toLowerCase();
                const phone = (ord.buyer_phone || '').toLowerCase();
                const loc = (ord.delivery_address || '').toLowerCase();
                const prod = (ord.product?.title || '').toLowerCase();
                const sellerTitle = (ord.seller?.shop_name || `${ord.seller?.prenom || ''} ${ord.seller?.nom || ''}`).toLowerCase();
                if (!ref.includes(query) && !buyer.includes(query) && !phone.includes(query) && !loc.includes(query) && !prod.includes(query) && !sellerTitle.includes(query)) {
                    return false;
                }
            }
            if (orderPavillonFilter !== 'all') {
                const addr = (ord.delivery_address || '').toLowerCase();
                if (!addr.includes(orderPavillonFilter.toLowerCase())) {
                    return false;
                }
            }
            if (orderPaymentFilter !== 'all') {
                const pMethod = ord.payment_method || 'cash';
                if (pMethod !== orderPaymentFilter) {
                    return false;
                }
            }
            if (orderSellerFilter !== 'all') {
                const sId = ord.seller_id || ord.seller?.id;
                if (sId !== orderSellerFilter) {
                    return false;
                }
            }
            if (orderStatusFilter !== 'all') {
                if (orderStatusFilter === 'cancelled') {
                    if (ord.status !== 'cancelled') return false;
                } else if (orderStatusFilter === 'delivered') {
                    if (ord.status !== 'delivered') return false;
                } else if (orderStatusFilter === 'undelivered' || orderStatusFilter === 'pending') {
                    if (['delivered', 'cancelled'].includes(ord.status)) return false;
                } else if (ord.status !== orderStatusFilter) {
                    return false;
                }
            }
            return true;
        });

        // Extraire la liste unique des pavillons et zones de livraison
        const allLocationNames = Array.from(new Set([
            ...deliveryLocations.map((l) => l.name),
            ...allOrders.map((o) => o.delivery_address).filter(Boolean)
        ])).sort();

        return `
            <div class="flex flex-col gap-4">
                <!-- Barre d'outils et Filtres Avancés Commandes -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div class="relative flex-1 max-w-sm">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                            type="text" 
                            id="admin-order-search" 
                            placeholder="Réf, client, pavillon, produit, boutique..." 
                            value="${escapeHTML(orderSearchQuery)}"
                            class="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[40px]"
                        >
                        ${orderSearchQuery ? `
                            <button id="btn-clear-order-search" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                <i class="fa-solid fa-circle-xmark text-xs"></i>
                            </button>
                        ` : ''}
                    </div>

                    <div class="flex items-center gap-2 flex-wrap">
                        <!-- Filtre Vendeur -->
                        <div class="relative min-w-[160px]">
                            <select 
                                id="admin-order-seller-filter" 
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer min-h-[38px]"
                            >
                                <option value="all" ${orderSellerFilter === 'all' ? 'selected' : ''}>Tous les vendeurs (${activeSellers.length})</option>
                                ${activeSellers.map((s) => `
                                    <option value="${s.id}" ${orderSellerFilter === s.id ? 'selected' : ''}>
                                        ${escapeHTML(s.shop_name || `${s.prenom || ''} ${s.nom || ''}`)}
                                    </option>
                                `).join('')}
                            </select>
                        </div>

                        <!-- Filtre Pavillon -->
                        <div class="relative min-w-[140px]">
                            <select 
                                id="admin-order-pavillon-filter" 
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer min-h-[38px]"
                            >
                                <option value="all">Tous les pavillons</option>
                                ${allLocationNames.map((loc) => `
                                    <option value="${escapeHTML(loc)}" ${orderPavillonFilter === loc ? 'selected' : ''}>
                                        ${escapeHTML(loc)}
                                    </option>
                                `).join('')}
                            </select>
                        </div>

                        <!-- Filtre Mode de Paiement -->
                        <div class="relative min-w-[130px]">
                            <select 
                                id="admin-order-payment-filter" 
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer min-h-[38px]"
                            >
                                <option value="all">Tous paiements</option>
                                <option value="wave" ${orderPaymentFilter === 'wave' ? 'selected' : ''}>Wave</option>
                                <option value="om" ${orderPaymentFilter === 'om' ? 'selected' : ''}>Orange Money</option>
                                <option value="cash" ${orderPaymentFilter === 'cash' ? 'selected' : ''}>Espèces (Cash)</option>
                            </select>
                        </div>

                        <!-- Filtre Statut (V2 & Direct) -->
                        <div class="relative min-w-[130px]">
                            <select 
                                id="admin-order-status-filter" 
                                class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer min-h-[38px]"
                            >
                                <option value="all" ${orderStatusFilter === 'all' ? 'selected' : ''}>Tous statuts</option>
                                <option value="delivered" ${orderStatusFilter === 'delivered' ? 'selected' : ''}>Livrées</option>
                                <option value="undelivered" ${orderStatusFilter === 'undelivered' || orderStatusFilter === 'pending' ? 'selected' : ''}>En cours (non livrées)</option>
                                <option value="cancelled" ${orderStatusFilter === 'cancelled' ? 'selected' : ''}>Annulées</option>
                            </select>
                        </div>

                        <!-- Export CSV -->
                        <button type="button" id="btn-export-orders-csv" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[38px] bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200/80 flex items-center gap-1.5 shrink-0">
                            <i class="fa-solid fa-file-csv text-emerald-600 text-sm"></i>
                            <span class="hidden sm:inline">Exporter CSV</span>
                            <span class="sm:hidden">CSV</span>
                        </button>
                    </div>
                </div>

                <!-- Conteneur Commandes -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                            <div class="flex items-center gap-2.5 flex-wrap">
                                <h2 class="font-heading font-extrabold text-base text-slate-900">Historique des Commandes</h2>
                                <span class="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full">${filteredOrders.length} commande${filteredOrders.length > 1 ? 's' : ''}</span>
                            </div>
                            <p class="text-xs text-slate-500 mt-0.5">Traçabilité des transactions et résolution directe des litiges campus</p>
                        </div>
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200" title="Taux de commandes annulées sur le total des commandes">
                                <i class="fa-solid fa-ban text-rose-600"></i>
                                <span>Taux d'annulation : <strong>${v2CancellationRate}%</strong></span>
                                <span class="text-[10px] text-rose-600 font-normal">(${v2CancelledOrders}/${v2TotalOrders})</span>
                            </span>
                            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200" title="Taux de commandes livrées avec succès">
                                <i class="fa-solid fa-circle-check text-emerald-600"></i>
                                <span>Taux de livraison : <strong>${v2DeliveryRate}%</strong></span>
                            </span>
                            ${v2SameRoomOrders > 0 ? `
                                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200" title="Commandes passées depuis la même chambre">
                                    <i class="fa-solid fa-door-closed text-amber-600"></i>
                                    <span>Même chambre : <strong>${v2SameRoomOrders}</strong></span>
                                </span>
                            ` : ''}
                        </div>
                    </div>

                    <!-- Filtres Rapides par Onglets de Statut & Indicateur Vendeur -->
                    <div class="p-3 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                            <button type="button" data-order-status-tab="all" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer min-h-[34px] ${orderStatusFilter === 'all' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'}">
                                Toutes (${allOrders.length})
                            </button>
                            <button type="button" data-order-status-tab="delivered" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer min-h-[34px] flex items-center gap-1.5 ${orderStatusFilter === 'delivered' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/60'}">
                                <i class="fa-solid fa-circle-check text-[11px]"></i>
                                <span>Livrées (${v2DeliveredOrders})</span>
                                <span class="text-[10px] font-extrabold opacity-90">${deliveredOrdersRevenue.toLocaleString('fr-FR')} F</span>
                            </button>
                            <button type="button" data-order-status-tab="undelivered" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer min-h-[34px] flex items-center gap-1.5 ${orderStatusFilter === 'undelivered' || orderStatusFilter === 'pending' ? 'bg-amber-500 text-white shadow-xs' : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'}">
                                <i class="fa-solid fa-hourglass-half text-[11px]"></i>
                                <span>En attente (${v2PendingOrders})</span>
                                <span class="text-[10px] font-extrabold opacity-90">${pendingOrdersRevenue.toLocaleString('fr-FR')} F</span>
                            </button>
                            <button type="button" data-order-status-tab="cancelled" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer min-h-[34px] flex items-center gap-1.5 ${orderStatusFilter === 'cancelled' ? 'bg-rose-600 text-white shadow-xs' : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200/60'}">
                                <i class="fa-solid fa-ban text-[11px]"></i>
                                <span>Annulées (${v2CancelledOrders})</span>
                                <span class="text-[10px] font-extrabold opacity-90">${cancelledOrdersRevenue.toLocaleString('fr-FR')} F</span>
                            </button>
                        </div>

                        ${orderSellerFilter !== 'all' ? `
                            <div class="flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-xl text-xs font-bold">
                                <i class="fa-solid fa-store text-[11px]"></i>
                                <span>Vendeur : <strong>${escapeHTML(selectedSellerName || orderSellerFilter)}</strong></span>
                                <button type="button" id="btn-clear-seller-filter" class="ml-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Effacer le filtre vendeur">
                                    <i class="fa-solid fa-circle-xmark text-xs"></i>
                                </button>
                            </div>
                        ` : ''}
                    </div>

                    ${filteredOrders.length === 0 ? `
                        <div class="p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
                            <i class="fa-solid fa-truck-ramp-box text-3xl text-slate-300"></i>
                            <p class="font-semibold text-slate-600">Aucune commande trouvée</p>
                            <p class="text-slate-400">Essayez d'ajuster vos critères de recherche ou de réinitialiser les filtres.</p>
                        </div>
                    ` : `
                        <!-- 1. Version Desktop (Tableau HTML stylisé avec Tailwind) -->
                        <div class="hidden md:block overflow-x-auto">
                            <table class="w-full text-left text-xs border-collapse">
                                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-200/80">
                                    <tr>
                                        <th class="py-3 px-4">Réf / Date</th>
                                        <th class="py-3 px-4">Client</th>
                                        <th class="py-3 px-4">Pavillon / Lieu</th>
                                        <th class="py-3 px-4">Produit</th>
                                        <th class="py-3 px-4">Montant</th>
                                        <th class="py-3 px-4">Paiement</th>
                                        <th class="py-3 px-4">Statut</th>
                                        <th class="py-3 px-4 text-right">Action SuperAdmin</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${filteredOrders.map((ord) => `
                                        <tr class="even:bg-slate-50/40 hover:bg-slate-50/80 transition-colors">
                                            <td class="py-3 px-4">
                                                <div class="flex items-center gap-1.5 flex-wrap">
                                                    <span class="font-mono font-bold text-xs text-primary block">
                                                        ${escapeHTML(ord.reference || ('#CMD-' + (ord.id ? ord.id.slice(0, 6).toUpperCase() : '')))}
                                                    </span>
                                                    ${FEATURE_FLAGS.ADMIN_STATS_V2 && ord.is_same_room ? `
                                                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300" title="Commande passée depuis la même chambre">
                                                            <i class="fa-solid fa-door-closed text-[8px]"></i> Même chambre
                                                        </span>
                                                    ` : ''}
                                                </div>
                                                <span class="text-[10px] text-slate-400">${ord.created_at ? new Date(ord.created_at).toLocaleDateString('fr-FR') : ''}</span>
                                            </td>
                                            <td class="py-3 px-4">
                                                <span class="font-bold text-slate-900 block">${escapeHTML(ord.buyer_name || 'Invité')}</span>
                                                <a href="tel:${escapeHTML(ord.buyer_phone || '')}" class="text-[11px] text-slate-500 hover:text-primary">${escapeHTML(ord.buyer_phone || '')}</a>
                                            </td>
                                            <td class="py-3 px-4 text-slate-600">
                                                ${escapeHTML(formatCleanAddress(ord.delivery_address))}
                                            </td>
                                            <td class="py-3 px-4">
                                                <span class="font-medium text-slate-800">${escapeHTML(ord.product?.title || 'Article')}</span>
                                                <span class="text-[10px] text-slate-400 block">(x${ord.quantity || 1})</span>
                                            </td>
                                            <td class="py-3 px-4 font-extrabold text-slate-900 tabular-nums">
                                                ${Number(ord.price).toLocaleString('fr-FR')} F
                                            </td>
                                            <td class="py-3 px-4">
                                                ${renderPaymentBadge(ord.payment_method)}
                                            </td>
                                            <td class="py-3 px-4">
                                                ${renderOrderStatusBadge(ord.status)}
                                            </td>
                                            <td class="py-3 px-4 text-right">
                                                <div class="flex items-center justify-end gap-1.5">
                                                    <button 
                                                        type="button"
                                                        data-action="view-order-details" 
                                                        data-id="${ord.id}"
                                                        class="px-2.5 py-1.5 bg-slate-100 hover:bg-primary/10 text-slate-700 hover:text-primary rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer min-h-[36px]"
                                                        title="Consulter tous les détails de la commande"
                                                    >
                                                        <i class="fa-solid fa-eye text-xs"></i>
                                                        <span>Détails</span>
                                                    </button>
                                                    <select 
                                                        data-action="change-order-status" 
                                                        data-id="${ord.id}"
                                                        class="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer min-h-[36px]"
                                                    >
                                                        <option value="" disabled selected>Modifier...</option>
                                                        <option value="pending" ${ord.status === 'pending' ? 'disabled' : ''}>En attente</option>
                                                        <option value="confirmed" ${ord.status === 'confirmed' ? 'disabled' : ''}>Confirmée</option>
                                                        <option value="shipped" ${ord.status === 'shipped' ? 'disabled' : ''}>Expédiée</option>
                                                        <option value="delivered" ${ord.status === 'delivered' ? 'disabled' : ''}>Livrée</option>
                                                        <option value="cancelled" ${ord.status === 'cancelled' ? 'disabled' : ''}>Annuler (Litige)</option>
                                                    </select>
                                                </div>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>

                        <!-- 2. Version Cartes pour Mobile (< md) : Padding réduit, badges contrastés, zones confortables -->
                        <div class="md:hidden flex flex-col gap-3 p-3">
                            ${filteredOrders.map((ord) => `
                                <div class="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3.5 flex flex-col gap-2.5">
                                    <div class="flex items-center justify-between border-b border-slate-200/60 pb-2">
                                        <div>
                                            <div class="flex items-center gap-1.5 flex-wrap">
                                                <span class="font-mono font-bold text-xs text-primary block">
                                                    ${escapeHTML(ord.reference || ('#CMD-' + (ord.id ? ord.id.slice(0, 6).toUpperCase() : '')))}
                                                </span>
                                                ${FEATURE_FLAGS.ADMIN_STATS_V2 && ord.is_same_room ? `
                                                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300" title="Commande passée depuis la même chambre">
                                                        <i class="fa-solid fa-door-closed text-[8px]"></i> Même chambre
                                                    </span>
                                                ` : ''}
                                            </div>
                                            <span class="text-[10px] text-slate-400">${ord.created_at ? new Date(ord.created_at).toLocaleDateString('fr-FR') : ''}</span>
                                        </div>
                                        <div class="flex items-center gap-1.5">
                                            ${renderPaymentBadge(ord.payment_method)}
                                            ${renderOrderStatusBadge(ord.status)}
                                        </div>
                                    </div>

                                    <div class="grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span class="text-[10px] text-slate-400 font-bold uppercase block">Client</span>
                                            <span class="font-bold text-slate-900 block truncate">${escapeHTML(ord.buyer_name || 'Invité')}</span>
                                            <a href="tel:${escapeHTML(ord.buyer_phone || '')}" class="text-[11px] text-primary hover:underline">${escapeHTML(ord.buyer_phone || '')}</a>
                                        </div>
                                        <div>
                                            <span class="text-[10px] text-slate-400 font-bold uppercase block">Lieu Livraison</span>
                                            <span class="text-slate-700 block truncate">${escapeHTML(formatCleanAddress(ord.delivery_address))}</span>
                                        </div>
                                    </div>

                                    <div class="flex items-center justify-between border-t border-slate-200/60 pt-2.5 gap-2">
                                        <div class="min-w-0 flex-1 pr-1">
                                            <span class="text-xs font-semibold text-slate-800 block truncate">${escapeHTML(ord.product?.title || 'Article')} (x${ord.quantity || 1})</span>
                                            <span class="font-heading font-extrabold text-sm text-slate-900 block mt-0.5 tabular-nums">${Number(ord.price).toLocaleString('fr-FR')} FCFA</span>
                                        </div>

                                        <div class="flex items-center gap-1.5 shrink-0">
                                            <button 
                                                type="button" 
                                                data-action="view-order-details" 
                                                data-id="${ord.id}"
                                                class="px-2.5 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 min-h-[44px] cursor-pointer"
                                                title="Consulter tous les détails"
                                            >
                                                <i class="fa-solid fa-eye text-xs"></i>
                                                <span>Détails</span>
                                            </button>
                                            <div class="w-32">
                                                <select 
                                                    data-action="change-order-status" 
                                                    data-id="${ord.id}"
                                                    class="w-full px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer min-h-[44px]"
                                                >
                                                    <option value="" disabled selected>Modifier...</option>
                                                    <option value="pending" ${ord.status === 'pending' ? 'disabled' : ''}>En attente</option>
                                                    <option value="confirmed" ${ord.status === 'confirmed' ? 'disabled' : ''}>Confirmée</option>
                                                    <option value="shipped" ${ord.status === 'shipped' ? 'disabled' : ''}>Expédiée</option>
                                                    <option value="delivered" ${ord.status === 'delivered' ? 'disabled' : ''}>Livrée</option>
                                                    <option value="cancelled" ${ord.status === 'cancelled' ? 'disabled' : ''}>Annuler</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderLocationsTab() {
        return `
            <div class="flex flex-col gap-5">
                <!-- Formulaire d'ajout d'un lieu -->
                <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-3">
                    <div>
                        <h3 class="font-heading font-extrabold text-base text-slate-900">Ajouter un Lieu ou Pavillon de Livraison</h3>
                        <p class="text-xs text-slate-500">Disponible immédiatement pour les étudiants lors de la commande</p>
                    </div>
                    <form id="form-add-location" class="flex flex-col sm:flex-row gap-3 items-end">
                        <div class="flex-1 w-full">
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="new-location-name">Nom du lieu ou pavillon *</label>
                            <input 
                                type="text" 
                                id="new-location-name" 
                                placeholder="Ex: Pavillon D, Site ENSA, Amphi B, Restaurant Universitaire..." 
                                required
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>
                        <button 
                            type="submit" 
                            id="btn-submit-location"
                            class="w-full sm:w-auto px-5 py-2.5 bg-primary hover:bg-primary-hover active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                        >
                            <i class="fa-solid fa-plus"></i>
                            <span>Ajouter ce lieu</span>
                        </button>
                    </form>
                </div>

                <!-- Liste des lieux configurés -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 class="font-heading font-extrabold text-base text-slate-900">Lieux et Pavillons de Livraison</h3>
                            <p class="text-xs text-slate-500">Activez ou désactivez les zones selon la disponibilité</p>
                        </div>
                        <span class="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full">${deliveryLocations.length} lieu${deliveryLocations.length > 1 ? 'x' : ''}</span>
                    </div>

                    ${deliveryLocations.length === 0 ? `
                        <div class="text-center py-10 text-slate-400 text-xs">Aucun lieu configuré pour le moment.</div>
                    ` : `
                        <!-- Version Desktop (Tableau HTML stylisé) -->
                        <div class="hidden md:block overflow-x-auto">
                            <table class="w-full text-left text-xs border-collapse">
                                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[11px] border-b border-slate-200/80">
                                    <tr>
                                        <th class="py-3 px-4">Nom du lieu</th>
                                        <th class="py-3 px-4">Statut</th>
                                        <th class="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${deliveryLocations.map((loc) => `
                                        <tr class="even:bg-slate-50/40 hover:bg-slate-50/80 transition-colors">
                                            <td class="py-3 px-4 font-bold text-slate-900 flex items-center gap-2">
                                                <i class="fa-solid fa-location-dot text-primary text-xs"></i>
                                                <span>${escapeHTML(loc.name)}</span>
                                            </td>
                                            <td class="py-3 px-4">
                                                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                    loc.is_active 
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                                        : 'bg-slate-100 text-slate-500'
                                                }">
                                                    ${loc.is_active ? 'Actif' : 'Désactivé'}
                                                </span>
                                            </td>
                                            <td class="py-3 px-4 text-right">
                                                <div class="flex items-center justify-end gap-1.5">
                                                    <button 
                                                        data-action="toggle-location" 
                                                        data-id="${loc.id}" 
                                                        data-active="${loc.is_active}"
                                                        class="px-2.5 py-1.5 text-xs font-bold rounded-lg border transition-all active:scale-95 cursor-pointer ${
                                                            loc.is_active 
                                                                ? 'border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100' 
                                                                : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                                        }"
                                                    >
                                                        ${loc.is_active ? 'Désactiver' : 'Activer'}
                                                    </button>
                                                    <button 
                                                        data-action="delete-location" 
                                                        data-id="${loc.id}" 
                                                        data-name="${escapeHTML(loc.name)}"
                                                        class="w-8 h-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                                                        title="Supprimer ce lieu"
                                                    >
                                                        <i class="fa-solid fa-trash-can text-xs"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>

                        <!-- Version Mobile (Cartes avec boutons tactiles min-h-[44px]) -->
                        <div class="md:hidden flex flex-col gap-2.5 p-3">
                            ${deliveryLocations.map((loc) => `
                                <div class="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-3 flex items-center justify-between gap-3">
                                    <div class="min-w-0">
                                        <div class="flex items-center gap-1.5">
                                            <i class="fa-solid fa-location-dot text-primary text-xs shrink-0"></i>
                                            <span class="font-bold text-slate-900 text-xs sm:text-sm truncate">${escapeHTML(loc.name)}</span>
                                        </div>
                                        <div class="flex items-center gap-1.5 mt-1">
                                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${loc.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-500'}">
                                                ${loc.is_active ? 'Actif' : 'Désactivé'}
                                            </span>
                                        </div>
                                    </div>

                                    <div class="flex items-center gap-1.5 shrink-0">
                                        <button 
                                            data-action="toggle-location" 
                                            data-id="${loc.id}" 
                                            data-active="${loc.is_active}"
                                            class="px-3 py-2 text-xs font-bold rounded-xl border transition-all active:scale-95 min-h-[44px] cursor-pointer ${
                                                loc.is_active 
                                                    ? 'border-amber-200 text-amber-800 bg-amber-50' 
                                                    : 'border-emerald-200 text-emerald-800 bg-emerald-50'
                                            }"
                                        >
                                            ${loc.is_active ? 'Pause' : 'Activer'}
                                        </button>
                                        <button 
                                            data-action="delete-location" 
                                            data-id="${loc.id}" 
                                            data-name="${escapeHTML(loc.name)}"
                                            class="w-11 h-11 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors flex items-center justify-center min-h-[44px] min-w-[44px] cursor-pointer"
                                            title="Supprimer"
                                        >
                                            <i class="fa-solid fa-trash-can text-xs"></i>
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderCarouselsTab() {
        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div>
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary mb-1">
                            <i class="fa-solid fa-sliders"></i>
                            <span>Panneau d'Accueil Widescreen (16:9)</span>
                        </div>
                        <h3 class="font-heading font-extrabold text-base sm:text-lg text-slate-900">Gestion des Affiches du Carrousel (Format 16:9)</h3>
                        <p class="text-xs text-slate-500">Diffusez des affiches et bannières graphiques (Canva, Photoshop) sur l'accueil. Affichage 100% visuel sans texte superposé.</p>
                    </div>
                    <span class="text-xs text-slate-500 font-bold bg-slate-100 px-3 py-1.5 rounded-full self-start sm:self-auto">
                        ${carouselSlides.length} affiche${carouselSlides.length > 1 ? 's' : ''}
                    </span>
                </div>

                <!-- Formulaire d'ajout d'une affiche -->
                <div class="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
                    <div class="border-b border-slate-100 pb-3 flex items-center justify-between">
                        <div>
                            <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Ajouter une affiche / bannière 16:9 (Image pure)</h4>
                            <p class="text-xs text-slate-500">L'image sera affichée en plein écran 16:9 sans texte HTML ni filtre sur la marketplace</p>
                        </div>
                        <span class="text-xs font-bold text-accent px-2 py-0.5 bg-accent/10 rounded-md">Format 16:9</span>
                    </div>

                    <form id="form-add-carousel-slide" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <!-- Nom de référence interne -->
                        <div class="flex flex-col gap-1 md:col-span-2">
                            <label class="text-xs font-bold text-slate-700" for="slide-title-input">Nom de référence de l'affiche *</label>
                            <input 
                                type="text" 
                                id="slide-title-input" 
                                placeholder="Ex: Affiche Bienvenue Pavillons, Promo Rentrée, Partenariat Amicale" 
                                required
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Type d'affiche -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="slide-type-select">Catégorie de l'affiche *</label>
                            <select 
                                id="slide-type-select" 
                                required
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                                <option value="annonce">📢 Annonce Campus (Infos officielles, vie universitaire)</option>
                                <option value="pub">🔥 Bons Plans & Promotions (Offres marchandes)</option>
                                <option value="partenaire">🤝 Partenariat Officiel (Amicales, Commerces, Sponsors)</option>
                            </select>
                        </div>

                        <!-- Ordre d'affichage -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="slide-order-input">Ordre d'affichage (numérique)</label>
                            <input 
                                type="number" 
                                id="slide-order-input" 
                                value="${carouselSlides.length + 1}"
                                min="1"
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Image 16:9 (Upload OU URL) -->
                        <div class="flex flex-col gap-1.5 md:col-span-2 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                            <span class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <i class="fa-solid fa-image text-primary"></i>
                                Visuel de l'affiche 16:9 (Fichier ou URL) *
                            </span>
                            <p class="text-[11px] text-slate-500">Téléversez un visuel 16:9 (ex: 1600×900 px conçu sur Canva ou Photoshop) ou renseignez son URL directe. L'affiche sera diffusée telle quelle, sans aucun texte superposé.</p>
                            
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-600 mb-1" for="slide-image-file">Téléverser depuis l'appareil :</label>
                                    <input 
                                        type="file" 
                                        id="slide-image-file" 
                                        accept="image/*"
                                        class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
                                    >
                                </div>
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-600 mb-1" for="slide-image-url">Ou URL directe de l'affiche :</label>
                                    <input 
                                        type="text" 
                                        id="slide-image-url" 
                                        placeholder="https://... ou /assets/banners/mon-affiche.svg" 
                                        class="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-primary/20 focus:outline-none min-h-[38px]"
                                    >
                                </div>
                            </div>
                        </div>

                        <!-- Bouton de soumission -->
                        <div class="flex items-center md:col-span-2 justify-end">
                            <button 
                                type="submit" 
                                id="btn-submit-carousel-slide"
                                class="px-6 py-2.5 bg-primary hover:bg-primary-hover active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                                <i class="fa-solid fa-plus"></i>
                                <span>Publier cette affiche 16:9</span>
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Liste des affiches configurées -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Affiches Actuelles du Carrousel</h4>
                            <p class="text-xs text-slate-500">Activez, mettez en pause ou supprimez les affiches diffusées sur l'accueil</p>
                        </div>
                    </div>

                    ${carouselSlides.length === 0 ? `
                        <div class="text-center py-10 text-slate-400 text-xs">Aucune affiche personnalisée configurée. Les 3 bannières par défaut sont diffusées.</div>
                    ` : `
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5">
                            ${carouselSlides.map((slide) => {
                                const typeConfig = CAROUSEL_TYPES[slide.slide_type] || CAROUSEL_TYPES.annonce;
                                const hasImg = Boolean(slide.image_url && slide.image_url.trim());

                                return `
                                    <div class="bg-slate-50 rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between shadow-2xs group">
                                        <!-- Aperçu 16:9 miniature pure (sans overlay sombre) -->
                                        <div class="w-full aspect-[16/9] relative overflow-hidden bg-slate-950 flex items-center justify-center">
                                            ${hasImg ? `
                                                <img 
                                                    src="${escapeHTML(slide.image_url)}" 
                                                    alt="${escapeHTML(slide.title)}" 
                                                    class="w-full h-full object-cover"
                                                    onerror="this.style.display='none'"
                                                />
                                            ` : `
                                                <div class="flex flex-col items-center justify-center text-white/60 p-4 text-center">
                                                    <i class="fa-solid fa-image text-2xl mb-1"></i>
                                                    <span class="text-xs font-bold line-clamp-1">${escapeHTML(slide.title)}</span>
                                                </div>
                                            `}
                                        </div>

                                        <!-- Détails & Actions -->
                                        <div class="p-3.5 flex flex-col gap-2.5">
                                            <div class="flex items-center justify-between text-xs">
                                                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${typeConfig.badgeColor}">
                                                    <i class="fa-solid ${typeConfig.icon}"></i>
                                                    <span>${escapeHTML(typeConfig.label || slide.slide_type)}</span>
                                                </span>
                                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${slide.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-600'}">
                                                    ${slide.is_active ? 'Visible en ligne' : 'En pause'}
                                                </span>
                                            </div>

                                            <div>
                                                <h5 class="font-heading font-extrabold text-xs sm:text-sm text-slate-900 line-clamp-1">${escapeHTML(slide.title)}</h5>
                                                <span class="text-[11px] text-slate-400">Ordre d'affichage : <strong>#${slide.display_order || 0}</strong></span>
                                            </div>

                                            <div class="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-200/60">
                                                <button 
                                                    data-action="toggle-slide" 
                                                    data-id="${slide.id}" 
                                                    data-active="${slide.is_active}"
                                                    class="px-2.5 py-1 text-xs font-bold rounded-lg border transition-all active:scale-95 cursor-pointer ${
                                                        slide.is_active 
                                                            ? 'border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100' 
                                                            : 'border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                                    }"
                                                >
                                                    ${slide.is_active ? 'Mettre en pause' : 'Activer'}
                                                </button>
                                                <button 
                                                    data-action="delete-slide" 
                                                    data-id="${slide.id}" 
                                                    data-title="${escapeHTML(slide.title)}"
                                                    class="w-8 h-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                                                    title="Supprimer cette affiche"
                                                >
                                                    <i class="fa-solid fa-trash-can text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderPartnersTab() {
        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div>
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary mb-1">
                            <i class="fa-solid fa-handshake"></i>
                            <span>Écosystème & Alliances Campus UIDT</span>
                        </div>
                        <h3 class="font-heading font-extrabold text-base sm:text-lg text-slate-900">Gestion des Partenaires Officiels</h3>
                        <p class="text-xs text-slate-500">Ajoutez, activez ou gérez les partenaires affichés en bas de page (Amicales, Paiements, Commerces).</p>
                    </div>
                    <span class="text-xs text-slate-500 font-bold bg-slate-100 px-3 py-1.5 rounded-full self-start sm:self-auto">
                        ${partners.length} partenaire${partners.length > 1 ? 's' : ''}
                    </span>
                </div>

                <!-- Formulaire d'ajout d'un partenaire -->
                <div class="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
                    <div class="border-b border-slate-100 pb-3 flex items-center justify-between">
                        <div>
                            <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Ajouter un nouveau partenaire officiel</h4>
                            <p class="text-xs text-slate-500">Visible dans la section "Nos Partenaires" en bas de page</p>
                        </div>
                    </div>

                    <form id="form-add-partner" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <!-- Nom -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-name-input">Nom du partenaire *</label>
                            <input 
                                type="text" 
                                id="partner-name-input" 
                                placeholder="Ex: Wave Sénégal, Amicale SES UIDT, Burger Campus..." 
                                required
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Catégorie -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-category-select">Catégorie de partenariat *</label>
                            <select 
                                id="partner-category-select" 
                                required
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                                <option value="amicale">🎓 Amicale ou Association étudiante</option>
                                <option value="payment">🛡️ Solution de Paiement Sécurisé</option>
                                <option value="local_business">🍽️ Commerce ou Restauration locale</option>
                                <option value="sponsor">🏆 Sponsor ou Institution partenaire</option>
                                <option value="autre">🤝 Autre Service</option>
                            </select>
                        </div>

                        <!-- Badge -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-badge-input">Badge officiel</label>
                            <input 
                                type="text" 
                                id="partner-badge-input" 
                                placeholder="Ex: Partenaire Officiel, Paiement Certifié, Commerce Agréé" 
                                value="Partenaire Officiel"
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Avantage étudiant (Perk) -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-perk-input">Avantage pour les étudiants (Perk)</label>
                            <input 
                                type="text" 
                                id="partner-perk-input" 
                                placeholder="Ex: Paiement 0% de frais, Menus étudiants dès 1 000 F, Ateliers gratuits" 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Description -->
                        <div class="flex flex-col gap-1 md:col-span-2">
                            <label class="text-xs font-bold text-slate-700" for="partner-desc-input">Description courte</label>
                            <input 
                                type="text" 
                                id="partner-desc-input" 
                                placeholder="Ex: Solution de paiement mobile rapide sans frais pour tous les étudiants et vendeurs." 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Logo (Upload OU URL) -->
                        <div class="flex flex-col gap-1.5 md:col-span-2 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                            <span class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                <i class="fa-solid fa-circle-user text-primary"></i>
                                Logo du Partenaire
                            </span>
                            <p class="text-[11px] text-slate-500">Sélectionnez le fichier logo (compressé automatiquement en carré 400x400) ou collez une URL d'image.</p>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-600 mb-1" for="partner-logo-file">Fichier depuis l'appareil :</label>
                                    <input 
                                        type="file" 
                                        id="partner-logo-file" 
                                        accept="image/*"
                                        class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
                                    >
                                </div>
                                <div>
                                    <label class="block text-[11px] font-semibold text-slate-600 mb-1" for="partner-logo-url">Ou URL directe du logo :</label>
                                    <input 
                                        type="text" 
                                        id="partner-logo-url" 
                                        placeholder="https://... ou /assets/wave.jpg" 
                                        class="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-primary/20 focus:outline-none min-h-[38px]"
                                    >
                                </div>
                            </div>
                        </div>

                        <!-- Numéro WhatsApp Direct du Partenaire -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-whatsapp-phone-input">Numéro WhatsApp direct (Optionnel)</label>
                            <input 
                                type="tel" 
                                id="partner-whatsapp-phone-input" 
                                placeholder="Ex: 77 123 45 67 ou 221771234567" 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Lien Web / Site officiel -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-link-url-input">Site Web officiel (Optionnel)</label>
                            <input 
                                type="text" 
                                id="partner-link-url-input" 
                                placeholder="https://... ou https://wa.me/221..." 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Ordre d'affichage -->
                        <div class="flex flex-col gap-1">
                            <label class="text-xs font-bold text-slate-700" for="partner-order-input">Ordre d'affichage</label>
                            <input 
                                type="number" 
                                id="partner-order-input" 
                                value="${partners.length + 1}"
                                min="1"
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                            >
                        </div>

                        <!-- Bouton de soumission -->
                        <div class="flex items-end md:col-span-2">
                            <button 
                                type="submit" 
                                id="btn-submit-partner"
                                class="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-primary-hover active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer"
                            >
                                <i class="fa-solid fa-plus"></i>
                                <span>Ajouter ce partenaire officiel</span>
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Liste des partenaires configurés -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Partenaires Enregistrés</h4>
                            <p class="text-xs text-slate-500">Gérez la présence et l'ordre d'affichage des partenaires</p>
                        </div>
                    </div>

                    ${partners.length === 0 ? `
                        <div class="text-center py-10 text-slate-400 text-xs">Aucun partenaire configuré. Les partenaires par défaut sont affichés.</div>
                    ` : `
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5">
                            ${partners.map((partner) => {
                                const catConfig = PARTNER_CATEGORIES[partner.category] || PARTNER_CATEGORIES.autre;
                                const hasLogo = Boolean(partner.logo_url && partner.logo_url.trim());
                                const initial = (partner.name?.[0] || 'P').toUpperCase();

                                return `
                                    <div class="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 flex flex-col justify-between gap-3 shadow-2xs group">
                                        <div class="flex items-start gap-3">
                                            <div class="w-12 h-12 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center overflow-hidden shrink-0">
                                                ${hasLogo ? `
                                                    <img 
                                                        src="${escapeHTML(partner.logo_url)}" 
                                                        alt="${escapeHTML(partner.name)}" 
                                                        class="w-full h-full object-contain p-1"
                                                        onerror="this.parentElement.innerHTML='<span class=\\'font-bold text-primary text-sm\\'>${escapeHTML(initial)}</span>'"
                                                    />
                                                ` : `
                                                    <span class="font-bold text-primary text-sm">${escapeHTML(initial)}</span>
                                                `}
                                            </div>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex items-center gap-1.5 flex-wrap">
                                                    <span class="px-2 py-0.5 rounded-full text-[9px] font-bold ${catConfig.badgeClass || 'bg-slate-200 text-slate-700'}">
                                                        ${escapeHTML(partner.category_label || catConfig.label)}
                                                    </span>
                                                    <span class="px-2 py-0.5 rounded-full text-[9px] font-bold ${partner.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-600'}">
                                                        ${partner.is_active ? 'Actif' : 'Pause'}
                                                    </span>
                                                </div>
                                                <h5 class="font-heading font-bold text-slate-900 text-xs sm:text-sm truncate mt-1">${escapeHTML(partner.name)}</h5>
                                            </div>
                                        </div>

                                        ${partner.perk ? `
                                            <div class="p-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-[10px] text-emerald-800 font-semibold line-clamp-1">
                                                🎁 ${escapeHTML(partner.perk)}
                                            </div>
                                        ` : ''}

                                        ${partner.whatsapp_phone ? `
                                            <div class="flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
                                                <i class="fa-brands fa-whatsapp text-xs"></i>
                                                <span class="font-mono">${escapeHTML(partner.whatsapp_phone)}</span>
                                            </div>
                                        ` : ''}

                                        <div class="flex items-center justify-between pt-2 border-t border-slate-200/60">
                                            <span class="text-[10px] text-slate-400">#${partner.display_order || 0}</span>
                                            <div class="flex items-center gap-1.5">
                                                <button 
                                                    data-action="toggle-partner" 
                                                    data-id="${partner.id}" 
                                                    data-active="${partner.is_active}"
                                                    class="px-2.5 py-1 text-xs font-bold rounded-lg border transition-all active:scale-95 cursor-pointer ${
                                                        partner.is_active 
                                                            ? 'border-amber-200 text-amber-800 bg-amber-50 hover:bg-amber-100' 
                                                            : 'border-emerald-200 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                                    }"
                                                >
                                                    ${partner.is_active ? 'Pause' : 'Activer'}
                                                </button>
                                                <button 
                                                    data-action="delete-partner" 
                                                    data-id="${partner.id}" 
                                                    data-name="${escapeHTML(partner.name)}"
                                                    class="w-8 h-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center justify-center cursor-pointer"
                                                    title="Supprimer ce partenaire"
                                                >
                                                    <i class="fa-solid fa-trash-can text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderAmbassadorsTab() {
        const pendingList = ambassadorReport?.pending_requests || [];
        const ambassadorsList = ambassadorReport?.ambassadors || [];

        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête + Filtre Mois + Copier pour WhatsApp -->
                <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 class="font-heading font-extrabold text-lg sm:text-xl text-slate-900 flex items-center gap-2">
                            <i class="fa-solid fa-medal text-amber-500"></i>
                            <span>Programme Ambassadeurs</span>
                        </h2>
                        <p class="text-xs text-slate-500 mt-0.5">Validation des candidatures, suivi mensuel des filleuls et calcul des récompenses Sargal.</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <input
                            type="month"
                            id="ambassador-month-filter"
                            value="${escapeHTML(ambassadorPeriodMonth)}"
                            class="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none min-h-[40px]"
                        >
                        <button
                            type="button"
                            id="btn-copy-ambassadors-whatsapp"
                            class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs rounded-xl shadow-xs transition-colors min-h-[40px] cursor-pointer flex items-center gap-1.5"
                        >
                            <i class="fa-brands fa-whatsapp text-sm"></i>
                            <span>Copier pour WhatsApp</span>
                        </button>
                    </div>
                </div>

                <!-- Section Demandes en attente -->
                <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
                    <div class="flex items-center justify-between">
                        <h3 class="font-heading font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                            <i class="fa-solid fa-hourglass-half text-amber-500"></i>
                            <span>Demandes en attente (${pendingList.length})</span>
                        </h3>
                    </div>

                    ${pendingList.length === 0 ? `
                        <p class="text-xs text-slate-400 py-3">Aucune demande d'ambassadeur en attente.</p>
                    ` : `
                        <div class="flex flex-col gap-2.5">
                            ${pendingList.map((req) => {
                                const fullName = `${req.prenom || ''} ${req.nom || ''}`.trim() || 'Étudiant UIDT';
                                const dateLabel = req.created_at ? new Date(req.created_at).toLocaleDateString('fr-FR') : '—';
                                return `
                                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                                        <div class="min-w-0">
                                            <button
                                                type="button"
                                                data-amb-detail="${escapeHTML(req.id)}"
                                                class="font-heading font-bold text-sm text-slate-900 hover:text-primary hover:underline truncate cursor-pointer text-left block"
                                                title="Consulter la fiche complète"
                                            >
                                                ${escapeHTML(fullName)}
                                            </button>
                                            <p class="text-xs text-slate-500 truncate">${escapeHTML(req.email || '')} • Inscrit le ${escapeHTML(dateLabel)}</p>
                                        </div>
                                        <div class="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                data-amb-review="${escapeHTML(req.id)}"
                                                data-amb-decision="approved"
                                                class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer min-h-[38px]"
                                            >
                                                Valider
                                            </button>
                                            <button
                                                type="button"
                                                data-amb-review="${escapeHTML(req.id)}"
                                                data-amb-decision="rejected"
                                                class="px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 font-bold text-xs rounded-xl transition-colors cursor-pointer min-h-[38px]"
                                            >
                                                Refuser
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>

                <!-- Section Suivi mensuel -->
                <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col gap-4">
                    <div class="flex items-center justify-between">
                        <h3 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">
                            Suivi mensuel — ${escapeHTML(ambassadorPeriodMonth)}
                        </h3>
                        ${isLoadingAmbassadors ? `<span class="text-xs text-primary font-semibold"><i class="fa-solid fa-circle-notch fa-spin mr-1"></i>Actualisation...</span>` : ''}
                    </div>

                    ${ambassadorsList.length === 0 ? `
                        <p class="text-xs text-slate-400 py-4 text-center">Aucun ambassadeur approuvé pour le moment.</p>
                    ` : `
                        <div class="overflow-x-auto">
                            <table class="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr class="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                                        <th class="py-2.5 px-3 font-bold">Nom</th>
                                        <th class="py-2.5 px-3 font-bold">Code</th>
                                        <th class="py-2.5 px-3 font-bold text-center">Inscrits</th>
                                        <th class="py-2.5 px-3 font-bold text-center">Acheteurs actifs</th>
                                        <th class="py-2.5 px-3 font-bold text-center">Vendeurs payants</th>
                                        <th class="py-2.5 px-3 font-bold">Récompense due</th>
                                        <th class="py-2.5 px-3 font-bold text-center">Versée</th>
                                        <th class="py-2.5 px-3 font-bold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${ambassadorsList.map((amb) => {
                                        const fullName = `${amb.prenom || ''} ${amb.nom || ''}`.trim() || 'Ambassadeur';
                                        const pts = Number(amb.points_sargal ?? 0);
                                        const bonusBadge = amb.bonus_label
                                            ? `<span class="inline-block ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold">${escapeHTML(amb.bonus_label)}</span>`
                                            : '';
                                        return `
                                            <tr class="hover:bg-slate-50/80">
                                                <td class="py-3 px-3 font-bold text-slate-900">
                                                    <button
                                                        type="button"
                                                        data-amb-detail="${escapeHTML(amb.id)}"
                                                        class="text-left font-bold text-slate-900 hover:text-primary hover:underline cursor-pointer"
                                                        title="Consulter les infos de cet ambassadeur"
                                                    >
                                                        ${escapeHTML(fullName)}
                                                    </button>
                                                </td>
                                                <td class="py-3 px-3 font-mono font-bold text-primary">${escapeHTML(amb.ambassador_code || '')}</td>
                                                <td class="py-3 px-3 text-center font-semibold text-slate-700">${Number(amb.inscrits_count || 0)}</td>
                                                <td class="py-3 px-3 text-center font-semibold text-slate-700">${Number(amb.active_buyers_count || 0)}</td>
                                                <td class="py-3 px-3 text-center font-semibold text-slate-700">${Number(amb.paid_sellers_count || 0)}</td>
                                                <td class="py-3 px-3 font-bold text-slate-900">
                                                    <span>${pts} pts Sargal</span>${bonusBadge}
                                                </td>
                                                <td class="py-3 px-3 text-center">
                                                    <input
                                                        type="checkbox"
                                                        class="ambassador-payout-checkbox w-4 h-4 accent-emerald-600 cursor-pointer"
                                                        data-amb-id="${escapeHTML(amb.id)}"
                                                        ${amb.is_paid ? 'checked' : ''}
                                                        aria-label="Récompense versée pour ${escapeHTML(fullName)}"
                                                    >
                                                </td>
                                                <td class="py-3 px-3 text-right">
                                                    <button
                                                        type="button"
                                                        data-amb-remove="${escapeHTML(amb.id)}"
                                                        data-amb-name="${escapeHTML(fullName)}"
                                                        class="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors inline-flex items-center justify-center cursor-pointer"
                                                        title="Supprimer cet ambassadeur"
                                                        aria-label="Supprimer l'ambassadeur ${escapeHTML(fullName)}"
                                                    >
                                                        <i class="fa-solid fa-trash-can text-xs"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    `}
                </div>

                ${(ambassadorReport?.rejected_requests || []).length > 0 ? `
                    <!-- Section Demandes refusées (ré-autorisation possible) -->
                    <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col gap-3">
                        <h3 class="font-heading font-extrabold text-sm text-slate-700 flex items-center gap-2">
                            <i class="fa-solid fa-ban text-rose-500"></i>
                            <span>Demandes refusées (${(ambassadorReport?.rejected_requests || []).length})</span>
                        </h3>
                        <div class="flex flex-col gap-2">
                            ${(ambassadorReport?.rejected_requests || []).map((req) => {
                                const fullName = `${req.prenom || ''} ${req.nom || ''}`.trim() || 'Étudiant UIDT';
                                return `
                                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                                        <div class="min-w-0">
                                            <button type="button" data-amb-detail="${escapeHTML(req.id)}" class="font-bold text-xs text-slate-900 hover:text-primary hover:underline cursor-pointer text-left truncate block">${escapeHTML(fullName)}</button>
                                            <p class="text-[11px] text-slate-500 truncate">${escapeHTML(req.email || '')}</p>
                                        </div>
                                        <div class="flex items-center gap-2 shrink-0">
                                            <button type="button" data-amb-review="${escapeHTML(req.id)}" data-amb-decision="none" class="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl cursor-pointer">
                                                Ré-autoriser
                                            </button>
                                            <button type="button" data-amb-review="${escapeHTML(req.id)}" data-amb-decision="approved" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer">
                                                Nommer ambassadeur
                                            </button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }

    function renderBroadcastTab() {
        const totalSubs = pushSubscribersCount?.total || 0;
        const sellersSubs = pushSubscribersCount?.sellers || 0;
        const buyersSubs = pushSubscribersCount?.buyers || 0;

        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête Statistique & Identité du Studio Push -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div>
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary mb-1">
                            <i class="fa-solid fa-paper-plane"></i>
                            <span>Studio de Diffusion Web Push Platform-Wide</span>
                        </div>
                        <h3 class="font-heading font-extrabold text-base sm:text-xl text-slate-900">Diffuser des Notifications Push Instantanées</h3>
                        <p class="text-xs text-slate-500 max-w-2xl mt-0.5">Diffusez des alertes en direct sur les téléphones (verrouillés ou en veille) et ordinateurs des étudiants, clients et marchands de l'UIDT.</p>
                    </div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <div class="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5">
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <div class="flex flex-col">
                                <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Abonnés en veille</span>
                                <span class="text-xs font-black text-slate-900" id="broadcast-subscribers-badge">${totalSubs} appareil${totalSubs > 1 ? 's' : ''} actif${totalSubs > 1 ? 's' : ''}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Grille Principale : Formulaire de Composition (Gauche) & Live Mockup Smartphone (Droite) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <!-- Colonne Gauche : Formulaire de Diffusion (7 colonnes) -->
                    <div class="lg:col-span-7 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
                        <div class="border-b border-slate-100 pb-3 flex items-center justify-between">
                            <div>
                                <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Rédiger un message de diffusion</h4>
                                <p class="text-xs text-slate-500">Les notifications sont reçues même avec le navigateur fermé</p>
                            </div>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-primary border border-blue-100">
                                <i class="fa-solid fa-tower-broadcast mr-1"></i>VAPID Native
                            </span>
                        </div>

                        <form id="form-broadcast-push" class="flex flex-col gap-4">
                            <!-- Titre de l'alerte -->
                            <div class="flex flex-col gap-1">
                                <div class="flex items-center justify-between">
                                    <label class="text-xs font-bold text-slate-700" for="broadcast-title-input">Titre de la notification *</label>
                                    <span class="text-[10px] font-semibold text-slate-400" id="title-char-count">0 / 60</span>
                                </div>
                                <input 
                                    type="text" 
                                    id="broadcast-title-input" 
                                    maxlength="60" 
                                    placeholder="Ex: 🔥 Flash Info : Bons plans du jour au Pavillon A !" 
                                    required
                                    class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                                />
                            </div>

                            <!-- Corps du message -->
                            <div class="flex flex-col gap-1">
                                <div class="flex items-center justify-between">
                                    <label class="text-xs font-bold text-slate-700" for="broadcast-body-input">Corps du message (texte de l'alerte) *</label>
                                    <span class="text-[10px] font-semibold text-slate-400" id="body-char-count">0 / 210</span>
                                </div>
                                <textarea 
                                    id="broadcast-body-input" 
                                    rows="3" 
                                    maxlength="210" 
                                    placeholder="Ex: Les restaurants et boutiques du campus viennent de publier de nouveaux articles. Commandez vite et faites-vous livrer en chambre !" 
                                    required
                                    class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all resize-none"
                                ></textarea>
                            </div>

                            <!-- Audience Cible -->
                            <div class="flex flex-col gap-1.5">
                                <label class="text-xs font-bold text-slate-700">Audience cible (qui reçoit l'alerte ?)</label>
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <label class="cursor-pointer border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center gap-1.5 hover:border-primary/50 transition-all has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:shadow-2xs">
                                        <input type="radio" name="broadcast-audience" value="all" checked class="sr-only" />
                                        <i class="fa-solid fa-users text-primary text-base"></i>
                                        <span class="text-xs font-extrabold text-slate-800">Tout le monde</span>
                                        <span class="text-[10px] text-slate-500">Tous les abonnés</span>
                                    </label>
                                    <label class="cursor-pointer border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center gap-1.5 hover:border-primary/50 transition-all has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:shadow-2xs">
                                        <input type="radio" name="broadcast-audience" value="sellers" class="sr-only" />
                                        <i class="fa-solid fa-store text-emerald-600 text-base"></i>
                                        <span class="text-xs font-extrabold text-slate-800">Marchands</span>
                                        <span class="text-[10px] text-slate-500">Boutiques (${sellersSubs})</span>
                                    </label>
                                    <label class="cursor-pointer border border-slate-200 rounded-xl p-3 flex flex-col items-center text-center gap-1.5 hover:border-primary/50 transition-all has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:checked]:shadow-2xs">
                                        <input type="radio" name="broadcast-audience" value="buyers" class="sr-only" />
                                        <i class="fa-solid fa-graduation-cap text-amber-600 text-base"></i>
                                        <span class="text-xs font-extrabold text-slate-800">Étudiants</span>
                                        <span class="text-[10px] text-slate-500">Acheteurs (${buyersSubs})</span>
                                    </label>
                                </div>
                            </div>

                            <!-- Lien de redirection au clic -->
                            <div class="flex flex-col gap-2">
                                <label class="text-xs font-bold text-slate-700" for="broadcast-url-input">Lien de redirection au clic (URL de destination)</label>
                                <div class="flex items-center gap-2">
                                    <input 
                                        type="text" 
                                        id="broadcast-url-input" 
                                        value="/" 
                                        placeholder="/ ou /#catalog ou /#shop/..." 
                                        class="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[44px]"
                                    />
                                    <button
                                        type="button"
                                        id="btn-test-broadcast-url"
                                        class="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer min-h-[44px] shrink-0"
                                        title="Tester le lien de redirection dans un nouvel onglet"
                                    >
                                        <i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i>
                                        <span>Tester</span>
                                    </button>
                                </div>
                                <!-- Raccourcis rapides (routes de l'application) -->
                                <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                                    <span class="text-[10px] text-slate-400 font-semibold">Pages :</span>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/">Accueil (/)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#catalog">Catalogue (/#catalog)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#orders">Commandes client (/#orders)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#classement">Classement (/#classement)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#passer-annonce">Passer annonce (/#passer-annonce)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#seller">Espace Vendeur (/#seller)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#seller/orders">Commandes Vendeur (/#seller/orders)</button>
                                    <button type="button" class="btn-url-preset px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold transition-all cursor-pointer" data-url="/#profile">Profil (/#profile)</button>
                                </div>
                                <!-- Ciblage direct d'une boutique, d'un partenaire ou d'un produit -->
                                <div class="pt-0.5">
                                    <select
                                        id="broadcast-url-target-select"
                                        class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all cursor-pointer"
                                    >
                                        <option value="">Ou choisir une boutique, un partenaire ou un produit précis...</option>
                                        ${activeSellers.length > 0 ? `
                                            <optgroup label="Boutiques actives">
                                                ${activeSellers.slice(0, 50).map((s) => `<option value="/#shop/${escapeHTML(s.id)}">Boutique : ${escapeHTML(s.shop_name || s.full_name || s.email || s.id)}</option>`).join('')}
                                            </optgroup>
                                        ` : ''}
                                        ${partners.length > 0 ? `
                                            <optgroup label="Partenaires">
                                                ${partners.slice(0, 30).map((p) => `<option value="/#partner/${escapeHTML(p.id)}">Partenaire : ${escapeHTML(p.name || p.title || p.id)}</option>`).join('')}
                                            </optgroup>
                                        ` : ''}
                                        ${allProducts.length > 0 ? `
                                            <optgroup label="Produits récents">
                                                ${allProducts.slice(0, 50).map((prod) => `<option value="/#product/${escapeHTML(prod.id)}">Produit : ${escapeHTML(prod.name || prod.title || prod.id)}</option>`).join('')}
                                            </optgroup>
                                        ` : ''}
                                    </select>
                                </div>
                            </div>

                            <!-- Bouton d'action principal -->
                            <div class="pt-2">
                                <button 
                                    type="submit" 
                                    id="btn-submit-broadcast" 
                                    class="w-full px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-heading font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    <i class="fa-solid fa-paper-plane"></i>
                                    <span>Diffuser la notification push maintenant 📢</span>
                                </button>
                            </div>
                        </form>
                    </div>

                    <!-- Colonne Droite : Live Smartphone Mockup (5 colonnes) -->
                    <div class="lg:col-span-5 flex flex-col gap-4">
                        <div class="bg-gradient-to-b from-slate-900 to-slate-950 p-5 rounded-3xl border border-slate-800 shadow-xl text-white flex flex-col items-center">
                            <div class="w-full flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                                <span class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                                    <i class="fa-solid fa-mobile-screen text-primary"></i>
                                    <span>Aperçu Écran de Veille (Mobile)</span>
                                </span>
                                <span class="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">En direct</span>
                            </div>

                            <!-- Mockup Smartphone Frame -->
                            <div class="w-full max-w-[280px] bg-slate-900/90 rounded-[2.5rem] p-3 border-4 border-slate-700 shadow-2xl relative select-none">
                                <!-- Encoche haut -->
                                <div class="w-20 h-3.5 bg-slate-800 rounded-full mx-auto mb-4 flex items-center justify-center">
                                    <div class="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-700"></div>
                                </div>

                                <!-- Heure et Date -->
                                <div class="text-center mb-6">
                                    <span class="text-3xl font-black tracking-tight font-heading text-white block">14:30</span>
                                    <span class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mt-0.5">Campus Market • Thiès</span>
                                </div>

                                <!-- Carte de Notification Native Glassmorphism -->
                                <div class="w-full bg-white/15 backdrop-blur-md rounded-2xl p-3 border border-white/20 shadow-lg text-white flex flex-col gap-1.5 transition-all">
                                    <div class="flex items-center justify-between">
                                        <div class="flex items-center gap-1.5">
                                            <div class="w-4 h-4 rounded-md bg-white p-0.5 flex items-center justify-center">
                                                <img src="${logoUrl}" alt="Logo" class="w-full h-full object-contain" />
                                            </div>
                                            <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-200">CAMPUS MARKET</span>
                                        </div>
                                        <span class="text-[9px] text-slate-300">maintenant</span>
                                    </div>
                                    <div class="flex flex-col gap-0.5 mt-0.5">
                                        <span class="text-xs font-extrabold text-white leading-tight break-words" id="mockup-notification-title">
                                            🔥 Flash Info : Bons plans du jour !
                                        </span>
                                        <span class="text-[11px] text-slate-200 leading-snug break-words" id="mockup-notification-body">
                                            Les restaurants et boutiques du campus viennent de publier de nouveaux articles...
                                        </span>
                                    </div>
                                </div>

                                <!-- Bas Smartphone / Barre Home -->
                                <div class="w-24 h-1 bg-white/30 rounded-full mx-auto mt-12 mb-1"></div>
                            </div>

                            <!-- Conseil SuperAdmin -->
                            <div class="w-full mt-4 p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-300 flex items-start gap-2">
                                <i class="fa-solid fa-lightbulb text-amber-400 text-xs shrink-0 mt-0.5"></i>
                                <span>Les notifications push avec 1 émoji ont un taux d'ouverture 40% supérieur auprès des étudiants.</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Historique des Campagnes Envoyées -->
                <div class="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col gap-4">
                    <div class="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div class="flex items-center gap-2">
                                <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900">Historique des diffusions récentes</h4>
                                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    En direct
                                </span>
                            </div>
                            <p class="text-xs text-slate-500">Traçabilité complète synchronisée en temps réel avec la base de données</p>
                        </div>
                        <div class="flex items-center gap-2">
                            <button
                                type="button"
                                id="btn-refresh-push-history"
                                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer"
                                title="Synchroniser l'historique avec la base de données"
                            >
                                <i class="fa-solid fa-arrows-rotate text-[11px]"></i>
                                <span class="hidden sm:inline">Synchroniser</span>
                            </button>
                            <span class="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                                ${pushBroadcasts.length} diffusion${pushBroadcasts.length > 1 ? 's' : ''}
                            </span>
                        </div>
                    </div>

                    ${pushHistoryError ? `
                        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                            <i class="fa-solid fa-triangle-exclamation text-amber-600 mt-0.5 shrink-0"></i>
                            <div class="flex-1 min-w-0">
                                <span class="font-bold block">Synchronisation de l'historique incomplète</span>
                                <span class="text-[11px] text-amber-800 break-words">${escapeHTML(pushHistoryError)}</span>
                            </div>
                        </div>
                    ` : ''}

                    ${pushBroadcasts.length === 0 ? `
                        <div class="text-center py-8 text-slate-400 text-xs flex flex-col items-center gap-2">
                            <i class="fa-solid fa-bullhorn text-3xl text-slate-300"></i>
                            <p>Aucune diffusion push enregistrée pour le moment. Rédigez votre premier message ci-dessus !</p>
                        </div>
                    ` : `
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs">
                                <thead class="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-200">
                                    <tr>
                                        <th class="py-3 px-3">Date & Heure</th>
                                        <th class="py-3 px-3">Titre & Message</th>
                                        <th class="py-3 px-3">Audience</th>
                                        <th class="py-3 px-3">Délivrabilité</th>
                                        <th class="py-3 px-3">Redirection</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${pushBroadcasts.map((b) => {
                                        const dateStr = b.created_at ? new Date(b.created_at).toLocaleDateString('fr-FR', {
                                            day: '2-digit',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        }) : 'Récent';
                                        const audienceLabel = b.target_audience === 'sellers' ? 'Marchands' : (b.target_audience === 'buyers' ? 'Étudiants' : 'Tous');
                                        const audienceBadge = b.target_audience === 'sellers' ? 'bg-emerald-50 text-emerald-700' : (b.target_audience === 'buyers' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-primary');

                                        return `
                                            <tr class="hover:bg-slate-50 transition-colors">
                                                <td class="py-3 px-3 font-semibold text-slate-500 whitespace-nowrap">${dateStr}</td>
                                                <td class="py-3 px-3 min-w-[200px]">
                                                    <span class="font-bold text-slate-800 block">${escapeHTML(b.title)}</span>
                                                    <span class="text-slate-500 text-[11px] block line-clamp-1">${escapeHTML(b.body)}</span>
                                                </td>
                                                <td class="py-3 px-3 whitespace-nowrap">
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${audienceBadge}">
                                                        ${audienceLabel}
                                                    </span>
                                                </td>
                                                <td class="py-3 px-3 whitespace-nowrap">
                                                    <span class="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                                        ✅ ${b.sent_count || 0} envoyé${b.sent_count > 1 ? 's' : ''}
                                                    </span>
                                                    ${b.failure_count > 0 ? `<span class="ml-1 text-slate-400 text-[10px]">(${b.failure_count} échec${b.failure_count > 1 ? 's' : ''})</span>` : ''}
                                                </td>
                                                <td class="py-3 px-3 text-slate-600 font-mono text-[11px] max-w-[160px]">
                                                    ${(() => {
                                                        const rawUrl = String(b.url || '/').trim() || '/';
                                                        const hrefUrl = rawUrl.startsWith('#') ? `/${rawUrl}` : rawUrl;
                                                        return `
                                                            <a
                                                                href="${escapeHTML(hrefUrl)}"
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                class="inline-flex items-center gap-1 text-primary hover:underline truncate max-w-full"
                                                                title="${escapeHTML(hrefUrl)}"
                                                            >
                                                                <span class="truncate">${escapeHTML(hrefUrl)}</span>
                                                                <i class="fa-solid fa-arrow-up-right-from-square text-[9px] shrink-0"></i>
                                                            </a>
                                                        `;
                                                    })()}
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderLoginModal() {
        containerEl.innerHTML = `
            <div class="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-slate-50 relative overflow-hidden">
                <div class="absolute -top-32 -left-32 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>
                <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

                <div class="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 flex flex-col gap-6 relative z-10 view-transition-enter">
                    <div class="flex flex-col items-center text-center gap-2">
                        <img src="${logoUrl}" alt="Campus Market" class="h-14 sm:h-16 w-auto object-contain mx-auto" onerror="this.src='/assets/logo.webp'">
                        <div class="mt-1">
                            <h2 class="font-heading font-extrabold text-base sm:text-lg text-slate-900 leading-tight">Portail Administrateur</h2>
                            <p class="text-xs text-slate-500">Accès institutionnel réservé à l'UIDT</p>
                        </div>
                    </div>

                    <div id="admin-login-error" class="hidden p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-600 font-medium"></div>

                    <form id="superadmin-login-form" class="flex flex-col gap-4">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="admin-login-email">Email institutionnel SuperAdmin</label>
                            <input type="email" id="admin-login-email" required placeholder="identifiant@univ-thies.sn" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="admin-login-password">Mot de passe</label>
                            <input type="password" id="admin-login-password" required placeholder="••••••••" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all">
                        </div>

                        <div class="flex items-center gap-2.5 pt-2">
                            <button type="submit" id="btn-admin-submit" class="flex-1 py-3 bg-primary hover:bg-primary-hover active:scale-95 text-white font-heading font-bold text-xs sm:text-sm rounded-2xl shadow-md shadow-primary/25 transition-all flex items-center justify-center gap-2 min-h-[46px] cursor-pointer">
                                <i class="fa-solid fa-key text-xs"></i>
                                <span>Connexion sécurisée</span>
                            </button>
                            <button type="button" id="btn-admin-cancel" class="px-4 py-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-xs sm:text-sm rounded-2xl transition-colors min-h-[46px] cursor-pointer">
                                Retour
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const form = containerEl.querySelector('#superadmin-login-form');
        const errEl = containerEl.querySelector('#admin-login-error');
        const submitBtn = containerEl.querySelector('#btn-admin-submit');

        containerEl.querySelector('#btn-admin-cancel')?.addEventListener('click', () => {
            if (typeof onExit === 'function') onExit();
        });

        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = containerEl.querySelector('#admin-login-email').value;
            const password = containerEl.querySelector('#admin-login-password').value;

            submitBtn.disabled = true;
            submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Authentification...`;
            if (errEl) errEl.classList.add('hidden');

            try {
                const { user, profile } = await loginAdmin({ email, password });
                currentAdmin = profile;
                isAuthenticated = true;
                if (typeof onShowToast === 'function') {
                    onShowToast(`Session administrateur ouverte : ${profile.prenom}`, 'success');
                }
                await loadAdminData();
            } catch (err) {
                if (errEl) {
                    errEl.textContent = err.message || 'Identifiants administrateur incorrects.';
                    errEl.classList.remove('hidden');
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `<i class="fa-solid fa-key text-xs"></i><span>Connexion sécurisée</span>`;
            }
        });
    }

    function renderClassementTab() {
        const query = (rankingSearchQuery || '').toLowerCase().trim();
        const matchesQuery = (s) => {
            if (!query) return true;
            return (
                (s.shopName || '').toLowerCase().includes(query) ||
                (s.prenom || '').toLowerCase().includes(query) ||
                (s.nom || '').toLowerCase().includes(query) ||
                (s.pavillon || '').toLowerCase().includes(query) ||
                (s.chambre || '').toLowerCase().includes(query)
            );
        };

        const filtered = adminLeaderboardData.filter((s) => {
            if (!matchesQuery(s)) return false;
            if (rankingTierFilter === 'diamant') return s.tier?.id === 'diamant';
            if (rankingTierFilter === 'or') return s.tier?.id === 'or';
            if (rankingTierFilter === 'argent') return s.tier?.id === 'argent';
            if (rankingTierFilter === 'bronze') return s.tier?.id === 'bronze';
            return true;
        });

        const top3 = adminLeaderboardData.slice(0, 3);
        const first = top3[0] || null;
        const second = top3[1] || null;
        const third = top3[2] || null;

        const countDiamant = adminLeaderboardData.filter(s => s.tier?.id === 'diamant').length;
        const countOr = adminLeaderboardData.filter(s => s.tier?.id === 'or').length;
        const countArgent = adminLeaderboardData.filter(s => s.tier?.id === 'argent').length;
        const countBronze = adminLeaderboardData.filter(s => s.tier?.id === 'bronze').length;

        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête Classement SuperAdmin -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div class="flex items-center gap-3.5">
                        <div class="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center text-lg shrink-0 shadow-xs">
                            <i class="fa-solid fa-trophy"></i>
                        </div>
                        <div>
                            <div class="flex items-center gap-2">
                                <h1 class="font-heading font-extrabold text-lg sm:text-xl text-slate-900">Classement Officiel des Marchands</h1>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <i class="fa-solid fa-circle-check text-[9px] mr-1"></i>Autorité SuperAdmin
                                </span>
                            </div>
                            <p class="text-xs text-slate-500 mt-0.5">Barème méritocratique certifié : +10 pts / livraison, -15 pts / annulation vendeur, paliers Bronze à Diamant</p>
                        </div>
                    </div>

                    <div class="flex items-center gap-2 flex-wrap">
                        <button 
                            type="button" 
                            id="btn-refresh-admin-ranking" 
                            title="Actualiser les scores et le classement en direct"
                            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 min-h-[38px]"
                        >
                            <i class="fa-solid fa-arrows-rotate text-xs"></i>
                            <span>Actualiser</span>
                        </button>
                        <button 
                            type="button" 
                            id="btn-export-ranking-csv" 
                            title="Télécharger la liste au format CSV"
                            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 min-h-[38px]"
                        >
                            <i class="fa-solid fa-file-csv text-emerald-600 text-sm"></i>
                            <span>Exporter CSV</span>
                        </button>
                        <button 
                            type="button" 
                            id="btn-open-public-ranking" 
                            title="Voir la vitrine publique du classement"
                            class="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 min-h-[38px] shadow-xs"
                        >
                            <i class="fa-solid fa-arrow-up-right-from-square text-xs"></i>
                            <span>Vitrine publique</span>
                        </button>
                    </div>
                </div>

                <!-- Podium Top 3 Visuel -->
                ${adminLeaderboardData.length >= 1 ? `
                    <div class="bg-gradient-to-b from-amber-50/70 via-white to-white rounded-2xl border border-amber-200/70 p-5 sm:p-6 shadow-xs">
                        <div class="text-center max-w-md mx-auto mb-6">
                            <span class="text-[10px] font-extrabold uppercase tracking-widest text-amber-600 bg-amber-100/70 px-3 py-1 rounded-full">Podium d'Honneur UIDT</span>
                            <h2 class="text-base sm:text-lg font-heading font-extrabold text-slate-900 mt-1">Les 3 Meilleurs Vendeurs du Campus</h2>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-end max-w-4xl mx-auto pt-2">
                            <!-- 2ème Place (Argent) -->
                            <div class="order-2 md:order-1 flex flex-col items-center">
                                ${second ? `
                                    <div class="w-full bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-xs flex flex-col items-center gap-2 relative">
                                        <span class="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 text-slate-700 font-black text-sm flex items-center justify-center absolute -top-4 shadow-xs">🥈</span>
                                        <div class="w-14 h-14 rounded-full bg-slate-100 border-2 border-slate-300 overflow-hidden flex items-center justify-center mt-2 shrink-0">
                                            ${second.logo_url || second.avatar_url ? `
                                                <img src="${escapeHTML(second.logo_url || second.avatar_url)}" alt="${escapeHTML(second.shopName)}" class="w-full h-full object-cover">
                                            ` : `
                                                <i class="fa-solid fa-store text-xl text-slate-400"></i>
                                            `}
                                        </div>
                                        <div class="min-w-0 w-full">
                                            <span class="font-heading font-extrabold text-sm text-slate-900 block truncate">${escapeHTML(second.shopName)}</span>
                                            <span class="text-[11px] text-slate-500 block truncate">${escapeHTML(second.prenom || '')} ${escapeHTML(second.nom || '')}</span>
                                        </div>
                                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${second.tier?.badgeClass || 'bg-slate-100 text-slate-700'}">
                                            ${escapeHTML(second.tier?.name || 'Argent')}
                                        </span>
                                        <div class="w-full bg-slate-50 rounded-xl p-2 mt-1 border border-slate-100">
                                            <span class="text-base font-black text-slate-800 tabular-nums">${second.points} pts</span>
                                            <span class="text-[10px] text-slate-500 block">${second.deliveredCount} commande${second.deliveredCount > 1 ? 's' : ''} livrée${second.deliveredCount > 1 ? 's' : ''}</span>
                                        </div>
                                        <a href="#shop/${second.id}" class="text-xs font-bold text-primary hover:underline mt-1 flex items-center gap-1">
                                            <span>Boutique</span>
                                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                        </a>
                                    </div>
                                    <div class="w-full bg-slate-200/70 h-12 rounded-b-xl hidden md:flex items-center justify-center font-bold text-slate-600 text-xs">2ème</div>
                                ` : `
                                    <div class="w-full h-40 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 text-xs">Place libre</div>
                                `}
                            </div>

                            <!-- 1ère Place (Or) - Au Centre -->
                            <div class="order-1 md:order-2 flex flex-col items-center">
                                ${first ? `
                                    <div class="w-full bg-gradient-to-b from-amber-50/90 to-white rounded-2xl border-2 border-amber-300 p-5 text-center shadow-md flex flex-col items-center gap-2 relative ring-4 ring-amber-100">
                                        <span class="w-10 h-10 rounded-full bg-amber-400 text-amber-950 font-black text-lg flex items-center justify-center absolute -top-5 shadow-sm">👑</span>
                                        <div class="w-16 h-16 rounded-full bg-amber-100 border-2 border-amber-400 overflow-hidden flex items-center justify-center mt-2 shrink-0">
                                            ${first.logo_url || first.avatar_url ? `
                                                <img src="${escapeHTML(first.logo_url || first.avatar_url)}" alt="${escapeHTML(first.shopName)}" class="w-full h-full object-cover">
                                            ` : `
                                                <i class="fa-solid fa-crown text-2xl text-amber-600"></i>
                                            `}
                                        </div>
                                        <div class="min-w-0 w-full">
                                            <span class="font-heading font-black text-base text-slate-900 block truncate">${escapeHTML(first.shopName)}</span>
                                            <span class="text-xs text-slate-600 block truncate">${escapeHTML(first.prenom || '')} ${escapeHTML(first.nom || '')}</span>
                                        </div>
                                        <span class="px-3 py-1 rounded-full text-xs font-black ${first.tier?.badgeClass || 'bg-amber-100 text-amber-900 border border-amber-300'}">
                                            ${escapeHTML(first.tier?.name || 'Or')}
                                        </span>
                                        <div class="w-full bg-amber-100/60 rounded-xl p-2.5 mt-1 border border-amber-200/80">
                                            <span class="text-xl font-black text-amber-950 tabular-nums">${first.points} pts</span>
                                            <span class="text-xs text-amber-800 font-medium block">${first.deliveredCount} commande${first.deliveredCount > 1 ? 's' : ''} livrée${first.deliveredCount > 1 ? 's' : ''}</span>
                                        </div>
                                        <a href="#shop/${first.id}" class="text-xs font-bold text-amber-900 hover:underline mt-1 flex items-center gap-1">
                                            <span>Visiter la boutique championne</span>
                                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                        </a>
                                    </div>
                                    <div class="w-full bg-amber-300/80 h-16 rounded-b-xl hidden md:flex items-center justify-center font-black text-amber-950 text-sm">1er Champion</div>
                                ` : ''}
                            </div>

                            <!-- 3ème Place (Bronze) -->
                            <div class="order-3 flex flex-col items-center">
                                ${third ? `
                                    <div class="w-full bg-white rounded-2xl border border-orange-200 p-4 text-center shadow-xs flex flex-col items-center gap-2 relative">
                                        <span class="w-8 h-8 rounded-full bg-orange-100 border border-orange-300 text-orange-800 font-black text-sm flex items-center justify-center absolute -top-4 shadow-xs">🥉</span>
                                        <div class="w-14 h-14 rounded-full bg-orange-50 border-2 border-orange-300 overflow-hidden flex items-center justify-center mt-2 shrink-0">
                                            ${third.logo_url || third.avatar_url ? `
                                                <img src="${escapeHTML(third.logo_url || third.avatar_url)}" alt="${escapeHTML(third.shopName)}" class="w-full h-full object-cover">
                                            ` : `
                                                <i class="fa-solid fa-store text-xl text-orange-400"></i>
                                            `}
                                        </div>
                                        <div class="min-w-0 w-full">
                                            <span class="font-heading font-extrabold text-sm text-slate-900 block truncate">${escapeHTML(third.shopName)}</span>
                                            <span class="text-[11px] text-slate-500 block truncate">${escapeHTML(third.prenom || '')} ${escapeHTML(third.nom || '')}</span>
                                        </div>
                                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${third.tier?.badgeClass || 'bg-orange-50 text-orange-900'}">
                                            ${escapeHTML(third.tier?.name || 'Bronze')}
                                        </span>
                                        <div class="w-full bg-slate-50 rounded-xl p-2 mt-1 border border-slate-100">
                                            <span class="text-base font-black text-slate-800 tabular-nums">${third.points} pts</span>
                                            <span class="text-[10px] text-slate-500 block">${third.deliveredCount} commande${third.deliveredCount > 1 ? 's' : ''} livrée${third.deliveredCount > 1 ? 's' : ''}</span>
                                        </div>
                                        <a href="#shop/${third.id}" class="text-xs font-bold text-primary hover:underline mt-1 flex items-center gap-1">
                                            <span>Boutique</span>
                                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                        </a>
                                    </div>
                                    <div class="w-full bg-orange-200/70 h-8 rounded-b-xl hidden md:flex items-center justify-center font-bold text-orange-800 text-xs">3ème</div>
                                ` : `
                                    <div class="w-full h-40 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 text-xs">Place libre</div>
                                `}
                            </div>
                        </div>
                    </div>
                ` : ''}

                <!-- Barre d'outils et Filtres par Palier -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div class="relative flex-1 max-w-md">
                        <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                            type="text" 
                            id="admin-ranking-search" 
                            placeholder="Rechercher une boutique, un vendeur, un pavillon..." 
                            value="${escapeHTML(rankingSearchQuery)}"
                            class="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[40px]"
                        >
                        ${rankingSearchQuery ? `
                            <button id="btn-clear-ranking-search" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                <i class="fa-solid fa-circle-xmark text-xs"></i>
                            </button>
                        ` : ''}
                    </div>

                    <!-- Filtres Paliers -->
                    <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                        <button type="button" data-ranking-tier="all" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${rankingTierFilter === 'all' ? 'bg-primary text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                            Tous (${adminLeaderboardData.length})
                        </button>
                        <button type="button" data-ranking-tier="diamant" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${rankingTierFilter === 'diamant' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                            💎 Diamant (${countDiamant})
                        </button>
                        <button type="button" data-ranking-tier="or" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${rankingTierFilter === 'or' ? 'bg-amber-500 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                            🥇 Or (${countOr})
                        </button>
                        <button type="button" data-ranking-tier="argent" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${rankingTierFilter === 'argent' ? 'bg-slate-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                            🥈 Argent (${countArgent})
                        </button>
                        <button type="button" data-ranking-tier="bronze" class="px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap active:scale-95 cursor-pointer min-h-[36px] ${rankingTierFilter === 'bronze' ? 'bg-orange-700 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}">
                            🥉 Bronze (${countBronze})
                        </button>
                    </div>
                </div>

                <!-- Tableau et Liste des Marchands Classés -->
                <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 class="font-heading font-extrabold text-base text-slate-900">Tableau d'Honneur des Vendeurs</h3>
                            <p class="text-xs text-slate-500">Classés par ordre méritocratique décroissant certifié</p>
                        </div>
                        <span class="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full">${filtered.length} affiché${filtered.length > 1 ? 's' : ''}</span>
                    </div>

                    ${filtered.length === 0 ? `
                        <div class="py-12 text-center text-slate-400 text-xs">
                            <i class="fa-solid fa-user-slash text-3xl text-slate-300 mb-2 block"></i>
                            Aucun marchand ne correspond à ces critères.
                        </div>
                    ` : `
                        <div class="overflow-x-auto">
                            <table class="w-full text-left text-xs">
                                <thead>
                                    <tr class="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 text-[11px] uppercase tracking-wider">
                                        <th class="py-3.5 px-4 text-center w-16">Rang</th>
                                        <th class="py-3.5 px-4">Marchand & Boutique</th>
                                        <th class="py-3.5 px-4">Palier</th>
                                        <th class="py-3.5 px-4 text-center">Score Mérite</th>
                                        <th class="py-3.5 px-4 text-center">Livraisons</th>
                                        <th class="py-3.5 px-4 text-center">Annulations</th>
                                        <th class="py-3.5 px-4 text-center">Articles</th>
                                        <th class="py-3.5 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100">
                                    ${filtered.map((s) => {
                                        const rank = s.rank || 1;
                                        const rankDisplay = rank === 1 ? '🥇 #1' :
                                                            rank === 2 ? '🥈 #2' :
                                                            rank === 3 ? '🥉 #3' :
                                                            `#${rank}`;
                                        const rankColor = rank === 1 ? 'text-amber-700 font-black' :
                                                          rank === 2 ? 'text-slate-700 font-black' :
                                                          rank === 3 ? 'text-orange-700 font-black' :
                                                          'text-slate-500 font-bold';

                                        const isAdminSeller = s.role === 'superadmin';

                                        return `
                                            <tr class="hover:bg-slate-50/70 transition-colors">
                                                <td class="py-3 px-4 text-center">
                                                    <span class="${rankColor} text-sm">${rankDisplay}</span>
                                                </td>
                                                <td class="py-3 px-4">
                                                    <div class="flex items-center gap-3">
                                                        <div class="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                                            ${s.logo_url || s.avatar_url ? `
                                                                <img src="${escapeHTML(s.logo_url || s.avatar_url)}" alt="${escapeHTML(s.shopName)}" class="w-full h-full object-cover">
                                                            ` : `
                                                                <i class="fa-solid fa-store text-slate-400 text-xs"></i>
                                                            `}
                                                        </div>
                                                        <div class="min-w-0">
                                                            <div class="flex items-center gap-1.5 flex-wrap">
                                                                <span class="font-bold text-slate-900 block truncate">${escapeHTML(s.shopName)}</span>
                                                                ${isAdminSeller ? `
                                                                    <span class="px-1.5 py-0.2 rounded text-[9px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                        Admin Marchand ♾️
                                                                    </span>
                                                                ` : ''}
                                                            </div>
                                                            <span class="text-[11px] text-slate-500 block truncate">
                                                                ${escapeHTML(s.prenom || '')} ${escapeHTML(s.nom || '')}
                                                                ${s.pavillon ? ` • <i class="fa-solid fa-location-dot text-[9px]"></i> ${escapeHTML(s.pavillon)}` : ''}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td class="py-3 px-4">
                                                    <span class="px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${s.tier?.badgeClass || 'bg-slate-100 text-slate-700'}">
                                                        <span>${s.tier?.icon || '🥉'}</span>
                                                        <span>${escapeHTML(s.tier?.name || 'Bronze')}</span>
                                                    </span>
                                                </td>
                                                <td class="py-3 px-4 text-center">
                                                    <span class="font-heading font-black text-sm text-slate-900 tabular-nums">${s.points}</span>
                                                    <span class="text-[10px] text-slate-400 block">points</span>
                                                </td>
                                                <td class="py-3 px-4 text-center">
                                                    <span class="font-bold text-emerald-700 tabular-nums">${s.deliveredCount}</span>
                                                    <span class="text-[10px] text-slate-400 block">(+${s.deliveredCount * 10} pts)</span>
                                                </td>
                                                <td class="py-3 px-4 text-center">
                                                    <span class="font-bold text-rose-600 tabular-nums">${s.cancelledBySellerCount}</span>
                                                    ${s.cancelledBySellerCount > 0 ? `
                                                        <span class="text-[10px] text-rose-500 block">(-${s.cancelledBySellerCount * 15} pts)</span>
                                                    ` : `
                                                        <span class="text-[10px] text-slate-400 block">0 pénalité</span>
                                                    `}
                                                </td>
                                                <td class="py-3 px-4 text-center">
                                                    <span class="font-semibold text-slate-700 tabular-nums">${s.activeProducts}</span>
                                                    <span class="text-[10px] text-slate-400 block">en vente</span>
                                                </td>
                                                <td class="py-3 px-4 text-right">
                                                    <div class="flex items-center justify-end gap-1.5">
                                                        <a 
                                                            href="#shop/${s.id}" 
                                                            target="_blank" 
                                                            rel="noopener noreferrer" 
                                                            title="Visiter la boutique publique"
                                                            class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-primary hover:text-white text-slate-600 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                                                        >
                                                            <i class="fa-solid fa-store text-xs"></i>
                                                        </a>
                                                    </div>
                                                </td>
                                            </tr>
                                        `;
                                    }).join('')}
                                </tbody>
                            </table>
                        </div>
                    `}
                </div>


            </div>
        `;
    }

    function renderAnnoncesTab() {
        const filteredAds = allAdvertisements.filter((ad) => {
            if (annonceFilterTab === 'all') return true;
            if (annonceFilterTab === 'a_valider') {
                return ad.status === 'a_valider' || ad.status === 'paiement_en_attente';
            }
            if (annonceFilterTab === 'publiee') {
                return ad.status === 'publiee' || ad.status === 'validee';
            }
            if (annonceFilterTab === 'refusee') {
                return ad.status === 'refusee' || ad.status === 'rejetee';
            }
            return ad.status === annonceFilterTab;
        });

        const countAValider = allAdvertisements.filter(a => a.status === 'a_valider' || a.status === 'paiement_en_attente').length;
        const countPubliees = allAdvertisements.filter(a => a.status === 'publiee' || a.status === 'validee').length;
        const countRefusees = allAdvertisements.filter(a => a.status === 'refusee' || a.status === 'rejetee').length;
        const countExpirees = allAdvertisements.filter(a => a.status === 'expiree').length;

        return `
            <div class="flex flex-col gap-6">
                <!-- En-tête -->
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div>
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 mb-1">
                            <i class="fa-solid fa-bullhorn text-amber-600"></i>
                            <span>Modération des Annonces Étudiantes & Sponsorisées (250 FCFA)</span>
                        </div>
                        <h3 class="font-heading font-extrabold text-base sm:text-xl text-slate-900">Annonces à valider</h3>
                        <p class="text-xs text-slate-500 max-w-2xl mt-0.5">Vérifiez les détails et la réception SasPay / Wave avant d'approuver l'affiche 16:9 pour 5 jours sur le carrousel d'accueil.</p>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="px-3 py-1.5 rounded-xl font-bold text-xs ${countAValider > 0 ? 'bg-amber-100 text-amber-900 border border-amber-300 animate-pulse' : 'bg-slate-100 text-slate-700'}">
                            ${countAValider} en attente
                        </span>
                    </div>
                </div>

                <!-- Filtres -->
                <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    <button type="button" data-ad-filter="a_valider" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${annonceFilterTab === 'a_valider' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}">
                        À valider (${countAValider})
                    </button>
                    <button type="button" data-ad-filter="publiee" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${annonceFilterTab === 'publiee' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}">
                        Publiées (${countPubliees})
                    </button>
                    <button type="button" data-ad-filter="refusee" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${annonceFilterTab === 'refusee' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}">
                        Refusées (${countRefusees})
                    </button>
                    <button type="button" data-ad-filter="expiree" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${annonceFilterTab === 'expiree' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}">
                        Expirées (${countExpirees})
                    </button>
                    <button type="button" data-ad-filter="all" class="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${annonceFilterTab === 'all' ? 'bg-primary text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}">
                        Toutes (${allAdvertisements.length})
                    </button>
                </div>

                <!-- Liste des Annonces -->
                ${filteredAds.length === 0 ? `
                    <div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center justify-center gap-3">
                        <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl">
                            <i class="fa-solid fa-bullhorn"></i>
                        </div>
                        <h4 class="font-heading font-extrabold text-sm text-slate-900">Aucune annonce trouvée</h4>
                        <p class="text-xs text-slate-500">Aucune annonce ne correspond au filtre sélectionné.</p>
                    </div>
                ` : `
                    <div class="grid grid-cols-1 gap-4">
                        ${filteredAds.map((ad) => {
                            const isStudent = ad.is_student_ad || ad.student_nom;
                            const studentFullName = isStudent ? `${ad.student_prenom || ''} ${ad.student_nom || ''}`.trim() : '';
                            const sellerName = ad.seller ? `${ad.seller.prenom || ''} ${ad.seller.nom || ''}`.trim() : 'Vendeur';
                            const sellerPhone = ad.seller?.telephone || '';
                            const sellerShop = ad.seller?.shop_name || '';
                            const createdDate = ad.created_at ? new Date(ad.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
                            const isPending = ad.status === 'a_valider' || ad.status === 'paiement_en_attente';
                            const durationDays = isStudent ? 5 : (ad.duration_days || 7);

                            let statusBadge = '';
                            if (isPending) {
                                statusBadge = '<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300"><i class="fa-solid fa-clock mr-1"></i>En attente de validation</span>';
                            } else if (ad.status === 'publiee' || ad.status === 'validee') {
                                statusBadge = '<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300"><i class="fa-solid fa-circle-check mr-1"></i>Publiée</span>';
                            } else if (ad.status === 'refusee' || ad.status === 'rejetee') {
                                statusBadge = '<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 border border-rose-300"><i class="fa-solid fa-circle-xmark mr-1"></i>Refusée</span>';
                            } else if (ad.status === 'expiree') {
                                statusBadge = '<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-600 border border-slate-300">Expirée</span>';
                            } else {
                                statusBadge = `<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-600">${escapeHTML(ad.status)}</span>`;
                            }

                            return `
                                <div class="bg-white rounded-2xl border ${isPending ? 'border-amber-300/80 shadow-xs ring-1 ring-amber-100' : 'border-slate-200/80'} p-5 shadow-xs flex flex-col sm:flex-row items-start justify-between gap-4">
                                    <div class="flex flex-col sm:flex-row items-start gap-4 flex-1 min-w-0">
                                        ${ad.image_url ? `
                                            <div class="shrink-0 w-full sm:w-48">
                                                <a href="${escapeHTML(ad.image_url)}" target="_blank" rel="noopener noreferrer" class="group block relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/9] shadow-xs">
                                                    <img src="${escapeHTML(ad.image_url)}" alt="${escapeHTML(ad.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
                                                    <div class="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1">
                                                        <i class="fa-solid fa-magnifying-glass-plus"></i>
                                                        <span>Agrandir</span>
                                                    </div>
                                                    <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-bold text-white tracking-wide">
                                                        16:9
                                                    </span>
                                                </a>
                                            </div>
                                        ` : `
                                            <div class="w-full sm:w-48 aspect-[16/9] rounded-xl bg-slate-100 text-slate-400 flex flex-col items-center justify-center text-xs shrink-0 border border-slate-200">
                                                <i class="fa-solid fa-image text-lg mb-1"></i>
                                                <span class="text-[10px]">Affiche non fournie</span>
                                            </div>
                                        `}
                                        <div class="flex-1 min-w-0">
                                            <div class="flex items-center gap-2 flex-wrap mb-1.5">
                                                ${statusBadge}
                                                <span class="text-[11px] text-slate-400 font-medium">${createdDate}</span>
                                            </div>
                                            <h4 class="font-heading font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                                                ${escapeHTML(ad.title)}
                                            </h4>
                                            <p class="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line">
                                                ${escapeHTML(ad.content)}
                                            </p>
                                            ${ad.link_url ? `
                                                <a href="${escapeHTML(ad.link_url)}" target="_blank" rel="noopener noreferrer" class="text-xs text-primary font-bold hover:underline inline-flex items-center gap-1 mt-1">
                                                    <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                                                    <span>${escapeHTML(ad.link_url)}</span>
                                                </a>
                                            ` : ''}

                                            <!-- Infos Paiement & Auteur -->
                                            <div class="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                                                ${isStudent ? `
                                                    <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold text-[10px] border border-amber-200">
                                                        🎓 Annonce Étudiante (${durationDays} jours)
                                                    </span>
                                                    <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] border border-emerald-200">
                                                        <i class="fa-solid fa-check-double mr-0.5"></i> Paiement confirmé
                                                    </span>
                                                    <span><strong>Étudiant :</strong> ${escapeHTML(studentFullName || 'Étudiant UIDT')}</span>
                                                    ${ad.student_email ? `
                                                        <span><strong>Email :</strong> <a href="mailto:${escapeHTML(ad.student_email)}" class="text-primary hover:underline font-medium">${escapeHTML(ad.student_email)}</a></span>
                                                    ` : ''}
                                                    ${ad.telephone ? `
                                                        <span><strong>Tél :</strong> <a href="tel:${escapeHTML(ad.telephone)}" class="text-primary hover:underline font-medium">${escapeHTML(ad.telephone)}</a></span>
                                                    ` : ''}
                                                    <span class="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-bold">
                                                        Réf : ${escapeHTML(ad.txn_ref || 'Confirmée')} (${escapeHTML(ad.payment_operator || 'SasPay')})
                                                    </span>
                                                ` : `
                                                    <span><strong>Vendeur :</strong> ${escapeHTML(sellerName)} ${sellerShop ? `(${escapeHTML(sellerShop)})` : ''}</span>
                                                    ${sellerPhone ? `
                                                        <span><strong>Tél :</strong> <a href="tel:${escapeHTML(sellerPhone)}" class="text-primary hover:underline">${escapeHTML(sellerPhone)}</a></span>
                                                    ` : ''}
                                                    <span class="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-bold">
                                                        Réf : ${escapeHTML(ad.txn_ref || 'Non renseignée')} (${escapeHTML(ad.payment_operator || 'Wave/OM')})
                                                    </span>
                                                `}
                                                <span class="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">250 FCFA</span>
                                                <span class="text-slate-400">•</span>
                                                <span class="text-slate-500 font-medium">${durationDays} jours</span>
                                            </div>

                                            ${ad.rejection_reason ? `
                                                <div class="mt-2.5 text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                                                    <strong>Motif de refus :</strong> ${escapeHTML(ad.rejection_reason)}
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>

                                    ${isPending ? `
                                        <div class="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                                            <button 
                                                type="button" 
                                                data-ad-action="valider" 
                                                data-ad-id="${ad.id}"
                                                class="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                                            >
                                                <i class="fa-solid fa-rocket text-xs"></i>
                                                <span>Lancer dans le carrousel (${durationDays} j)</span>
                                            </button>
                                            <button 
                                                type="button" 
                                                data-ad-action="refuser" 
                                                data-ad-id="${ad.id}"
                                                class="flex-1 sm:flex-none px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-heading font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                                            >
                                                <i class="fa-solid fa-xmark text-xs"></i>
                                                <span>Refuser</span>
                                            </button>
                                        </div>
                                    ` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    }

    function bindEvents() {
        // 1. Actions SuperAdmin (Sidebar Desktop & Top Header)
        containerEl.querySelector('#hdr-btn-refresh-admin')?.addEventListener('click', loadAdminData);
        containerEl.querySelector('#top-hdr-btn-refresh-admin')?.addEventListener('click', loadAdminData);
        containerEl.querySelector('#top-hdr-btn-admin-mfa')?.addEventListener('click', () => {
            openAdminMfaModal({
                onStatusChange: (s) => {
                    mfaEnabled = Boolean(s?.hasVerifiedTotp);
                    const btn = containerEl.querySelector('#top-hdr-btn-admin-mfa');
                    if (btn) {
                        btn.className = `flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold ${mfaEnabled ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300' : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300'} active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap`;
                        btn.innerHTML = `<i class="fa-solid fa-shield-halved text-xs ${mfaEnabled ? 'text-emerald-600' : 'text-amber-600'}"></i><span>${mfaEnabled ? '2FA' : '2FA !'}</span>`;
                    }
                },
            });
        });

        // Contrôle MFA TOTP à l'ouverture de l'espace SuperAdmin (si enrôlé, exige AAL2)
        if (!mfaChecked && currentAdmin) {
            mfaChecked = true;
            getMfaStatus()
                .then((s) => {
                    mfaEnabled = Boolean(s?.hasVerifiedTotp);
                    const btn = containerEl.querySelector('#top-hdr-btn-admin-mfa');
                    if (btn) {
                        btn.className = `flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold ${mfaEnabled ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300' : 'text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300'} active:scale-95 transition-all cursor-pointer min-h-[36px] whitespace-nowrap`;
                        btn.innerHTML = `<i class="fa-solid fa-shield-halved text-xs ${mfaEnabled ? 'text-emerald-600' : 'text-amber-600'}"></i><span>${mfaEnabled ? '2FA' : '2FA !'}</span>`;
                    }
                    if (s?.needsChallenge) {
                        openAdminMfaModal({
                            requireChallenge: true,
                            onStatusChange: (next) => {
                                mfaEnabled = Boolean(next?.hasVerifiedTotp);
                            },
                        });
                    }
                })
                .catch(() => {
                    // Silencieux si hors-ligne
                });
        }
        containerEl.querySelector('#btn-refresh-admin')?.addEventListener('click', loadAdminData);

        const handleViewSite = () => {
            if (typeof onBackToCatalog === 'function') {
                onBackToCatalog();
            } else if (typeof onExit === 'function') {
                onExit();
            }
        };
        containerEl.querySelector('#hdr-btn-admin-view-site')?.addEventListener('click', handleViewSite);
        containerEl.querySelector('#top-hdr-btn-admin-view-site')?.addEventListener('click', handleViewSite);

        const exitAdminHandler = async () => {
            await supabase.auth.signOut();
            isAuthenticated = false;
            currentAdmin = null;
            if (typeof onExit === 'function') onExit();
        };
        containerEl.querySelector('#hdr-btn-exit-admin')?.addEventListener('click', exitAdminHandler);
        containerEl.querySelector('#top-hdr-btn-exit-admin')?.addEventListener('click', exitAdminHandler);
        containerEl.querySelector('#top-hdr-btn-exit-admin-mobile')?.addEventListener('click', exitAdminHandler);
        containerEl.querySelector('#btn-exit-admin')?.addEventListener('click', exitAdminHandler);

        // Tiroir mobile (Bottom Sheet)
        const drawerEl = containerEl.querySelector('#admin-mobile-drawer');
        const openDrawer = () => drawerEl?.classList.remove('hidden');
        const closeDrawer = () => drawerEl?.classList.add('hidden');

        containerEl.querySelector('#hdr-btn-admin-menu-mobile')?.addEventListener('click', openDrawer);
        containerEl.querySelector('#btn-close-admin-drawer')?.addEventListener('click', closeDrawer);
        containerEl.querySelector('#admin-drawer-backdrop')?.addEventListener('click', closeDrawer);

        containerEl.querySelector('#drawer-btn-refresh-admin')?.addEventListener('click', () => {
            closeDrawer();
            loadAdminData();
        });
        containerEl.querySelector('#drawer-btn-admin-view-site')?.addEventListener('click', () => {
            closeDrawer();
            handleViewSite();
        });
        containerEl.querySelector('#drawer-btn-exit-admin')?.addEventListener('click', () => {
            closeDrawer();
            exitAdminHandler();
        });

        // 1.b. Accès direct au Profil Vendeur de l'Admin
        const handleOpenSellerDashboard = async () => {
            if (!currentAdmin) {
                showToast('Profil administrateur non initialisé.', 'error');
                return;
            }
            try {
                const enriched = await ensureAdminSellerProfile(currentAdmin);
                currentAdmin = enriched;
                if (typeof onOpenSellerDashboard === 'function') {
                    onOpenSellerDashboard(enriched);
                } else {
                    showToast('Profil vendeur opérationnel !', 'success');
                }
            } catch (err) {
                console.error('[SuperAdmin] Erreur accès profil vendeur:', err);
                showToast('Impossible d\'ouvrir votre profil vendeur.', 'error');
            }
        };

        containerEl.querySelector('#sidebar-btn-switch-to-seller')?.addEventListener('click', handleOpenSellerDashboard);
        containerEl.querySelector('#top-hdr-btn-switch-to-seller')?.addEventListener('click', handleOpenSellerDashboard);
        containerEl.querySelector('#top-hdr-btn-switch-to-seller-mobile')?.addEventListener('click', handleOpenSellerDashboard);
        containerEl.querySelector('#drawer-btn-switch-to-seller')?.addEventListener('click', () => {
            closeDrawer();
            handleOpenSellerDashboard();
        });

        // 2. Navigation d'onglets (Sidebar desktop + Navbar mobile + Menu structuré)
        containerEl.querySelector('#admin-mobile-menu-toggle')?.addEventListener('click', () => {
            isMobileMenuOpen = !isMobileMenuOpen;
            render();
        });
        containerEl.querySelector('#admin-mobile-menu-close')?.addEventListener('click', () => {
            isMobileMenuOpen = false;
            render();
        });
        containerEl.querySelector('#admin-mobile-menu-backdrop')?.addEventListener('click', () => {
            isMobileMenuOpen = false;
            render();
        });

        containerEl.querySelectorAll('[data-tab-target]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-tab-target');
                isMobileMenuOpen = false;
                if (targetTab && activeTab !== targetTab) {
                    activeTab = targetTab;
                    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
                        window.scrollTo({ top: 0, behavior: 'auto' });
                    }
                    render();
                    if (targetTab === 'broadcast') {
                        refreshPushBroadcastsState().then(() => {
                            if (activeTab === 'broadcast') render();
                        });
                    }
                } else {
                    render();
                }
            });
        });

        const legacyTabMappings = [
            { id: '#tab-admin-sellers', tab: 'sellers' },
            { id: '#tab-admin-products', tab: 'products' },
            { id: '#tab-admin-orders', tab: 'orders' },
            { id: '#tab-admin-locations', tab: 'locations' },
        ];

        legacyTabMappings.forEach(({ id, tab }) => {
            containerEl.querySelector(id)?.addEventListener('click', () => {
                if (activeTab !== tab) {
                    activeTab = tab;
                    render();
                }
            });
        });

        // 3. Raccourcis rapides [data-jump-tab]
        containerEl.querySelectorAll('[data-jump-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetTab = btn.getAttribute('data-jump-tab');
                if (targetTab && activeTab !== targetTab) {
                    activeTab = targetTab;
                    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
                        window.scrollTo({ top: 0, behavior: 'auto' });
                    }
                    render();
                    if (targetTab === 'broadcast') {
                        refreshPushBroadcastsState().then(() => {
                            if (activeTab === 'broadcast') render();
                        });
                    }
                }
            });
        });

        // 3.b. Cartes statistiques interactives [data-stat-target]
        containerEl.querySelectorAll('[data-stat-target]').forEach((card) => {
            card.addEventListener('click', () => {
                const target = card.getAttribute('data-stat-target');
                if (target === 'sellers-active') {
                    activeTab = 'sellers';
                    sellerFilterTab = 'active';
                    sellerSearchQuery = '';
                    render();
                } else if (target === 'sellers-pending') {
                    activeTab = 'sellers';
                    sellerFilterTab = 'pending';
                    sellerSearchQuery = '';
                    render();
                } else if (target === 'ambassadors') {
                    activeTab = 'ambassadors';
                    render();
                } else if (target === 'orders-all') {
                    activeTab = 'orders';
                    orderSearchQuery = '';
                    orderPavillonFilter = 'all';
                    orderPaymentFilter = 'all';
                    orderSellerFilter = 'all';
                    orderStatusFilter = 'all';
                    render();
                } else if (target === 'orders-delivered') {
                    activeTab = 'orders';
                    orderSearchQuery = '';
                    orderPavillonFilter = 'all';
                    orderPaymentFilter = 'all';
                    orderSellerFilter = 'all';
                    orderStatusFilter = 'delivered';
                    render();
                } else if (target === 'orders-pending') {
                    activeTab = 'orders';
                    orderSearchQuery = '';
                    orderPavillonFilter = 'all';
                    orderPaymentFilter = 'all';
                    orderSellerFilter = 'all';
                    orderStatusFilter = 'undelivered';
                    render();
                } else if (target === 'orders-cancelled') {
                    activeTab = 'orders';
                    orderSearchQuery = '';
                    orderPavillonFilter = 'all';
                    orderPaymentFilter = 'all';
                    orderSellerFilter = 'all';
                    orderStatusFilter = 'cancelled';
                    render();
                }
            });
        });

        // 3.c. Filtrage par pavillon direct [data-stat-pavillon]
        containerEl.querySelectorAll('[data-stat-pavillon]').forEach((row) => {
            row.addEventListener('click', () => {
                const pavillon = row.getAttribute('data-stat-pavillon');
                if (pavillon) {
                    activeTab = 'orders';
                    orderPavillonFilter = pavillon;
                    orderSearchQuery = '';
                    render();
                }
            });
        });

        // Modale d'attribution/modification de rôle
        function openRoleModal(userId, currentRole, userName) {
            // 🔒 Règle de protection : Les comptes SuperAdmin ne peuvent pas être altérés depuis le front
            if (currentRole === 'superadmin') {
                showToast("Action interdite : Les comptes SuperAdmin sont protégés et ne peuvent être modifiés que directement dans le SQL Editor de Supabase.", "warning");
                return;
            }

            const modal = document.createElement('div');
            modal.className = 'fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in';
            modal.innerHTML = `
                <div class="bg-white rounded-3xl p-6 sm:p-7 shadow-2xl border border-slate-100 max-w-sm sm:max-w-md w-full flex flex-col gap-4">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-lg flex-shrink-0">
                            <i class="fa-solid fa-arrows-spin"></i>
                        </div>
                        <div>
                            <h3 class="font-heading font-extrabold text-slate-900 text-base leading-snug">Modifier le Rôle</h3>
                            <p class="text-xs text-slate-500">${escapeHTML(userName)}</p>
                        </div>
                    </div>
                    <div class="flex flex-col gap-2">
                        <label class="text-xs font-semibold text-slate-700">Sélectionnez le nouveau statut pour cet utilisateur :</label>
                        <select id="modal-select-role" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary font-medium">
                            <option value="acheteur" ${currentRole === 'acheteur' ? 'selected' : ''}>Acheteur (Étudiant acheteur standard)</option>
                            <option value="vendeur" ${currentRole === 'vendeur' ? 'selected' : ''}>Vendeur (Peut créer et gérer une boutique)</option>
                        </select>
                        <p class="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200 leading-snug mt-1">
                            <i class="fa-solid fa-shield-halved text-primary mr-1"></i>
                            La nomination au rôle <strong>SuperAdmin</strong> est strictement réservée au gestionnaire de la base dans le SQL Editor de Supabase.
                        </p>
                    </div>
                    <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <button type="button" id="btn-cancel-role-modal" class="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 active:scale-95 transition-all">Annuler</button>
                        <button type="button" id="btn-confirm-role-modal" class="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover active:scale-95 shadow-sm transition-all">Enregistrer</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('#btn-cancel-role-modal').addEventListener('click', () => modal.remove());
            modal.querySelector('#btn-confirm-role-modal').addEventListener('click', async () => {
                const newRole = modal.querySelector('#modal-select-role').value;
                const confirmBtn = modal.querySelector('#btn-confirm-role-modal');
                confirmBtn.disabled = true;
                confirmBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i> Enregistrement...`;
                try {
                    await updateUserRoleAdmin(userId, newRole);
                    const prof = allProfiles.find((p) => p.id === userId);
                    if (prof) prof.role = newRole;
                    showToast(`Rôle mis à jour avec succès : "${newRole}" ✔️`, 'success');
                    modal.remove();
                    render();
                } catch (err) {
                    showToast(err.message, 'error');
                    confirmBtn.disabled = false;
                    confirmBtn.innerHTML = 'Enregistrer';
                }
            });
        }

        function bindAccountsEvents() {
            // Recherche comptes
            const accountSearchInput = containerEl.querySelector('#admin-account-search');
            accountSearchInput?.addEventListener('input', (e) => {
                accountSearchQuery = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'accounts') {
                    contentEl.innerHTML = renderAccountsTab();
                    bindAccountsEvents();
                }
            });

            // Effacer la recherche comptes
            containerEl.querySelector('#btn-clear-account-search')?.addEventListener('click', () => {
                accountSearchQuery = '';
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'accounts') {
                    contentEl.innerHTML = renderAccountsTab();
                    bindAccountsEvents();
                }
            });

            // Filtres par pilule de rôle
            containerEl.querySelectorAll('button[data-account-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    accountRoleFilter = btn.getAttribute('data-account-filter') || 'all';
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'accounts') {
                        contentEl.innerHTML = renderAccountsTab();
                        bindAccountsEvents();
                    }
                });
            });

            // Créer un compte (Acheteur ou Vendeur)
            containerEl.querySelector('#btn-open-create-account-modal')?.addEventListener('click', () => {
                document.getElementById('admin-create-account-modal')?.remove();
                const modal = document.createElement('div');
                modal.id = 'admin-create-account-modal';
                modal.className = 'fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4';
                modal.innerHTML = `
                    <div class="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
                            <div>
                                <h3 class="font-heading font-extrabold text-base text-slate-900">Créer un compte étudiant</h3>
                                <p class="text-[11px] text-slate-500">Acheteur ou Vendeur (@univ-thies.sn uniquement)</p>
                            </div>
                            <button type="button" id="btn-close-create-account" class="w-9 h-9 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <form id="admin-create-account-form" class="p-5 overflow-y-auto flex flex-col gap-3.5 text-xs">
                            <div id="admin-create-account-error" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium"></div>
                            <div id="admin-create-account-success" class="hidden p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col gap-2"></div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1" for="adm-create-role">Type de compte *</label>
                                <select id="adm-create-role" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                    <option value="acheteur">Étudiant Acheteur</option>
                                    <option value="vendeur">Vendeur (Boutique active)</option>
                                </select>
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-prenom">Prénom *</label>
                                    <input type="text" id="adm-create-prenom" required placeholder="Ex: Moussa" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-nom">Nom *</label>
                                    <input type="text" id="adm-create-nom" required placeholder="Ex: Diallo" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-email">Email @univ-thies.sn *</label>
                                    <input type="email" id="adm-create-email" required placeholder="prenom.nom@univ-thies.sn" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-phone">Téléphone *</label>
                                    <input type="tel" id="adm-create-phone" required placeholder="Ex: 77 123 45 67" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                            </div>

                            <div id="adm-create-seller-fields" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-shop-name">Nom de la boutique *</label>
                                    <input type="text" id="adm-create-shop-name" placeholder="Ex: Moussa Shop" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-shop-cat">Catégorie</label>
                                    <select id="adm-create-shop-cat" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                        <option value="restauration">Restauration</option>
                                        <option value="mode">Mode & Vêtements</option>
                                        <option value="electronique">Électronique</option>
                                        <option value="services">Services</option>
                                        <option value="autres" selected>Autres</option>
                                    </select>
                                </div>
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-pavillon">Pavillon</label>
                                    <input type="text" id="adm-create-pavillon" placeholder="Ex: Pavillon A" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                                <div>
                                    <label class="block font-semibold text-slate-700 mb-1" for="adm-create-chambre">Chambre</label>
                                    <input type="text" id="adm-create-chambre" placeholder="Ex: 104" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                </div>
                            </div>

                            <div>
                                <label class="block font-semibold text-slate-700 mb-1" for="adm-create-password">Mot de passe <span class="text-slate-400 font-normal">(optionnel — généré si vide)</span></label>
                                <input type="password" id="adm-create-password" placeholder="Min. 8 car. (Maj, min, chiffre)" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                            </div>

                            <div class="flex items-center justify-end gap-2 pt-2">
                                <button type="button" id="btn-cancel-create-account" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer">Annuler</button>
                                <button type="submit" id="btn-submit-create-account" class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-dark text-white font-heading font-bold cursor-pointer">Créer le compte</button>
                            </div>
                        </form>
                    </div>
                `;
                document.body.appendChild(modal);

                const closeModal = () => modal.remove();
                modal.querySelector('#btn-close-create-account')?.addEventListener('click', closeModal);
                modal.querySelector('#btn-cancel-create-account')?.addEventListener('click', closeModal);
                modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

                const roleSelect = modal.querySelector('#adm-create-role');
                const sellerFields = modal.querySelector('#adm-create-seller-fields');
                const shopNameInput = modal.querySelector('#adm-create-shop-name');
                roleSelect?.addEventListener('change', () => {
                    const isSellerRole = roleSelect.value === 'vendeur';
                    sellerFields?.classList.toggle('hidden', !isSellerRole);
                    if (shopNameInput) shopNameInput.required = isSellerRole;
                });

                modal.querySelector('#admin-create-account-form')?.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const errEl = modal.querySelector('#admin-create-account-error');
                    const okEl = modal.querySelector('#admin-create-account-success');
                    const submitBtn = modal.querySelector('#btn-submit-create-account');
                    errEl?.classList.add('hidden');
                    okEl?.classList.add('hidden');

                    const payload = {
                        role: roleSelect?.value || 'acheteur',
                        prenom: modal.querySelector('#adm-create-prenom')?.value?.trim() || '',
                        nom: modal.querySelector('#adm-create-nom')?.value?.trim() || '',
                        email: modal.querySelector('#adm-create-email')?.value?.trim() || '',
                        telephone: modal.querySelector('#adm-create-phone')?.value?.trim() || '',
                        pavillon: modal.querySelector('#adm-create-pavillon')?.value?.trim() || '',
                        chambre: modal.querySelector('#adm-create-chambre')?.value?.trim() || '',
                        shopName: shopNameInput?.value?.trim() || '',
                        shopCategory: modal.querySelector('#adm-create-shop-cat')?.value || 'autres',
                        password: modal.querySelector('#adm-create-password')?.value || '',
                    };

                    const origHtml = submitBtn.innerHTML;
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1"></i>Création...';

                    try {
                        const res = await adminCreateAccount(payload);
                        if (res?.profile) {
                            allProfiles.unshift(res.profile);
                            if (res.profile.role === 'vendeur') {
                                activeSellers.unshift(res.profile);
                            }
                        }
                        showToast('Compte créé avec succès !', 'success');

                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'accounts') {
                            contentEl.innerHTML = renderAccountsTab();
                            bindAccountsEvents();
                        }

                        if (res?.temporaryPassword && okEl) {
                            okEl.innerHTML = `
                                <p class="font-bold">Compte créé ! Mot de passe temporaire :</p>
                                <div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-emerald-200">
                                    <code class="font-mono font-bold text-slate-900 select-all">${escapeHTML(res.temporaryPassword)}</code>
                                    <button type="button" id="btn-copy-temp-pwd" class="px-2.5 py-1 bg-emerald-600 text-white rounded-md font-bold text-[11px] cursor-pointer">Copier</button>
                                </div>
                            `;
                            okEl.classList.remove('hidden');
                            okEl.querySelector('#btn-copy-temp-pwd')?.addEventListener('click', async () => {
                                try {
                                    await navigator.clipboard.writeText(res.temporaryPassword);
                                    showToast('Mot de passe copié !', 'success');
                                } catch {}
                            });
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = origHtml;
                        } else {
                            closeModal();
                        }
                    } catch (err) {
                        if (errEl) {
                            errEl.textContent = err.message || 'Erreur lors de la création.';
                            errEl.classList.remove('hidden');
                        }
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = origHtml;
                    }
                });
            });

            // Nommer directement un utilisateur ambassadeur
            containerEl.querySelectorAll('button[data-action="make-ambassador"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'cet utilisateur';
                    if (!id) return;

                    const confirmed = await showConfirm({
                        title: 'Nommer ambassadeur',
                        message: `Nommer ${name} ambassadeur directement et générer son code unique ?`,
                        confirmText: 'Nommer ambassadeur',
                        cancelText: 'Annuler',
                        icon: 'fa-medal',
                    });
                    if (!confirmed) return;

                    btn.disabled = true;
                    try {
                        const res = await adminReviewAmbassador(id, 'approved');
                        const prof = allProfiles.find((p) => p.id === id);
                        if (prof) {
                            prof.ambassador_status = 'approved';
                            prof.ambassador_code = res?.ambassador_code || prof.ambassador_code;
                        }
                        ambassadorReport = await adminGetAmbassadorsReport(ambassadorPeriodMonth).catch(() => ambassadorReport);
                        showToast(`${name} est maintenant ambassadeur (${res?.ambassador_code || ''}) !`, 'success');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'accounts') {
                            contentEl.innerHTML = renderAccountsTab();
                            bindAccountsEvents();
                        }
                    } catch (err) {
                        showToast(err.message || 'Erreur lors de la nomination.', 'error');
                        btn.disabled = false;
                    }
                });
            });

            // Export CSV des comptes utilisateurs
            containerEl.querySelector('#btn-export-accounts-csv')?.addEventListener('click', () => {
                exportAccountsToCSV(allProfiles);
                showToast('Export CSV des comptes utilisateurs généré avec succès !', 'success');
            });

            // Suspendre / Réactiver un compte
            containerEl.querySelectorAll('button[data-action="toggle-account-suspend"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const isSuspended = btn.getAttribute('data-suspended') === 'true';

                    const confirmed = await showConfirm({
                        title: !isSuspended ? 'Suspendre le compte' : 'Réactiver le compte',
                        message: !isSuspended
                            ? 'Voulez-vous vraiment suspendre ce compte utilisateur ? Ses accès seront restreints sur la plateforme.'
                            : 'Voulez-vous réactiver ce compte utilisateur ?',
                        confirmText: !isSuspended ? 'Suspendre' : 'Réactiver',
                        cancelText: 'Annuler',
                        isDestructive: !isSuspended,
                        icon: !isSuspended ? 'fa-ban' : 'fa-circle-check',
                    });

                    if (!confirmed) return;

                    btn.disabled = true;
                    try {
                        const updatedProf = await suspendSeller(id, !isSuspended);

                        const prof = allProfiles.find((p) => p.id === id);
                        if (prof) {
                            prof.is_suspended = updatedProf?.is_suspended ?? !isSuspended;
                            prof.role = updatedProf?.role || (!isSuspended
                                ? (prof.shop_name ? 'vendeur_desactive' : 'suspendu')
                                : (prof.shop_name ? 'vendeur' : 'acheteur'));
                        }
                        const activeSel = activeSellers.find((s) => s.id === id);
                        if (activeSel) {
                            activeSel.is_suspended = !isSuspended;
                            activeSel.role = !isSuspended ? 'vendeur_desactive' : 'vendeur';
                        }

                        showToast(!isSuspended ? 'Compte suspendu. 🛑' : 'Compte réactivé. 🟢', 'info');

                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'accounts') {
                            contentEl.innerHTML = renderAccountsTab();
                            bindAccountsEvents();
                        }
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                });
            });

            // Modifier rôle
            containerEl.querySelectorAll('button[data-action="change-account-role"]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-id');
                    const currentRole = btn.getAttribute('data-current-role');
                    const name = btn.getAttribute('data-name');
                    openRoleModal(id, currentRole, name);
                });
            });

            // Supprimer définitivement un compte
            containerEl.querySelectorAll('button[data-action="delete-account"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'cet utilisateur';
                    const confirmed = await showConfirm({
                        title: 'Supprimer définitivement le compte',
                        message: `ATTENTION : Voulez-vous supprimer définitivement le compte de "${name}" ? Cette action est irréversible.`,
                        confirmText: 'Supprimer',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-trash-can',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteSellerAccount(id);
                            allProfiles = allProfiles.filter((p) => p.id !== id);
                            activeSellers = activeSellers.filter((s) => s.id !== id);
                            pendingSellers = pendingSellers.filter((s) => s.id !== id);
                            showToast(`Compte de "${name}" supprimé.`, 'info');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindProductsEvents() {
            // Recherche produits
            const prodSearchInput = containerEl.querySelector('#admin-product-search');
            prodSearchInput?.addEventListener('input', (e) => {
                productSearchQuery = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'products') {
                    contentEl.innerHTML = renderProductsTab();
                    bindProductsEvents();
                }
            });

            // Modération / Suppression produit
            containerEl.querySelectorAll('button[data-action="delete-product"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const confirmed = await showConfirm({
                        title: 'Modération - Supprimer le produit',
                        message: 'Voulez-vous vraiment supprimer définitivement ce produit du catalogue ?',
                        confirmText: 'Supprimer du catalogue',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-trash-can',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteProductAdmin(id);
                            allProducts = allProducts.filter((p) => p.id !== id);
                            showToast('Article modéré et supprimé du catalogue.', 'info');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function openOrderDetailsModal(ord) {
            if (!ord) return;

            const ref = ord.reference || ('#CMD-' + (ord.id ? ord.id.slice(0, 6).toUpperCase() : ''));
            const createdAtStr = ord.created_at
                ? new Date(ord.created_at).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                  })
                : 'Date inconnue';

            const formatPhoneForWa = (raw) => {
                if (!raw) return null;
                let digits = String(raw).replace(/\D/g, '');
                if (!digits) return null;
                if (digits.startsWith('00221')) digits = digits.slice(2);
                if (!digits.startsWith('221') && digits.length === 9) digits = `221${digits}`;
                return digits;
            };

            const cleanPhone = (raw) => (raw ? String(raw).replace(/[^\d+]/g, '') : '');

            const cleanBuyerPhone = cleanPhone(ord.buyer_phone);
            const buyerWaPhone = formatPhoneForWa(ord.buyer_phone);
            const buyerWaMsg = `Bonjour ${ord.buyer_name || ''} ! Je suis l'administrateur de Campus Market au sujet de votre commande ${ref}.`;
            const buyerWaUrl = buyerWaPhone ? `https://wa.me/${buyerWaPhone}?text=${encodeURIComponent(buyerWaMsg)}` : null;

            const sellerName = (ord.seller?.prenom ? `${ord.seller.prenom} ${ord.seller.nom || ''}` : ord.seller_name) || 'Vendeur';
            const sellerShop = ord.seller?.shop_name || 'Boutique Étudiante';
            const rawSellerPhone = ord.seller?.telephone || ord.seller_phone || '';
            const cleanSellerPhone = cleanPhone(rawSellerPhone);
            const sellerWaPhone = formatPhoneForWa(rawSellerPhone);
            const sellerWaMsg = `Bonjour ${sellerName} ! Je suis l'administrateur de Campus Market au sujet de la commande ${ref}.`;
            const sellerWaUrl = sellerWaPhone ? `https://wa.me/${sellerWaPhone}?text=${encodeURIComponent(sellerWaMsg)}` : null;

            const quantity = ord.quantity || 1;
            const totalPrice = Number(ord.price) || 0;
            const deliveryFee = Number(ord.delivery_fee) || 0;
            const unitPrice = ord.product?.price ? Number(ord.product.price) : Math.max(0, Math.round((totalPrice - deliveryFee) / quantity));
            const subtotal = unitPrice * quantity;
            const productTitle = ord.product?.title || 'Article commandé';
            const productImage = ord.product?.image_url;
            const productCategory = ord.product?.category;

            const modal = document.createElement('div');
            modal.className = 'fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in overflow-y-auto';
            modal.innerHTML = `
                <div class="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-2xl w-full my-auto flex flex-col max-h-[92vh] overflow-hidden">
                    <!-- Entête Modale -->
                    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 sticky top-0 z-10">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-lg shrink-0">
                                <i class="fa-solid fa-receipt"></i>
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-2 flex-wrap">
                                    <h3 class="font-heading font-extrabold text-slate-900 text-base sm:text-lg leading-tight truncate">
                                        Commande <span class="text-primary font-mono">${escapeHTML(ref)}</span>
                                    </h3>
                                    ${renderOrderStatusBadge(ord.status)}
                                </div>
                                <p class="text-xs text-slate-400 mt-0.5">
                                    <i class="fa-regular fa-clock mr-1"></i>${createdAtStr}
                                </p>
                            </div>
                        </div>
                        <button 
                            type="button" 
                            id="btn-close-order-modal" 
                            class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all shrink-0 cursor-pointer min-h-[36px] min-w-[36px]"
                            aria-label="Fermer"
                        >
                            <i class="fa-solid fa-xmark text-sm"></i>
                        </button>
                    </div>

                    <!-- Corps de la modale scrollable -->
                    <div class="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
                        
                        <!-- 1. Acheteur / Client -->
                        <div class="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-200/60">
                                <span class="font-heading font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <i class="fa-solid fa-user text-primary"></i> Client / Destinataire
                                </span>
                                <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Acheteur</span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Nom complet</span>
                                    <span class="font-bold text-slate-900 block text-sm">${escapeHTML(ord.buyer_name || 'Étudiant (Invité)')}</span>
                                </div>
                                <div>
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Numéro de téléphone</span>
                                    <span class="font-semibold text-slate-800 block">${escapeHTML(ord.buyer_phone || 'Non renseigné')}</span>
                                </div>
                                <div class="sm:col-span-2">
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Lieu de livraison & Pavillon</span>
                                    <div class="flex items-start gap-2 text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200/70">
                                        <i class="fa-solid fa-location-dot text-rose-500 mt-0.5 shrink-0"></i>
                                        <span class="font-medium">${escapeHTML(formatCleanAddress(ord.delivery_address))}</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Actions directes Client -->
                            <div class="mt-3 pt-3 border-t border-slate-200/60 flex items-center gap-2 flex-wrap">
                                ${buyerWaUrl ? `
                                    <a 
                                        href="${buyerWaUrl}" 
                                        target="_blank" 
                                        rel="noopener" 
                                        class="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs"
                                    >
                                        <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp Client
                                    </a>
                                ` : ''}
                                ${cleanBuyerPhone ? `
                                    <a 
                                        href="tel:${cleanBuyerPhone}" 
                                        class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                                    >
                                        <i class="fa-solid fa-phone text-xs"></i> Appeler Client
                                    </a>
                                ` : ''}
                            </div>
                        </div>

                        <!-- 2. Vendeur / Boutique -->
                        <div class="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-200/60">
                                <span class="font-heading font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <i class="fa-solid fa-store text-emerald-600"></i> Boutique / Vendeur
                                </span>
                                <span class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Fournisseur</span>
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Boutique</span>
                                    <span class="font-bold text-slate-900 block text-sm">${escapeHTML(sellerShop)}</span>
                                </div>
                                <div>
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Gestionnaire</span>
                                    <span class="font-semibold text-slate-800 block">${escapeHTML(sellerName)}</span>
                                </div>
                                <div class="sm:col-span-2">
                                    <span class="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Téléphone vendeur</span>
                                    <span class="font-medium text-slate-700">${escapeHTML(rawSellerPhone || 'Non renseigné')}</span>
                                </div>
                            </div>

                            <!-- Actions directes Vendeur -->
                            <div class="mt-3 pt-3 border-t border-slate-200/60 flex items-center gap-2 flex-wrap">
                                ${sellerWaUrl ? `
                                    <a 
                                        href="${sellerWaUrl}" 
                                        target="_blank" 
                                        rel="noopener" 
                                        class="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs"
                                    >
                                        <i class="fa-brands fa-whatsapp text-sm"></i> WhatsApp Vendeur
                                    </a>
                                ` : ''}
                                ${cleanSellerPhone ? `
                                    <a 
                                        href="tel:${cleanSellerPhone}" 
                                        class="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                                    >
                                        <i class="fa-solid fa-phone text-xs"></i> Appeler Vendeur
                                    </a>
                                ` : ''}
                            </div>
                        </div>

                        <!-- 3. Article commandé et détail des montants -->
                        <div class="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-slate-200/60">
                                <span class="font-heading font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <i class="fa-solid fa-box text-amber-500"></i> Produit & Tarification
                                </span>
                                <div class="flex items-center gap-1.5">
                                    ${renderPaymentBadge(ord.payment_method)}
                                    ${renderPaymentStatusBadge(ord.payment_status)}
                                </div>
                            </div>

                            <div class="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200/70 mb-3">
                                <div class="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                                    ${productImage ? `
                                        <img src="${escapeHTML(productImage)}" alt="${escapeHTML(productTitle)}" class="w-full h-full object-cover">
                                    ` : `
                                        <i class="fa-solid fa-box text-slate-400 text-xl"></i>
                                    `}
                                </div>
                                <div class="min-w-0 flex-1">
                                    <span class="font-bold text-slate-900 text-sm block truncate">${escapeHTML(productTitle)}</span>
                                    <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                                        ${productCategory ? `<span class="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-medium text-slate-600">${escapeHTML(productCategory)}</span>` : ''}
                                        <span>Quantité : <strong class="text-slate-800">x${quantity}</strong></span>
                                    </div>
                                </div>
                            </div>

                            <!-- Récapitulatif chiffré -->
                            <div class="space-y-1.5 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/70">
                                <div class="flex justify-between items-center">
                                    <span>Prix unitaire</span>
                                    <span class="font-medium text-slate-900 tabular-nums">${Number(unitPrice).toLocaleString('fr-FR')} FCFA</span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span>Sous-total articles (x${quantity})</span>
                                    <span class="font-medium text-slate-900 tabular-nums">${Number(subtotal).toLocaleString('fr-FR')} FCFA</span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span>Frais de livraison pavillon</span>
                                    <span class="font-medium text-slate-900 tabular-nums">${deliveryFee > 0 ? `${Number(deliveryFee).toLocaleString('fr-FR')} FCFA` : 'Gratuit'}</span>
                                </div>
                                <div class="pt-2 border-t border-slate-100 flex justify-between items-center text-sm font-heading font-extrabold text-slate-900">
                                    <span>Total de la commande</span>
                                    <span class="text-primary text-base tabular-nums">${Number(totalPrice).toLocaleString('fr-FR')} FCFA</span>
                                </div>
                            </div>
                        </div>

                        <!-- 4. Arbitrage & Changement de statut par le SuperAdmin -->
                        <div class="bg-primary/5 border border-primary/20 rounded-2xl p-4">
                            <div class="flex items-center justify-between mb-2">
                                <label for="modal-select-order-status" class="font-heading font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-2">
                                    <i class="fa-solid fa-scale-balanced text-primary"></i>
                                    Arbitrage SuperAdmin & Statut
                                </label>
                                <span class="text-[10px] text-primary font-bold">Mise à jour directe</span>
                            </div>
                            <div class="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                                <select 
                                    id="modal-select-order-status" 
                                    class="flex-1 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary min-h-[42px] cursor-pointer"
                                >
                                    <option value="pending" ${ord.status === 'pending' ? 'selected' : ''}>⏳ En attente</option>
                                    <option value="confirmed" ${ord.status === 'confirmed' ? 'selected' : ''}>✔️ Confirmée</option>
                                    <option value="shipped" ${ord.status === 'shipped' ? 'selected' : ''}>🚚 En cours d'acheminement / Expédiée</option>
                                    <option value="delivered" ${ord.status === 'delivered' ? 'selected' : ''}>📦 Livrée avec succès</option>
                                    <option value="cancelled" ${ord.status === 'cancelled' ? 'selected' : ''}>❌ Annulée / Litige résolu</option>
                                </select>
                                <button 
                                    type="button" 
                                    id="modal-btn-apply-order-status"
                                    class="px-4 py-2.5 bg-primary hover:bg-primary-hover active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 min-h-[42px] cursor-pointer shrink-0"
                                >
                                    <i class="fa-solid fa-check"></i>
                                    <span>Appliquer</span>
                                </button>
                            </div>
                        </div>

                    </div>

                    <!-- Pied de page Modale -->
                    <div class="p-4 sm:p-5 border-t border-slate-100 flex items-center justify-between bg-slate-50/80 sticky bottom-0 z-10">
                        <span class="text-[11px] text-slate-400 font-mono">ID: ${escapeHTML(ord.id || 'N/A')}</span>
                        <button 
                            type="button" 
                            id="modal-btn-close-bottom" 
                            class="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 active:scale-95 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[40px]"
                        >
                            Fermer
                        </button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const onKeyDown = (e) => {
                if (e.key === 'Escape') closeModal();
            };
            window.addEventListener('keydown', onKeyDown);

            const closeModal = () => {
                window.removeEventListener('keydown', onKeyDown);
                modal.remove();
            };

            modal.querySelector('#btn-close-order-modal')?.addEventListener('click', closeModal);
            modal.querySelector('#modal-btn-close-bottom')?.addEventListener('click', closeModal);
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeModal();
            });

            const applyBtn = modal.querySelector('#modal-btn-apply-order-status');
            const selectStatus = modal.querySelector('#modal-select-order-status');
            applyBtn?.addEventListener('click', async () => {
                const newStatus = selectStatus.value;
                if (newStatus === ord.status) {
                    showToast('Le statut est déjà ' + newStatus, 'info');
                    return;
                }

                applyBtn.disabled = true;
                applyBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Mise à jour...`;

                try {
                    await updateOrderStatusAdmin(ord.id, newStatus);
                    ord.status = newStatus;
                    const liveOrd = allOrders.find((o) => o.id === ord.id);
                    if (liveOrd) liveOrd.status = newStatus;
                    showToast(`Statut de la commande mis à jour : ${newStatus} ✔️`, 'success');
                    closeModal();
                    render();
                } catch (err) {
                    showToast(err.message || 'Erreur lors de la mise à jour', 'error');
                    applyBtn.disabled = false;
                    applyBtn.innerHTML = `<i class="fa-solid fa-check"></i> <span>Appliquer</span>`;
                }
            });
        }

        function bindOrdersEvents() {
            // Consultation détaillée d'une commande
            containerEl.querySelectorAll('button[data-action="view-order-details"]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const orderId = btn.getAttribute('data-id');
                    const ord = allOrders.find((o) => o.id === orderId);
                    if (ord) {
                        openOrderDetailsModal(ord);
                    } else {
                        showToast('Détails de la commande introuvables', 'error');
                    }
                });
            });

            // Recherche commande
            const searchInput = containerEl.querySelector('#admin-order-search');
            searchInput?.addEventListener('input', (e) => {
                orderSearchQuery = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Effacer la recherche commande
            containerEl.querySelector('#btn-clear-order-search')?.addEventListener('click', () => {
                orderSearchQuery = '';
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Filtre Pavillon
            const pavillonSelect = containerEl.querySelector('#admin-order-pavillon-filter');
            pavillonSelect?.addEventListener('change', (e) => {
                orderPavillonFilter = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Filtre Paiement
            const paymentSelect = containerEl.querySelector('#admin-order-payment-filter');
            paymentSelect?.addEventListener('change', (e) => {
                orderPaymentFilter = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Filtre Vendeur
            const sellerSelect = containerEl.querySelector('#admin-order-seller-filter');
            sellerSelect?.addEventListener('change', (e) => {
                orderSellerFilter = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Bouton effacer filtre vendeur
            containerEl.querySelector('#btn-clear-seller-filter')?.addEventListener('click', () => {
                orderSellerFilter = 'all';
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Onglets rapides de statut (Toutes, Livrées, En attente, Annulées)
            containerEl.querySelectorAll('button[data-order-status-tab]').forEach((tabBtn) => {
                tabBtn.addEventListener('click', () => {
                    orderStatusFilter = tabBtn.getAttribute('data-order-status-tab') || 'all';
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'orders') {
                        contentEl.innerHTML = renderOrdersTab();
                        bindOrdersEvents();
                    }
                });
            });

            // Filtre Statut (V2 select)
            const statusSelect = containerEl.querySelector('#admin-order-status-filter');
            statusSelect?.addEventListener('change', (e) => {
                orderStatusFilter = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'orders') {
                    contentEl.innerHTML = renderOrdersTab();
                    bindOrdersEvents();
                }
            });

            // Export CSV commandes
            containerEl.querySelector('#btn-export-orders-csv')?.addEventListener('click', () => {
                exportOrdersToCSV(allOrders);
                showToast('Export CSV des commandes généré avec succès !', 'success');
            });

            // Modification du statut de commande par le SuperAdmin
            containerEl.querySelectorAll('select[data-action="change-order-status"]').forEach((sel) => {
                sel.addEventListener('change', async (e) => {
                    const orderId = sel.getAttribute('data-id');
                    const newStatus = e.target.value;
                    if (!newStatus) return;

                    const confirmed = await showConfirm({
                        title: 'Modifier le statut de commande',
                        message: `Confirmez-vous le passage de cette commande au statut "${newStatus}" ?`,
                        confirmText: 'Modifier le statut',
                        cancelText: 'Annuler',
                        isDestructive: false,
                        icon: 'fa-truck-fast',
                    });

                    if (confirmed) {
                        sel.disabled = true;
                        try {
                            await updateOrderStatusAdmin(orderId, newStatus);
                            const ord = allOrders.find((o) => o.id === orderId);
                            if (ord) ord.status = newStatus;
                            showToast(`Statut de commande mis à jour : ${newStatus} ✔️`, 'success');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            sel.disabled = false;
                        }
                    } else {
                        sel.value = '';
                    }
                });
            });
        }

        function bindLocationsEvents() {
            // Formulaire d'ajout de lieu
            const formAddLoc = containerEl.querySelector('#form-add-location');
            formAddLoc?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const nameInput = formAddLoc.querySelector('#new-location-name');
                const submitBtn = formAddLoc.querySelector('#btn-submit-location');
                const name = nameInput?.value?.trim();
                if (!name) return;

                submitBtn.disabled = true;
                submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Ajout...`;
                try {
                    const newLoc = await addDeliveryLocation({ name });
                    deliveryLocations.push(newLoc);
                    showToast(`Lieu "${name}" ajouté aux zones de livraison ! 📍`, 'success');
                    render();
                } catch (err) {
                    showToast(err.message, 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> Ajouter ce lieu`;
                }
            });

            // Toggle activation d'un lieu
            containerEl.querySelectorAll('button[data-action="toggle-location"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const isCurrentlyActive = btn.getAttribute('data-active') === 'true';
                    btn.disabled = true;
                    try {
                        await toggleDeliveryLocation(id, !isCurrentlyActive);
                        const target = deliveryLocations.find((l) => l.id === id);
                        if (target) target.is_active = !isCurrentlyActive;
                        showToast(`Statut du lieu mis à jour : ${!isCurrentlyActive ? 'Actif' : 'Désactivé'}`, 'info');
                        render();
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                });
            });

            // Suppression d'un lieu
            containerEl.querySelectorAll('button[data-action="delete-location"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'ce lieu';
                    const confirmed = await showConfirm({
                        title: 'Supprimer le lieu de livraison',
                        message: `Voulez-vous vraiment supprimer "${name}" des zones de livraison ?`,
                        confirmText: 'Supprimer',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-location-dot',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteDeliveryLocation(id);
                            deliveryLocations = deliveryLocations.filter((l) => l.id !== id);
                            showToast(`Lieu "${name}" supprimé.`, 'info');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindCarouselsEvents() {
            const formAddSlide = containerEl.querySelector('#form-add-carousel-slide');
            formAddSlide?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = formAddSlide.querySelector('#btn-submit-carousel-slide');
                const type = formAddSlide.querySelector('#slide-type-select')?.value || 'annonce';
                const title = formAddSlide.querySelector('#slide-title-input')?.value?.trim();
                const displayOrder = parseInt(formAddSlide.querySelector('#slide-order-input')?.value, 10) || 0;
                const fileInput = formAddSlide.querySelector('#slide-image-file');
                const urlInput = formAddSlide.querySelector('#slide-image-url');

                if (!title) {
                    showToast("Le nom de référence de l'affiche est obligatoire.", 'error');
                    return;
                }

                const hasFile = Boolean(fileInput?.files?.[0]);
                const hasUrl = Boolean(urlInput?.value?.trim());

                if (!hasFile && !hasUrl) {
                    showToast("Veuillez fournir une affiche 16:9 (téléversement de fichier ou URL directe).", 'error');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Traitement...`;

                try {
                    let imageUrl = urlInput?.value?.trim() || '';
                    if (hasFile) {
                        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Compression & upload...`;
                        imageUrl = await uploadAdminMedia(fileInput.files[0], 'carousel');
                    }

                    const newSlide = await addCarouselSlide({
                        title,
                        subtitle: '',
                        slide_type: type,
                        badge: '',
                        image_url: imageUrl,
                        link_url: '',
                        link_text: '',
                        display_order: displayOrder,
                        is_active: true,
                    });

                    carouselSlides.push(newSlide);
                    showToast(`Affiche 16:9 publiée avec succès ! 🚀`, 'success');
                    render();
                } catch (err) {
                    showToast(err.message, 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> Publier cette affiche 16:9`;
                }
            });

            // Toggle activation slide
            containerEl.querySelectorAll('button[data-action="toggle-slide"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const isCurrentlyActive = btn.getAttribute('data-active') === 'true';
                    btn.disabled = true;
                    try {
                        await toggleCarouselSlide(id, !isCurrentlyActive);
                        const target = carouselSlides.find((s) => s.id === id);
                        if (target) target.is_active = !isCurrentlyActive;
                        showToast(`Statut affiche : ${!isCurrentlyActive ? 'En ligne' : 'En pause'}`, 'info');
                        render();
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                });
            });

            // Suppression slide
            containerEl.querySelectorAll('button[data-action="delete-slide"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const title = btn.getAttribute('data-title') || 'cette affiche';
                    const confirmed = await showConfirm({
                        title: 'Supprimer l\'affiche',
                        message: `Voulez-vous vraiment supprimer "${title}" du carrousel d'accueil ?`,
                        confirmText: 'Supprimer',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-sliders',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteCarouselSlide(id);
                            carouselSlides = carouselSlides.filter((s) => s.id !== id);
                            showToast(`Affiche supprimée du carrousel.`, 'info');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindPartnersEvents() {
            const formAddPartner = containerEl.querySelector('#form-add-partner');
            formAddPartner?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = formAddPartner.querySelector('#btn-submit-partner');
                const name = formAddPartner.querySelector('#partner-name-input')?.value?.trim();
                const category = formAddPartner.querySelector('#partner-category-select')?.value || 'autre';
                const badge = formAddPartner.querySelector('#partner-badge-input')?.value?.trim();
                const perk = formAddPartner.querySelector('#partner-perk-input')?.value?.trim();
                const description = formAddPartner.querySelector('#partner-desc-input')?.value?.trim();
                const whatsappPhone = formAddPartner.querySelector('#partner-whatsapp-phone-input')?.value?.trim();
                const websiteUrl = formAddPartner.querySelector('#partner-link-url-input')?.value?.trim();
                const displayOrder = parseInt(formAddPartner.querySelector('#partner-order-input')?.value, 10) || 0;
                const fileInput = formAddPartner.querySelector('#partner-logo-file');
                const urlInput = formAddPartner.querySelector('#partner-logo-url');

                if (!name) {
                    showToast('Le nom du partenaire est requis.', 'error');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Traitement...`;

                try {
                    let logoUrl = urlInput?.value?.trim() || '';
                    if (fileInput?.files?.[0]) {
                        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Compression & upload...`;
                        logoUrl = await uploadAdminMedia(fileInput.files[0], 'partners');
                    }

                    const newPartner = await addPartner({
                        name,
                        category,
                        badge,
                        perk,
                        description,
                        logo_url: logoUrl,
                        website_url: websiteUrl,
                        whatsapp_phone: whatsappPhone,
                        display_order: displayOrder,
                        is_active: true,
                    });

                    partners.push(newPartner);
                    showToast(`Partenaire "${name}" ajouté avec succès ! 🤝`, 'success');
                    render();
                } catch (err) {
                    showToast(err.message, 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-plus"></i> Ajouter ce partenaire officiel`;
                }
            });

            // Toggle activation partner
            containerEl.querySelectorAll('button[data-action="toggle-partner"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const isCurrentlyActive = btn.getAttribute('data-active') === 'true';
                    btn.disabled = true;
                    try {
                        await togglePartner(id, !isCurrentlyActive);
                        const target = partners.find((p) => p.id === id);
                        if (target) target.is_active = !isCurrentlyActive;
                        showToast(`Statut partenaire : ${!isCurrentlyActive ? 'Actif' : 'En pause'}`, 'info');
                        render();
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                });
            });

            // Suppression partner
            containerEl.querySelectorAll('button[data-action="delete-partner"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'ce partenaire';
                    const confirmed = await showConfirm({
                        title: 'Supprimer le partenaire',
                        message: `Voulez-vous vraiment supprimer "${name}" des partenaires officiels ?`,
                        confirmText: 'Supprimer',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-handshake',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deletePartner(id);
                            partners = partners.filter((p) => p.id !== id);
                            showToast(`Partenaire supprimé.`, 'info');
                            render();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindBroadcastEvents() {
            const titleInput = containerEl.querySelector('#broadcast-title-input');
            const bodyInput = containerEl.querySelector('#broadcast-body-input');
            const urlInput = containerEl.querySelector('#broadcast-url-input');
            const titleCharCount = containerEl.querySelector('#title-char-count');
            const bodyCharCount = containerEl.querySelector('#body-char-count');
            const mockupTitle = containerEl.querySelector('#mockup-notification-title');
            const mockupBody = containerEl.querySelector('#mockup-notification-body');
            const form = containerEl.querySelector('#form-broadcast-push');
            const submitBtn = containerEl.querySelector('#btn-submit-broadcast');

            // Mise à jour temps réel du mockup smartphone
            if (titleInput && mockupTitle) {
                titleInput.addEventListener('input', () => {
                    const val = titleInput.value.trim();
                    mockupTitle.textContent = val || '🔥 Flash Info : Bons plans du jour !';
                    if (titleCharCount) titleCharCount.textContent = `${titleInput.value.length} / 60`;
                });
            }

            if (bodyInput && mockupBody) {
                bodyInput.addEventListener('input', () => {
                    const val = bodyInput.value.trim();
                    mockupBody.textContent = val || 'Les restaurants et boutiques du campus viennent de publier de nouveaux articles...';
                    if (bodyCharCount) bodyCharCount.textContent = `${bodyInput.value.length} / 210`;
                });
            }

            const targetSelect = containerEl.querySelector('#broadcast-url-target-select');
            const testUrlBtn = containerEl.querySelector('#btn-test-broadcast-url');
            const presetButtons = Array.from(containerEl.querySelectorAll('.btn-url-preset'));

            const syncUrlPresetHighlight = () => {
                const current = (urlInput?.value || '/').trim();
                const normalized = current.startsWith('#') ? `/${current}` : current;
                presetButtons.forEach((btn) => {
                    const isActive = (btn.getAttribute('data-url') || '') === normalized;
                    btn.classList.toggle('bg-primary', isActive);
                    btn.classList.toggle('text-white', isActive);
                    btn.classList.toggle('bg-slate-100', !isActive);
                    btn.classList.toggle('text-slate-600', !isActive);
                });
            };

            syncUrlPresetHighlight();

            if (urlInput) {
                urlInput.addEventListener('input', syncUrlPresetHighlight);
            }

            // Raccourcis de liens de redirection rapides
            presetButtons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (urlInput) {
                        urlInput.value = btn.getAttribute('data-url') || '/';
                        if (targetSelect) targetSelect.value = '';
                        syncUrlPresetHighlight();
                    }
                });
            });

            if (targetSelect) {
                targetSelect.addEventListener('change', () => {
                    if (targetSelect.value && urlInput) {
                        urlInput.value = targetSelect.value;
                        syncUrlPresetHighlight();
                    }
                });
            }

            if (testUrlBtn) {
                testUrlBtn.addEventListener('click', () => {
                    let target = (urlInput?.value || '/').trim() || '/';
                    if (target.startsWith('#')) target = `/${target}`;
                    window.open(target, '_blank', 'noopener,noreferrer');
                });
            }

            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const title = (titleInput?.value || '').trim();
                    const body = (bodyInput?.value || '').trim();
                    const url = (urlInput?.value || '/').trim();
                    const audienceRadio = form.querySelector('input[name="broadcast-audience"]:checked');
                    const targetAudience = audienceRadio?.value || 'all';

                    if (!title || !body) {
                        showToast('Veuillez renseigner le titre et le message de l\'alerte.', 'warning');
                        return;
                    }

                    const audienceLabel = targetAudience === 'sellers' ? 'Marchands uniquement' : (targetAudience === 'buyers' ? 'Étudiants uniquement' : 'Tous les abonnés');

                    const confirmed = await showConfirm({
                        title: 'Confirmer la diffusion push',
                        message: `Voulez-vous vraiment diffuser cette notification push à "${audienceLabel}" ? Tous les appareils réceptifs recevront l'alerte instantanément.`,
                        confirmText: 'Diffuser maintenant 📢',
                        cancelText: 'Annuler',
                        isDestructive: false,
                        icon: 'fa-paper-plane',
                    });

                    if (!confirmed) return;

                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i><span>Diffusion en cours...</span>';
                    }

                    try {
                        const res = await broadcastPushNotification({
                            title,
                            body,
                            url,
                            targetAudience,
                        });

                        if (res.sentCount > 0) {
                            showToast(`🎉 Alerte diffusée avec succès ! ${res.sentCount} appareil(s) notifié(s).`, 'success');
                        } else {
                            showToast(res.message || 'ℹ️ Aucun appareil enregistré en veille pour cette audience pour le moment.', 'info');
                        }

                        if (res.broadcast) {
                            pushBroadcasts = mergeBroadcastRecord(pushBroadcasts, res.broadcast);
                            pushHistoryError = null;
                        } else {
                            const warnMsg = res.historyError
                                ? `Notification envoyée, mais non enregistrée dans push_broadcasts : ${res.historyError}`
                                : 'Notification envoyée, mais non enregistrée dans l\'historique push_broadcasts.';
                            showToast(warnMsg, 'warning');
                        }

                        if (titleInput) titleInput.value = '';
                        if (bodyInput) bodyInput.value = '';
                        if (urlInput) urlInput.value = '/';

                        await refreshPushBroadcastsState();
                        if (res.broadcast) {
                            pushBroadcasts = mergeBroadcastRecord(pushBroadcasts, res.broadcast);
                        }
                        render();
                    } catch (err) {
                        console.error('[SuperAdmin] Erreur diffusion push:', err);
                        showToast(err.message || 'Échec de la diffusion push.', 'error');
                    } finally {
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane mr-2"></i><span>Diffuser la notification push maintenant 📢</span>';
                        }
                    }
                });
            }

            // Bouton de rafraîchissement manuel de l'historique push
            const refreshHistoryBtn = containerEl.querySelector('#btn-refresh-push-history');
            if (refreshHistoryBtn) {
                refreshHistoryBtn.addEventListener('click', async () => {
                    const icon = refreshHistoryBtn.querySelector('i');
                    if (icon) icon.classList.add('fa-spin');
                    refreshHistoryBtn.disabled = true;
                    try {
                        const synced = await refreshPushBroadcastsState();
                        render();
                        if (synced) {
                            showToast('Historique des notifications push synchronisé avec succès.', 'success');
                        } else {
                            showToast(pushHistoryError || 'Erreur lors de la synchronisation de l\'historique.', 'warning');
                        }
                    } catch (err) {
                        showToast('Erreur lors de la synchronisation de l\'historique.', 'error');
                    } finally {
                        if (icon) icon.classList.remove('fa-spin');
                        if (refreshHistoryBtn) refreshHistoryBtn.disabled = false;
                    }
                });
            }
        }

        function bindSellersEvents() {
            // Recherche vendeurs
            const sellerSearchInput = containerEl.querySelector('#admin-seller-search');
            sellerSearchInput?.addEventListener('input', (e) => {
                sellerSearchQuery = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'sellers') {
                    contentEl.innerHTML = renderSellersTab();
                    bindSellersEvents();
                }
            });

            // Effacer la recherche
            containerEl.querySelector('#btn-clear-seller-search')?.addEventListener('click', () => {
                sellerSearchQuery = '';
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'sellers') {
                    contentEl.innerHTML = renderSellersTab();
                    bindSellersEvents();
                }
            });

            // Sélecteur de tri des vendeurs (Top CA, Ventes, Nom, Date)
            const sellerSortSelect = containerEl.querySelector('#admin-seller-sort');
            sellerSortSelect?.addEventListener('change', (e) => {
                sellerSortBy = e.target.value;
                const contentEl = containerEl.querySelector('#admin-tab-content');
                if (contentEl && activeTab === 'sellers') {
                    contentEl.innerHTML = renderSellersTab();
                    bindSellersEvents();
                }
            });

            // Afficher directement les commandes d'un vendeur donné
            containerEl.querySelectorAll('button[data-action="view-seller-orders"]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const sellerId = btn.getAttribute('data-seller-id');
                    if (sellerId) {
                        orderSellerFilter = sellerId;
                        orderStatusFilter = 'all';
                        orderSearchQuery = '';
                        activeTab = 'orders';
                        render();
                    }
                });
            });

            // Filtres par pilule
            containerEl.querySelectorAll('button[data-seller-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    sellerFilterTab = btn.getAttribute('data-seller-filter') || 'all';
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'sellers') {
                        contentEl.innerHTML = renderSellersTab();
                        bindSellersEvents();
                    }
                });
            });

            // Export CSV des marchands
            containerEl.querySelector('#btn-export-sellers-csv')?.addEventListener('click', () => {
                exportSellersToCSV([...pendingSellers, ...activeSellers]);
                showToast('Export CSV des marchands généré avec succès !', 'success');
            });

            // Valider une preuve de paiement d'abonnement (SasPay / Mobile Money)
            containerEl.querySelectorAll('button[data-action="approve-sub-payment"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const paymentId = btn.getAttribute('data-id');
                    const sellerId = btn.getAttribute('data-seller-id');
                    const shop = btn.getAttribute('data-shop') || 'ce marchand';
                    const confirmed = await showConfirm({
                        title: "Valider le paiement de l'abonnement",
                        message: `Confirmez-vous la réception du paiement pour la boutique "${shop}" ?\n\nCette action activera l'abonnement pour 30 jours à compter d'aujourd'hui.`,
                        confirmText: 'Valider (30 jours)',
                        cancelText: 'Annuler',
                        isDestructive: false,
                        icon: 'fa-circle-check',
                    });

                    if (!confirmed) return;

                    btn.disabled = true;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i>`;
                    try {
                        await approveSubscriptionPayment(paymentId);
                        pendingSubscriptionPayments = pendingSubscriptionPayments.filter((p) => p.id !== paymentId);

                        // Si le marchand était un nouveau candidat (vendeur_pending), le promouvoir dans activeSellers
                        const pendingIdx = pendingSellers.findIndex((s) => s.id === sellerId);
                        if (pendingIdx >= 0) {
                            const promoted = pendingSellers.splice(pendingIdx, 1)[0];
                            promoted.role = 'vendeur';
                            promoted.subscription_status = 'active';
                            const now = new Date();
                            now.setDate(now.getDate() + 30);
                            promoted.subscription_expires_at = now.toISOString();
                            promoted.is_open = true;
                            if (!activeSellers.some((s) => s.id === sellerId)) {
                                activeSellers.unshift(promoted);
                            }
                        }

                        const targetSeller = activeSellers.find((s) => s.id === sellerId);
                        if (targetSeller) {
                            targetSeller.subscription_status = 'active';
                            const now = new Date();
                            now.setDate(now.getDate() + 30);
                            targetSeller.subscription_expires_at = now.toISOString();
                            targetSeller.is_open = true;
                        }

                        // Rafraîchir les métriques globales en mémoire
                        try {
                            metrics = await fetchGlobalMetrics();
                        } catch {}

                        showToast(`Paiement validé ! Abonnement activé 30 jours pour "${shop}". 💳`, 'success');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'sellers') {
                            contentEl.innerHTML = renderSellersTab();
                            bindSellersEvents();
                        }
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                        btn.innerHTML = `<i class="fa-solid fa-check text-xs"></i> <span>Valider (30j)</span>`;
                    }
                });
            });

            // Rejeter une preuve de paiement
            containerEl.querySelectorAll('button[data-action="reject-sub-payment"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const paymentId = btn.getAttribute('data-id');
                    const shop = btn.getAttribute('data-shop') || 'ce marchand';
                    const confirmed = await showConfirm({
                        title: 'Rejeter le paiement',
                        message: `Voulez-vous rejeter ce paiement pour "${shop}" ?\n\nLe vendeur devra réitérer son paiement ou soumettre une preuve valide.`,
                        confirmText: 'Rejeter le paiement',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-circle-xmark',
                    });

                    if (!confirmed) return;

                    btn.disabled = true;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i>`;
                    try {
                        await rejectSubscriptionPayment(paymentId);
                        pendingSubscriptionPayments = pendingSubscriptionPayments.filter((p) => p.id !== paymentId);
                        showToast(`Paiement rejeté pour "${shop}".`, 'info');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'sellers') {
                            contentEl.innerHTML = renderSellersTab();
                            bindSellersEvents();
                        }
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                        btn.innerHTML = `Rejeter`;
                    }
                });
            });

            // Approuver un vendeur
            containerEl.querySelectorAll('button[data-action="approve"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    btn.disabled = true;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i>`;
                    try {
                        await approveSeller(id);
                        const target = pendingSellers.find((s) => s.id === id);
                        if (target) {
                            pendingSellers = pendingSellers.filter((s) => s.id !== id);
                            target.role = 'vendeur';
                            target.is_open = true;
                            target.is_suspended = false;
                            activeSellers.unshift(target);
                        }
                        showToast('Vendeur approuvé avec succès ! 🟢', 'success');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'sellers') {
                            contentEl.innerHTML = renderSellersTab();
                            bindSellersEvents();
                        }
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                        btn.innerHTML = `<i class="fa-solid fa-check text-xs"></i> <span>Approuver</span>`;
                    }
                });
            });

            // Rejeter un vendeur
            containerEl.querySelectorAll('button[data-action="reject"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const confirmed = await showConfirm({
                        title: 'Rejeter la candidature',
                        message: 'Voulez-vous vraiment rejeter la demande d\'adhésion de ce vendeur ?',
                        confirmText: 'Rejeter la demande',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-user-xmark',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await rejectSeller(id);
                            pendingSellers = pendingSellers.filter((s) => s.id !== id);
                            showToast('Candidature rejetée.', 'info');
                            const contentEl = containerEl.querySelector('#admin-tab-content');
                            if (contentEl && activeTab === 'sellers') {
                                contentEl.innerHTML = renderSellersTab();
                                bindSellersEvents();
                            }
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });

            // Activer manuellement Pack Pro (1 000 FCFA) ou Pack Business (2 000 FCFA) pour 30 jours
            containerEl.querySelectorAll('button[data-action="activate-plan"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const plan = btn.getAttribute('data-plan') || 'starter';
                    const shop = btn.getAttribute('data-shop') || 'ce marchand';
                    const isBusiness = plan === 'pro' || plan === 'business';
                    const planName = isBusiness ? 'Pack Business (2 000 FCFA)' : 'Pack Pro (1 000 FCFA)';
                    const planDetails = isBusiness
                        ? "10 articles actifs, ventes illimitées, 1 promotion de produit par semaine (reset chaque lundi), et visibilité Top Vendeurs"
                        : "5 articles actifs, ventes illimitées, et 1 promotion de produit par mois (reset le 1er du mois)";

                    const confirmed = await showConfirm({
                        title: `Activer le ${planName}`,
                        message: `Confirmez-vous l'activation du ${planName} pour 30 jours pour la boutique "${shop}" ?\n\nAvantages inclus :\n• ${planDetails}.`,
                        confirmText: `Activer (${isBusiness ? '2 000 F' : '1 000 F'})`,
                        cancelText: 'Annuler',
                        isDestructive: false,
                        icon: isBusiness ? 'fa-gem' : 'fa-crown',
                    });

                    if (!confirmed) return;

                    btn.disabled = true;
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i>`;
                    try {
                        const updated = await manuallyActivateSubscription(id, plan, 30);
                        const target = activeSellers.find((s) => s.id === id);
                        if (target) {
                            target.subscription_status = 'active';
                            target.subscription_plan = updated.subscription_plan;
                            target.max_products = updated.max_products;
                            target.subscription_expires_at = updated.subscription_expires_at;
                            target.is_open = true;
                        }
                        showToast(`${planName} activé pour 30 jours pour "${shop}" ! ${isBusiness ? '💎' : '👑'}`, 'success');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'sellers') {
                            contentEl.innerHTML = renderSellersTab();
                            bindSellersEvents();
                        }
                    } catch (err) {
                        showToast(err.message || "Erreur lors de l'activation", 'error');
                        btn.disabled = false;
                        btn.innerHTML = originalHTML;
                    }
                });
            });

            // Suspendre ou Réactiver un vendeur
            containerEl.querySelectorAll('button[data-action="toggle-suspend"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const isSuspended = btn.getAttribute('data-suspended') === 'true';

                    const confirmed = await showConfirm({
                        title: !isSuspended ? 'Suspendre la boutique' : 'Réactiver la boutique',
                        message: !isSuspended
                            ? 'Voulez-vous vraiment suspendre la boutique de ce vendeur ? Ses produits ne seront plus proposés aux acheteurs sur le campus.'
                            : 'Voulez-vous réactiver la boutique de ce marchand ? Ses produits redeviendront visibles et commandables dans le catalogue.',
                        confirmText: !isSuspended ? 'Suspendre le vendeur' : 'Réactiver la boutique',
                        cancelText: 'Annuler',
                        isDestructive: !isSuspended,
                        icon: !isSuspended ? 'fa-ban' : 'fa-circle-check',
                    });

                    if (!confirmed) return;

                    btn.disabled = true;
                    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i> <span>Traitement...</span>`;

                    try {
                        await suspendSeller(id, !isSuspended);

                        // Mise à jour immédiate en mémoire
                        const target = activeSellers.find((s) => s.id === id);
                        if (target) {
                            target.is_suspended = !isSuspended;
                            target.role = !isSuspended ? 'vendeur_desactive' : 'vendeur';
                            target.is_open = isSuspended;
                        }

                        showToast(!isSuspended ? 'Boutique suspendue avec succès. 🛑' : 'Boutique réactivée avec succès. 🟢', 'info');

                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'sellers') {
                            contentEl.innerHTML = renderSellersTab();
                            bindSellersEvents();
                        }
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                        btn.innerHTML = `<i class="fa-solid ${isSuspended ? 'fa-rotate-left' : 'fa-ban'} text-[11px]"></i> <span>${isSuspended ? 'Réactiver' : 'Suspendre'}</span>`;
                    }
                });
            });

            // Réinitialiser le mot de passe marchand avec un secret temporaire unique généré côté serveur
            containerEl.querySelectorAll('button[data-action="reset-password"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'ce marchand';

                    const confirmed = await showConfirm({
                        title: 'Réinitialiser le mot de passe',
                        message: `Voulez-vous réinitialiser le mot de passe de "${name}" ?\n\nUn mot de passe temporaire unique aléatoire sera généré côté serveur. Le vendeur sera contraint de le modifier dès sa prochaine connexion.`,
                        confirmText: 'Générer un mot de passe temporaire',
                        cancelText: 'Annuler',
                        isDestructive: false,
                        icon: 'fa-key',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i> <span>Reset...</span>`;
                        try {
                            const resetRes = await adminResetSellerPassword(id);
                            const target = activeSellers.find((s) => s.id === id);
                            if (target) {
                                target.must_change_password = true;
                            }
                            showToast(`Mot de passe temporaire unique généré pour "${name}" 🔑`, 'success');

                            // Affichage unique et copiable du secret temporaire généré
                            const pwdModal = document.createElement('div');
                            pwdModal.className = 'fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4';
                            pwdModal.innerHTML = `
                                <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-4">
                                    <div class="flex items-center gap-3">
                                        <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center"><i class="fa-solid fa-key"></i></div>
                                        <div>
                                            <h3 class="font-heading font-extrabold text-sm text-slate-900">Mot de passe temporaire unique</h3>
                                            <p class="text-xs text-slate-500">À transmettre en privé à ${escapeHTML(name)}</p>
                                        </div>
                                    </div>
                                    <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                                        <code id="temp-pwd-value" class="font-mono text-sm font-bold text-slate-900 select-all">${escapeHTML(resetRes.temporaryPassword)}</code>
                                        <button type="button" id="btn-copy-temp-pwd" class="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold cursor-pointer">Copier</button>
                                    </div>
                                    <p class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">Ce mot de passe ne sera plus affiché après fermeture et devra être changé par le vendeur à la première connexion.</p>
                                    <button type="button" id="btn-close-temp-pwd" class="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">J'ai copié le mot de passe</button>
                                </div>
                            `;
                            document.body.appendChild(pwdModal);
                            pwdModal.querySelector('#btn-copy-temp-pwd')?.addEventListener('click', async () => {
                                try {
                                    await navigator.clipboard.writeText(resetRes.temporaryPassword);
                                    showToast('Mot de passe temporaire copié dans le presse-papiers.', 'success');
                                } catch {}
                            });
                            pwdModal.querySelector('#btn-close-temp-pwd')?.addEventListener('click', () => pwdModal.remove());

                            const contentEl = containerEl.querySelector('#admin-tab-content');
                            if (contentEl && activeTab === 'sellers') {
                                contentEl.innerHTML = renderSellersTab();
                                bindSellersEvents();
                            }
                        } catch (err) {
                            showToast(err.message || 'Erreur lors de la réinitialisation.', 'error');
                            btn.disabled = false;
                            btn.innerHTML = `<i class="fa-solid fa-key text-[10px]"></i> <span>Reset MDP</span>`;
                        }
                    }
                });
            });

            // Rétrograder en simple acheteur
            containerEl.querySelectorAll('button[data-action="revoke-seller"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'ce marchand';

                    const confirmed = await showConfirm({
                        title: 'Rétrograder en simple acheteur',
                        message: `Voulez-vous vraiment révoquer les droits marchand de "${name}" ? Son rôle deviendra simple acheteur et ses articles ne seront plus vendus.`,
                        confirmText: 'Rétrograder en acheteur',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-user-minus',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await revokeSeller(id);
                            activeSellers = activeSellers.filter((s) => s.id !== id);
                            showToast(`Marchand "${name}" rétrogradé en acheteur.`, 'info');
                            const contentEl = containerEl.querySelector('#admin-tab-content');
                            if (contentEl && activeTab === 'sellers') {
                                contentEl.innerHTML = renderSellersTab();
                                bindSellersEvents();
                            }
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });

            // Supprimer le compte marchand
            containerEl.querySelectorAll('button[data-action="delete-seller"]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const id = btn.getAttribute('data-id');
                    const name = btn.getAttribute('data-name') || 'ce marchand';

                    const confirmed = await showConfirm({
                        title: 'Supprimer définitivement le compte',
                        message: `ATTENTION : Êtes-vous sûr de vouloir supprimer définitivement le compte de "${name}" ? Cette action est irréversible.`,
                        confirmText: 'Supprimer définitivement',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-trash-can',
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteSellerAccount(id);
                            activeSellers = activeSellers.filter((s) => s.id !== id);
                            pendingSellers = pendingSellers.filter((s) => s.id !== id);
                            showToast(`Compte de "${name}" définitivement supprimé.`, 'info');
                            const contentEl = containerEl.querySelector('#admin-tab-content');
                            if (contentEl && activeTab === 'sellers') {
                                contentEl.innerHTML = renderSellersTab();
                                bindSellersEvents();
                            }
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindAnnoncesEvents() {
            containerEl.querySelectorAll('[data-ad-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    annonceFilterTab = btn.getAttribute('data-ad-filter');
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'annonces') {
                        contentEl.innerHTML = renderAnnoncesTab();
                        bindAnnoncesEvents();
                    }
                });
            });

            containerEl.querySelectorAll('[data-ad-action]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const action = btn.getAttribute('data-ad-action');
                    const adId = btn.getAttribute('data-ad-id');
                    if (!adId) return;

                    const ad = allAdvertisements.find(a => String(a.id) === String(adId));
                    const isStudent = ad?.is_student_ad || ad?.student_nom;
                    const durationDays = isStudent ? 5 : (ad?.duration_days || 7);

                    if (action === 'valider') {
                        const confirmed = await showConfirm({
                            title: 'Valider l\'annonce',
                            message: `Avez-vous bien vérifié la réception des 250 FCFA sur votre compte SasPay / Wave ? L'annonce sera publiée pendant ${durationDays} jours sur le carrousel 16:9 d'accueil.`,
                            confirmText: 'Oui, valider et publier',
                            cancelText: 'Annuler',
                            icon: 'fa-check'
                        });
                        if (!confirmed) return;

                        btn.disabled = true;
                        try {
                            const nowIso = new Date().toISOString();
                            const expiresAtIso = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

                            // 1. Essai d'appel RPC avec p_action / p_decision
                            let rpcSuccess = false;
                            try {
                                const { error: rpcErr } = await supabase.rpc('admin_moderate_advertisement', {
                                    p_ad_id: adId,
                                    p_action: 'valider'
                                });
                                if (!rpcErr) rpcSuccess = true;
                            } catch (_) {}

                            // 2. Mise à jour directe robuste (statut 'validee' conforme au CHECK de student_announcements)
                            if (isStudent) {
                                try {
                                    await supabase
                                        .from('student_announcements')
                                        .update({
                                            status: 'validee',
                                            validated_at: nowIso,
                                            expires_at: expiresAtIso,
                                            updated_at: nowIso
                                        })
                                        .eq('id', adId);
                                } catch (_) {}
                            }

                            try {
                                await supabase
                                    .from('advertisements')
                                    .update({
                                        status: 'publiee',
                                        validated_at: nowIso,
                                        expires_at: expiresAtIso,
                                        rejection_reason: null,
                                        updated_at: nowIso
                                    })
                                    .eq('id', adId);
                            } catch (_) {}

                            // 3. Diffusion immédiate sur le carrousel d'accueil 16:9
                            if (ad?.image_url) {
                                try {
                                    const studentName = ((ad.student_prenom || '') + ' ' + (ad.student_nom || '')).trim() || 'Étudiant';
                                    const { data: slideRow } = await supabase
                                        .from('carousel_slides')
                                        .insert([{
                                            title: ad.title || 'Annonce Étudiante Campus Market',
                                            subtitle: ad.content || `Diffusée par ${studentName}`,
                                            slide_type: 'annonce',
                                            badge: '📢 Annonce Étudiante',
                                            image_url: ad.image_url,
                                            link_url: ad.link_url || '#catalog',
                                            link_text: 'En savoir plus',
                                            display_order: 1,
                                            is_active: true
                                        }])
                                        .select('id')
                                        .maybeSingle();

                                    if (isStudent && slideRow?.id) {
                                        await supabase
                                            .from('student_announcements')
                                            .update({ carousel_slide_id: slideRow.id })
                                            .eq('id', adId);
                                    }
                                } catch (slideErr) {
                                    console.warn('[SuperAdmin] Insertion carousel_slides optionnelle:', slideErr);
                                }
                            }

                            showToast(`🚀 Annonce lancée dans le carrousel pour ${durationDays} jours !`, 'success');
                            await loadAdminData();
                        } catch (err) {
                            showToast(`Erreur validation : ${err.message}`, 'error');
                            btn.disabled = false;
                        }
                    } else if (action === 'refuser') {
                        const reason = window.prompt("Motif du refus de l'annonce (visible par le demandeur) :");
                        if (!reason || !reason.trim()) {
                            showToast('Le motif de refus est obligatoire.', 'warning');
                            return;
                        }

                        btn.disabled = true;
                        try {
                            const nowIso = new Date().toISOString();
                            const cleanReason = reason.trim();

                            // 1. Essai RPC
                            try {
                                await supabase.rpc('admin_moderate_advertisement', {
                                    p_ad_id: adId,
                                    p_action: 'refuser',
                                    p_reason: cleanReason
                                });
                            } catch (_) {}

                            // 2. Mise à jour directe robuste
                            if (isStudent) {
                                try {
                                    await supabase
                                        .from('student_announcements')
                                        .update({
                                            status: 'refusee',
                                            rejection_reason: cleanReason,
                                            updated_at: nowIso
                                        })
                                        .eq('id', adId);
                                } catch (_) {}
                            }

                            try {
                                await supabase
                                    .from('advertisements')
                                    .update({
                                        status: 'refusee',
                                        rejection_reason: cleanReason,
                                        updated_at: nowIso
                                    })
                                    .eq('id', adId);
                            } catch (_) {}

                            showToast('Annonce refusée.', 'info');
                            await loadAdminData();
                        } catch (err) {
                            showToast(`Erreur refus : ${err.message}`, 'error');
                            btn.disabled = false;
                        }
                    }
                });
            });
        }

        function bindClassementEvents() {
            // Recherche en direct
            const searchInput = containerEl.querySelector('#admin-ranking-search');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    rankingSearchQuery = e.target.value;
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'classement') {
                        contentEl.innerHTML = renderClassementTab();
                        bindClassementEvents();
                        const newSearch = containerEl.querySelector('#admin-ranking-search');
                        if (newSearch) {
                            newSearch.focus();
                            newSearch.setSelectionRange(rankingSearchQuery.length, rankingSearchQuery.length);
                        }
                    }
                });
            }

            // Bouton clear recherche
            const clearSearchBtn = containerEl.querySelector('#btn-clear-ranking-search');
            if (clearSearchBtn) {
                clearSearchBtn.addEventListener('click', () => {
                    rankingSearchQuery = '';
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'classement') {
                        contentEl.innerHTML = renderClassementTab();
                        bindClassementEvents();
                    }
                });
            }

            // Filtres par Palier
            containerEl.querySelectorAll('[data-ranking-tier]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    rankingTierFilter = btn.getAttribute('data-ranking-tier');
                    const contentEl = containerEl.querySelector('#admin-tab-content');
                    if (contentEl && activeTab === 'classement') {
                        contentEl.innerHTML = renderClassementTab();
                        bindClassementEvents();
                    }
                });
            });

            // Bouton Actualiser le classement
            const refreshBtn = containerEl.querySelector('#btn-refresh-admin-ranking');
            if (refreshBtn) {
                refreshBtn.addEventListener('click', async () => {
                    refreshBtn.disabled = true;
                    refreshBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i><span>Actualisation...</span>`;
                    try {
                        adminLeaderboardData = await fetchSuperAdminLeaderboard().catch(() => []);
                        showToast('Classement officiel actualisé avec succès ! 🏆', 'success');
                        const contentEl = containerEl.querySelector('#admin-tab-content');
                        if (contentEl && activeTab === 'classement') {
                            contentEl.innerHTML = renderClassementTab();
                            bindClassementEvents();
                        }
                    } catch (err) {
                        showToast(`Erreur d'actualisation : ${err.message}`, 'error');
                    } finally {
                        refreshBtn.disabled = false;
                        refreshBtn.innerHTML = `<i class="fa-solid fa-arrows-rotate text-xs"></i><span>Actualiser</span>`;
                    }
                });
            }

            // Bouton Export CSV
            const exportBtn = containerEl.querySelector('#btn-export-ranking-csv');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => {
                    try {
                        exportLeaderboardToCSV(adminLeaderboardData);
                        showToast('Export du classement téléchargé avec succès !', 'success');
                    } catch (err) {
                        showToast(`Erreur export CSV : ${err.message}`, 'error');
                    }
                });
            }

            // Bouton Ouvrir la vitrine publique
            const publicBtn = containerEl.querySelector('#btn-open-public-ranking');
            if (publicBtn) {
                publicBtn.addEventListener('click', () => {
                    window.location.hash = '#ranking';
                });
            }
        }

        // Lier les événements de l'onglet actif
        if (activeTab === 'campus') {
            bindCampusLifeEvents(containerEl, {
                onReload: async () => {
                    const [h, ev, accs] = await Promise.all([
                        fetchAllHousingsAdmin(),
                        fetchAllEventsAdmin(),
                        fetchAmicaleAccountsAdmin(),
                    ]);
                    campusHousings = h;
                    campusEvents = ev;
                    amicaleAccounts = accs;
                    render();
                },
                onShowToast,
            });
        }
        if (activeTab === 'classement') bindClassementEvents();
        function bindAmbassadorsEvents() {
            const monthInput = containerEl.querySelector('#ambassador-month-filter');
            monthInput?.addEventListener('change', async (e) => {
                const nextMonth = e.target.value || getCurrentPeriodMonth();
                ambassadorPeriodMonth = nextMonth;
                isLoadingAmbassadors = true;
                render();
                try {
                    ambassadorReport = await adminGetAmbassadorsReport(nextMonth);
                } catch (err) {
                    showToast(err.message || 'Erreur chargement du mois.', 'error');
                } finally {
                    isLoadingAmbassadors = false;
                    render();
                }
            });

            containerEl.querySelectorAll('[data-amb-review]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const userId = btn.getAttribute('data-amb-review');
                    const decision = btn.getAttribute('data-amb-decision');
                    if (!userId || !decision) return;
                    btn.disabled = true;
                    try {
                        const res = await adminReviewAmbassador(userId, decision);
                        showToast(
                            decision === 'approved'
                                ? `Ambassadeur validé (${res?.ambassador_code || ''}) !`
                                : decision === 'none'
                                ? 'Utilisateur ré-autorisé à postuler.'
                                : 'Demande refusée.',
                            decision === 'approved' ? 'success' : 'info'
                        );
                        ambassadorReport = await adminGetAmbassadorsReport(ambassadorPeriodMonth);
                        render();
                    } catch (err) {
                        showToast(err.message || 'Erreur lors du traitement.', 'error');
                        btn.disabled = false;
                    }
                });
            });

            containerEl.querySelectorAll('.ambassador-payout-checkbox').forEach((checkbox) => {
                checkbox.addEventListener('change', async (e) => {
                    const ambId = checkbox.getAttribute('data-amb-id');
                    const isPaid = Boolean(e.target.checked);
                    if (!ambId) return;
                    checkbox.disabled = true;
                    try {
                        await adminToggleAmbassadorPayout(ambId, ambassadorPeriodMonth, isPaid);
                        const item = ambassadorReport.ambassadors?.find((a) => a.id === ambId);
                        if (item) item.is_paid = isPaid;
                        showToast(isPaid ? 'Versement marqué comme effectué.' : 'Versement décoché.', 'success');
                    } catch (err) {
                        checkbox.checked = !isPaid;
                        showToast(err.message || 'Erreur mise à jour versement.', 'error');
                    } finally {
                        checkbox.disabled = false;
                    }
                });
            });

            containerEl.querySelectorAll('[data-amb-remove]').forEach((btn) => {
                btn.addEventListener('click', async () => {
                    const userId = btn.getAttribute('data-amb-remove');
                    const name = btn.getAttribute('data-amb-name') || 'cet ambassadeur';
                    if (!userId) return;

                    const confirmed = await showConfirm({
                        title: 'Supprimer cet ambassadeur',
                        message: `Retirer le statut et le code ambassadeur de ${name} ? Son compte étudiant/vendeur sera conservé, mais son code ne sera plus valide.`,
                        confirmText: 'Supprimer',
                        cancelText: 'Annuler',
                        isDestructive: true,
                        icon: 'fa-trash-can',
                    });
                    if (!confirmed) return;

                    btn.disabled = true;
                    try {
                        await adminRemoveAmbassador(userId);
                        const prof = allProfiles.find((p) => p.id === userId);
                        if (prof) {
                            prof.ambassador_status = 'none';
                            prof.ambassador_code = null;
                        }
                        ambassadorReport = await adminGetAmbassadorsReport(ambassadorPeriodMonth);
                        showToast(`${name} a été retiré des ambassadeurs.`, 'info');
                        render();
                    } catch (err) {
                        showToast(err.message || 'Erreur lors de la suppression.', 'error');
                        btn.disabled = false;
                    }
                });
            });

            containerEl.querySelector('#btn-copy-ambassadors-whatsapp')?.addEventListener('click', async () => {
                const text = formatAmbassadorsWhatsAppSummary({
                    periodMonth: ambassadorPeriodMonth,
                    ambassadors: ambassadorReport?.ambassadors || [],
                });
                try {
                    await navigator.clipboard.writeText(text);
                    showToast('Classement copié pour WhatsApp !', 'success');
                } catch {
                    showToast('Impossible d’accéder au presse-papier.', 'warning');
                }
            });

            containerEl.querySelectorAll('[data-amb-detail]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const targetId = btn.getAttribute('data-amb-detail');
                    if (!targetId) return;
                    const item =
                        (ambassadorReport?.ambassadors || []).find((a) => a.id === targetId) ||
                        (ambassadorReport?.pending_requests || []).find((r) => r.id === targetId) ||
                        allProfiles.find((p) => p.id === targetId);
                    if (!item) return;

                    const fallbackProfile = allProfiles.find((p) => p.id === targetId) || {};
                    const fullName = `${item.prenom || fallbackProfile.prenom || ''} ${item.nom || fallbackProfile.nom || ''}`.trim() || 'Étudiant UIDT';
                    const email = item.email || fallbackProfile.email || '—';
                    const phone = item.telephone || fallbackProfile.telephone || '';
                    const cleanPhone = formatSenegalPhone(phone);
                    const pavillon = item.pavillon || fallbackProfile.pavillon || 'Non renseigné';
                    const chambre = item.chambre || fallbackProfile.chambre || '—';
                    const roleLabel = item.role || fallbackProfile.role || 'acheteur';
                    const joinedDate = (item.created_at || fallbackProfile.created_at)
                        ? new Date(item.created_at || fallbackProfile.created_at).toLocaleDateString('fr-FR')
                        : '—';

                    document.getElementById('admin-ambassador-detail-modal')?.remove();
                    const modal = document.createElement('div');
                    modal.id = 'admin-ambassador-detail-modal';
                    modal.className = 'fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4';
                    modal.innerHTML = `
                        <div class="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
                            <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                                <div>
                                    <h3 class="font-heading font-extrabold text-base text-slate-900">${escapeHTML(fullName)}</h3>
                                    <p class="text-[11px] text-slate-500">${item.ambassador_code ? `Code : <strong class="text-primary">${escapeHTML(item.ambassador_code)}</strong>` : 'Candidat ambassadeur'}</p>
                                </div>
                                <button type="button" id="btn-close-amb-detail" class="w-9 h-9 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer">
                                    <i class="fa-solid fa-xmark"></i>
                                </button>
                            </div>
                            <div class="p-5 flex flex-col gap-3 text-xs">
                                <div class="grid grid-cols-2 gap-3">
                                    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                                        <span class="text-[10px] text-slate-400 uppercase font-bold block">Email</span>
                                        <span class="font-semibold text-slate-800 break-all">${escapeHTML(email)}</span>
                                    </div>
                                    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                                        <span class="text-[10px] text-slate-400 uppercase font-bold block">Téléphone</span>
                                        <span class="font-semibold text-slate-800">${escapeHTML(phone || 'Non renseigné')}</span>
                                    </div>
                                    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                                        <span class="text-[10px] text-slate-400 uppercase font-bold block">Localisation</span>
                                        <span class="font-semibold text-slate-800">${escapeHTML(pavillon)}${chambre && chambre !== '—' ? ` • Ch. ${escapeHTML(chambre)}` : ''}</span>
                                    </div>
                                    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                                        <span class="text-[10px] text-slate-400 uppercase font-bold block">Rôle / Inscrit</span>
                                        <span class="font-semibold text-slate-800">${escapeHTML(roleLabel)} • ${escapeHTML(joinedDate)}</span>
                                    </div>
                                </div>
                                ${item.ambassador_code ? `
                                    <div class="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/70 flex items-center justify-between">
                                        <span class="font-semibold text-slate-700">Mois ${escapeHTML(ambassadorPeriodMonth)}</span>
                                        <span class="font-bold text-primary">${Number(item.inscrits_count || 0)} inscrits • ${Number(item.points_sargal || 0)} pts Sargal</span>
                                    </div>
                                ` : ''}
                                ${cleanPhone ? `
                                    <div class="flex items-center gap-2 pt-1">
                                        <a href="tel:${cleanPhone}" class="flex-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-center transition-colors">
                                            <i class="fa-solid fa-phone mr-1.5 text-emerald-600"></i>Appeler
                                        </a>
                                        <a href="https://wa.me/${cleanPhone}" target="_blank" rel="noopener" class="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-center transition-colors">
                                            <i class="fa-brands fa-whatsapp mr-1.5"></i>WhatsApp
                                        </a>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                    document.body.appendChild(modal);
                    modal.querySelector('#btn-close-amb-detail')?.addEventListener('click', () => modal.remove());
                    modal.addEventListener('click', (e) => {
                        if (e.target === modal) modal.remove();
                    });
                });
            });
        }

        if (activeTab === 'annonces') bindAnnoncesEvents();
        if (activeTab === 'ambassadors') bindAmbassadorsEvents();
        if (activeTab === 'sellers') bindSellersEvents();
        if (activeTab === 'accounts') bindAccountsEvents();
        if (activeTab === 'products') bindProductsEvents();
        if (activeTab === 'orders') bindOrdersEvents();
        if (activeTab === 'locations') bindLocationsEvents();
        if (activeTab === 'carousels') bindCarouselsEvents();
        if (activeTab === 'partners') bindPartnersEvents();
        if (activeTab === 'broadcast') bindBroadcastEvents();
    }

    containerEl.cleanup = () => {
        if (realtimeOrdersChannel) {
            supabase.removeChannel(realtimeOrdersChannel);
            realtimeOrdersChannel = null;
        }
    };

    if (admin && admin.role === 'superadmin') {
        currentAdmin = admin;
        isAuthenticated = true;
        loadAdminData();
    } else {
        checkExistingAuth();
    }
    return containerEl;
}

export default createSuperAdminDashboard;
