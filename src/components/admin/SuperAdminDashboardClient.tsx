'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BellRing,
  Building2,
  Check,
  CreditCard,
  Crown,
  Eye,
  Handshake,
  Images,
  KeyRound,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DashboardMobileDrawer } from '@/components/layout/DashboardMobileDrawer';
import { supabase } from '@/services/supabase';
import {
  addCarouselSlide,
  addPartner,
  adminCreateAccount,
  adminResetSellerPassword,
  approveSeller,
  approveSubscriptionPayment,
  broadcastPushNotification,
  deleteCarouselSlide,
  deletePartner,
  deleteProductAdmin,
  deleteSellerAccount,
  fetchActiveSellers,
  fetchAdminDailyVisits,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  fetchAllProfilesAdmin,
  fetchCarouselSlides,
  fetchGlobalMetrics,
  fetchPartners,
  fetchPendingSellers,
  fetchPendingSubscriptionPayments,
  fetchPushBroadcasts,
  fetchPushSubscribersCount,
  fetchSuperAdminLeaderboard,
  manuallyActivateSubscription,
  rejectSeller,
  rejectSubscriptionPayment,
  suspendSeller,
  toggleCarouselSlide,
  togglePartner,
  updateOrderStatusAdmin,
  updateProductCategoryAdmin,
  updateUserRoleAdmin,
  uploadAdminMedia,
} from '@/services/admin-service';
import {
  fetchAllDonationsAdmin,
  fetchAllEventsAdmin,
  fetchAllHousingsAdmin,
  moderateDonationAdmin,
  moderateEventAdmin,
  moderateHousingAdmin,
} from '@/services/campus-life-service';
import {
  DEFAULT_PROMO_POPUPS,
  deletePromoPopupAdmin,
  fetchAllPromoPopupsAdmin,
  savePromoPopupAdmin,
  togglePromoPopupAdmin,
  type PopupAudience,
  type PromoPopup,
} from '@/services/popup-service';
import { PromoPopupModal } from '@/components/popups/PromoPopupModal';
import { deleteReviewAdmin, fetchAllReviewsAdmin } from '@/services/review-service';
import {
  adminGetAmbassadorsReport,
  adminRemoveAmbassador,
  adminReviewAmbassador,
  adminToggleAmbassadorPayout,
  getCurrentPeriodMonth,
} from '@/services/ambassador-service';
import { CATEGORIES, clearProductsCache, getCategoryLabel } from '@/services/catalog-service';
import { getFallbackStorageUrl, resolveMediaUrl } from '@/utils/image-compressor';
import {
  getOrderStatusBadge,
  getPaymentMethodLabel,
  getRoleLabel,
} from '@/utils/order-status';

interface SellerRow {
  id: string;
  prenom?: string;
  nom?: string;
  shop_name?: string;
  email?: string;
  role?: string;
  is_suspended?: boolean;
  pavillon?: string;
  avatar_url?: string | null;
  pack_actuel?: string | null;
  subscription_plan?: string | null;
  subscription_status?: string | null;
  subscription_expires_at?: string | null;
}

interface LeaderboardRow {
  id: string;
  rank: number;
  shopName: string;
  deliveredCount: number;
  cancelledBySellerCount: number;
  activeProducts: number;
  avgRating: number;
  reviewCount: number;
  points: number;
  tier?: { name?: string; icon?: string };
}

interface AdRow {
  id: string;
  title?: string;
  description?: string;
  image_url?: string;
  prenom?: string;
  nom?: string;
  student_email?: string;
  telephone?: string;
  amount?: number;
  duration_days?: number;
  txn_ref?: string;
  payment_operator?: string;
  payment_status?: string;
  status?: string;
  created_at?: string;
  is_student_ad: boolean;
}

interface SlideRow {
  id: string;
  title?: string;
  subtitle?: string;
  image_url?: string;
  badge?: string;
  link_url?: string;
  is_active?: boolean;
  display_order?: number;
}

interface PartnerRow {
  id: string;
  name?: string;
  category?: string;
  logo_url?: string;
  perk?: string;
  is_active?: boolean;
}

interface SubPaymentRow {
  id: string;
  plan?: string;
  amount?: number;
  operator?: string;
  transaction_ref?: string;
  phone?: string;
  status?: string;
  seller?: { shop_name?: string; prenom?: string; nom?: string; email?: string } | null;
}

interface PushBroadcastRow {
  id?: string;
  title?: string;
  body?: string;
  url?: string;
  target_audience?: string;
  sent_count?: number;
  failure_count?: number;
  cleaned_stale_count?: number;
  created_at?: string;
}

interface PushSubscribersCount {
  total: number;
  sellers: number;
  buyers: number;
}

interface AccountRow {
  id: string;
  prenom?: string;
  nom?: string;
  shop_name?: string;
  email?: string;
  telephone?: string;
  role?: string;
  is_suspended?: boolean;
  pavillon?: string;
  created_at?: string;
}

interface AdminReviewRow {
  id: string;
  rating: number;
  comment?: string;
  created_at?: string;
  order_id?: string | null;
  buyer_id?: string | null;
  seller_id?: string | null;
  buyer_name?: string | null;
  seller_name?: string | null;
}

type AdminTab =
  | 'metrics'
  | 'sellers'
  | 'accounts'
  | 'ranking'
  | 'orders'
  | 'reviews'
  | 'catalog'
  | 'ads'
  | 'carousel'
  | 'partners'
  | 'ambassadors'
  | 'campus'
  | 'broadcast'
  | 'popups';

const TAB_META: Record<AdminTab, { title: string; subtitle: string }> = {
  metrics: {
    title: 'Vue globale',
    subtitle: 'Indicateurs clés de la plateforme Campus Market UIDT.',
  },
  sellers: {
    title: 'Vendeurs & abonnements',
    subtitle: 'Validation des boutiques, paiements de packs et gouvernance des comptes.',
  },
  accounts: {
    title: 'Tous les comptes',
    subtitle: 'Vue complète de tous les utilisateurs inscrits sur Campus Market UIDT.',
  },
  ranking: {
    title: 'Classement vendeurs',
    subtitle: 'Score de performance basé sur les livraisons, annulations et avis.',
  },
  orders: {
    title: 'Commandes',
    subtitle: 'Supervision et mise à jour des statuts de livraison sur le campus.',
  },
  reviews: {
    title: 'Avis clients',
    subtitle: 'Consultez les évaluations publiées par les étudiants et modérez les abus.',
  },
  catalog: {
    title: 'Catalogue',
    subtitle: 'Recherche et modération des articles publiés.',
  },
  ads: {
    title: 'Annonces étudiantes',
    subtitle: 'Modération des bannières payées (250 FCFA / 5 jours).',
  },
  carousel: {
    title: 'Carrousel d’accueil',
    subtitle: 'Gestion des diapositives 16:9 affichées en tête du catalogue.',
  },
  partners: {
    title: 'Partenaires & amicales',
    subtitle: 'Organisations partenaires affichées sur la plateforme.',
  },
  ambassadors: {
    title: 'Programme Ambassadeurs',
    subtitle: 'Validez les demandes, suivez les parrainages et gérez les récompenses mensuelles.',
  },
  campus: {
    title: 'Campus Life',
    subtitle: 'Modération des logements, événements et campagnes de dons.',
  },
  broadcast: {
    title: 'Diffusions Push',
    subtitle: 'Envoyez une alerte instantanée aux appareils abonnés et consultez l’historique.',
  },
  popups: {
    title: 'Pop-ups nouveautés',
    subtitle: 'Pilotez les fenêtres de mise en avant affichées à l’ouverture de l’accueil.',
  },
};

export function SuperAdminDashboardClient() {
  const router = useRouter();
  const { user, profile, authLoading, setAuthModalOpen, signOut } = useApp();
  const [tab, setTab] = useState<AdminTab>('metrics');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [metrics, setMetrics] = useState<Record<string, unknown>>({});
  const [dailyVisits, setDailyVisits] = useState<{
    today_visits: number;
    today_unique: number;
    yesterday_visits: number;
    last_7_days_visits: number;
    history: Array<Record<string, unknown>>;
  }>({ today_visits: 0, today_unique: 0, yesterday_visits: 0, last_7_days_visits: 0, history: [] });
  const [resettingPwdId, setResettingPwdId] = useState<string | null>(null);
  const [tempResetPwd, setTempResetPwd] = useState<{ email: string; password: string } | null>(null);
  const [pendingSellers, setPendingSellers] = useState<SellerRow[]>([]);
  const [activeSellers, setActiveSellers] = useState<SellerRow[]>([]);
  const [allAccounts, setAllAccounts] = useState<AccountRow[]>([]);
  const [accountSearch, setAccountSearch] = useState('');
  const [accountRoleFilter, setAccountRoleFilter] = useState('all');
  const [confirmDeleteAccountId, setConfirmDeleteAccountId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [newAccRole, setNewAccRole] = useState<'acheteur' | 'vendeur' | 'amicale'>('acheteur');
  const [newAccPrenom, setNewAccPrenom] = useState('');
  const [newAccNom, setNewAccNom] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccPhone, setNewAccPhone] = useState('');
  const [newAccPassword, setNewAccPassword] = useState('');
  const [newAccShopName, setNewAccShopName] = useState('');
  const [newAccShopCategory, setNewAccShopCategory] = useState('autres');
  const [newAccPartnerId, setNewAccPartnerId] = useState('');
  const [newAccPavillon, setNewAccPavillon] = useState('');
  const [newAccChambre, setNewAccChambre] = useState('');
  const [createdTempPwd, setCreatedTempPwd] = useState<{ email: string; password: string } | null>(null);
  const [subPayments, setSubPayments] = useState<SubPaymentRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [reviewSearch, setReviewSearch] = useState('');
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [ads, setAds] = useState<AdRow[]>([]);
  const [slides, setSlides] = useState<SlideRow[]>([]);
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [ambassadorMonth, setAmbassadorMonth] = useState(getCurrentPeriodMonth());
  const [ambassadorPending, setAmbassadorPending] = useState<Array<Record<string, unknown>>>([]);
  const [ambassadorsList, setAmbassadorsList] = useState<Array<Record<string, unknown>>>([]);
  const [ambassadorsError, setAmbassadorsError] = useState<string | null>(null);
  const [housings, setHousings] = useState<Array<Record<string, unknown>>>([]);
  const [events, setEvents] = useState<Array<Record<string, unknown>>>([]);
  const [donations, setDonations] = useState<Array<Record<string, unknown>>>([]);
  const [pushBroadcasts, setPushBroadcasts] = useState<PushBroadcastRow[]>([]);
  const [pushHistoryError, setPushHistoryError] = useState<string | null>(null);
  const [pushSubscribers, setPushSubscribers] = useState<PushSubscribersCount>({
    total: 0,
    sellers: 0,
    buyers: 0,
  });
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushUrl, setPushUrl] = useState('/');
  const [pushAudience, setPushAudience] = useState<'all' | 'sellers' | 'buyers'>('all');
  const [confirmingPush, setConfirmingPush] = useState(false);
  const [sendingPush, setSendingPush] = useState(false);
  const [refreshingPush, setRefreshingPush] = useState(false);

  const [popups, setPopups] = useState<PromoPopup[]>([]);
  const [popupsError, setPopupsError] = useState<string | null>(null);
  const [previewPopup, setPreviewPopup] = useState<PromoPopup | null>(null);
  const [editingPopupId, setEditingPopupId] = useState<string | null>(null);
  const [pEyebrow, setPEyebrow] = useState('NOUVEAU SUR CAMPUS MARKET');
  const [pTitle, setPTitle] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pBullets, setPBullets] = useState('');
  const [pCtaLabel, setPCtaLabel] = useState('Découvrir');
  const [pCtaUrl, setPCtaUrl] = useState('/');
  const [pSecondaryLabel, setPSecondaryLabel] = useState('Plus tard');
  const [pAudience, setPAudience] = useState<PopupAudience>('all');
  const [pPriority, setPPriority] = useState('50');
  const [pStartsAt, setPStartsAt] = useState('');
  const [pEndsAt, setPEndsAt] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pImageFile, setPImageFile] = useState<File | null>(null);
  const [pIsActive, setPIsActive] = useState(true);
  const [savingPopup, setSavingPopup] = useState(false);
  const [confirmDeletePopupId, setConfirmDeletePopupId] = useState<string | null>(null);

  const [sellerSearch, setSellerSearch] = useState('');
  const [promoteSeller, setPromoteSeller] = useState<SellerRow | null>(null);
  const [promotePlan, setPromotePlan] = useState<'starter' | 'pro'>('starter');
  const [promoteDays, setPromoteDays] = useState<number>(30);
  const [promotingSeller, setPromotingSeller] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderLimit, setOrderLimit] = useState(40);
  const [productSearch, setProductSearch] = useState('');
  const [productLimit, setProductLimit] = useState(40);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);
  const [updatingCatProdId, setUpdatingCatProdId] = useState<string | null>(null);
  const [confirmDeleteSlideId, setConfirmDeleteSlideId] = useState<string | null>(null);
  const [confirmDeletePartnerId, setConfirmDeletePartnerId] = useState<string | null>(null);

  const [slideTitle, setSlideTitle] = useState('');
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [slideLink, setSlideLink] = useState('/');
  const [slideFile, setSlideFile] = useState<File | null>(null);
  const [savingSlide, setSavingSlide] = useState(false);

  const [partnerName, setPartnerName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState('amicale');
  const [partnerPerk, setPartnerPerk] = useState('');
  const [partnerFile, setPartnerFile] = useState<File | null>(null);
  const [savingPartner, setSavingPartner] = useState(false);

  const isSuperAdmin = profile?.role === 'superadmin';

  const loadAll = useCallback(
    async (silent = false) => {
      if (!isSuperAdmin) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [
          m,
          pending,
          active,
          allProfs,
          subs,
          lb,
          ords,
          prods,
          carSlides,
          pts,
          h,
          ev,
          don,
          studentAdsRes,
          bCastsRes,
          pSubsRes,
          popupsRes,
          reviewsRes,
          ambassadorsRes,
          visitsRes,
        ] = await Promise.all([
          fetchGlobalMetrics().catch(() => ({})),
          fetchPendingSellers().catch(() => []),
          fetchActiveSellers().catch(() => []),
          fetchAllProfilesAdmin().catch(() => []),
          fetchPendingSubscriptionPayments().catch(() => []),
          fetchSuperAdminLeaderboard().catch(() => []),
          fetchAllOrdersAdmin().catch(() => []),
          fetchAllProductsAdmin().catch(() => []),
          fetchCarouselSlides(true).catch(() => []),
          fetchPartners(true).catch(() => []),
          fetchAllHousingsAdmin().catch(() => []),
          fetchAllEventsAdmin().catch(() => []),
          fetchAllDonationsAdmin().catch(() => []),
          supabase
            .from('student_announcements')
            .select('*')
            .order('created_at', { ascending: false }),
          fetchPushBroadcasts({ throwOnError: true })
            .then((rows) => ({ ok: true as const, rows: Array.isArray(rows) ? rows : [] }))
            .catch((err: unknown) => ({
              ok: false as const,
              error:
                err instanceof Error
                  ? err.message
                  : "Impossible de charger l'historique push_broadcasts.",
            })),
          fetchPushSubscribersCount().catch(() => ({ total: 0, sellers: 0, buyers: 0 })),
          fetchAllPromoPopupsAdmin().catch(() => ({ popups: [], error: 'Erreur promo_popups.' })),
          fetchAllReviewsAdmin()
            .then((rows) => ({ ok: true as const, rows: Array.isArray(rows) ? rows : [] }))
            .catch((err: unknown) => ({
              ok: false as const,
              error: err instanceof Error ? err.message : 'Erreur chargement avis.',
            })),
          adminGetAmbassadorsReport(ambassadorMonth)
            .then((rep) => ({ ok: true as const, rep }))
            .catch((err: unknown) => ({
              ok: false as const,
              error: err instanceof Error ? err.message : 'Erreur chargement ambassadeurs.',
            })),
          fetchAdminDailyVisits(7).catch(() => ({
            today_visits: 0,
            today_unique: 0,
            yesterday_visits: 0,
            last_7_days_visits: 0,
            history: [],
          })),
        ]);

        setMetrics((m as Record<string, unknown>) || {});
        setPendingSellers(Array.isArray(pending) ? pending : []);
        setActiveSellers(Array.isArray(active) ? active : []);
        setAllAccounts(Array.isArray(allProfs) ? (allProfs as AccountRow[]) : []);
        setSubPayments(Array.isArray(subs) ? (subs as SubPaymentRow[]) : []);
        setLeaderboard(Array.isArray(lb) ? (lb as LeaderboardRow[]) : []);
        setOrders(Array.isArray(ords) ? ords : []);
        setProducts(Array.isArray(prods) ? prods : []);
        setSlides(Array.isArray(carSlides) ? (carSlides as SlideRow[]) : []);
        setPartners(Array.isArray(pts) ? (pts as PartnerRow[]) : []);
        setHousings(Array.isArray(h) ? h : []);
        setEvents(Array.isArray(ev) ? ev : []);
        setDonations(Array.isArray(don) ? don : []);
        if (bCastsRes.ok) {
          setPushBroadcasts(bCastsRes.rows as PushBroadcastRow[]);
          setPushHistoryError(null);
        } else {
          setPushHistoryError(bCastsRes.error);
        }
        if (pSubsRes && typeof pSubsRes === 'object') {
          setPushSubscribers(pSubsRes as PushSubscribersCount);
        }
        if (popupsRes && typeof popupsRes === 'object') {
          setPopups(Array.isArray(popupsRes.popups) ? popupsRes.popups : []);
          setPopupsError(popupsRes.error || null);
        }
        if (reviewsRes.ok) {
          setReviews(reviewsRes.rows as AdminReviewRow[]);
          setReviewsError(null);
        } else {
          setReviewsError(reviewsRes.error);
        }
        if (ambassadorsRes.ok) {
          setAmbassadorPending(ambassadorsRes.rep.pending_requests as Array<Record<string, unknown>>);
          setAmbassadorsList(ambassadorsRes.rep.ambassadors as Array<Record<string, unknown>>);
          setAmbassadorsError(null);
        } else {
          setAmbassadorsError(ambassadorsRes.error);
        }
        if (visitsRes && typeof visitsRes === 'object') {
          setDailyVisits(visitsRes);
        }

        const studentAds = Array.isArray(studentAdsRes?.data)
          ? studentAdsRes.data
              .filter(
                (sa: Record<string, unknown>) =>
                  sa.status !== 'paiement_en_attente' || sa.payment_status === 'paid',
              )
              .map((sa: Record<string, unknown>) => ({
                id: String(sa.id),
                title: String(
                  sa.title || `Annonce ${sa.prenom || ''} ${sa.nom || ''}`.trim(),
                ),
                description: String(sa.description || ''),
                image_url: sa.image_url ? String(sa.image_url) : undefined,
                prenom: String(sa.prenom || ''),
                nom: String(sa.nom || ''),
                student_email: String(sa.student_email || ''),
                telephone: String(sa.telephone || ''),
                amount: Number(sa.amount || 250),
                duration_days: Number(sa.duration_days || 5),
                txn_ref: String(sa.txn_ref || ''),
                payment_operator: String(sa.payment_operator || 'SasPay'),
                payment_status: String(sa.payment_status || 'paid'),
                status: String(sa.status || 'a_valider'),
                created_at: String(sa.created_at || ''),
                is_student_ad: true,
              }))
          : [];
        setAds(studentAds);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isSuperAdmin, ambassadorMonth],
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredSellers = useMemo(() => {
    const q = sellerSearch.trim().toLowerCase();
    if (!q) return activeSellers;
    return activeSellers.filter((s) =>
      `${s.shop_name || ''} ${s.prenom || ''} ${s.nom || ''} ${s.email || ''}`
        .toLowerCase()
        .includes(q),
    );
  }, [activeSellers, sellerSearch]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && String(o.status || 'pending') !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return `${o.reference || ''} ${o.id || ''} ${o.buyer_name || ''} ${o.status || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.title || ''} ${getCategoryLabel(String(p.category || ''))}`
        .toLowerCase()
        .includes(q),
    );
  }, [products, productSearch]);

  const pendingAdsCount = ads.filter((a) => a.status === 'a_valider').length;
  const grossVolume = useMemo(
    () => orders.reduce((acc, o) => acc + (Number(o.price ?? o.total_price) || 0), 0),
    [orders],
  );
  const deliveredVolume = useMemo(
    () =>
      orders
        .filter((o) => String(o.status || '').toLowerCase() === 'delivered')
        .reduce((acc, o) => acc + (Number(o.price ?? o.total_price) || 0), 0),
    [orders],
  );

  const selectTab = (next: AdminTab) => {
    setTab(next);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-500 flex flex-col items-center gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <span>Chargement de la console SuperAdmin…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="font-heading font-extrabold text-xl text-slate-900">Console SuperAdmin</h1>
        <p className="text-sm text-slate-500">
          Connectez-vous avec un compte administrateur autorisé pour accéder au pilotage.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors"
        >
          Se connecter
        </button>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="font-heading font-extrabold text-xl text-slate-900">Accès restreint</h1>
        <p className="text-sm text-slate-600">
          Cette console est strictement réservée aux comptes SuperAdmin.
        </p>
      </div>
    );
  }

  const notify = (type: 'success' | 'error', text: string) => setFeedback({ type, text });

  const handlePublishAdToCarousel = async (ad: AdRow) => {
    try {
      const slide = (await addCarouselSlide({
        title: ad.title || 'Annonce étudiante',
        subtitle: ad.description || '',
        slide_type: 'annonce',
        badge: 'Annonce Étudiante',
        image_url: ad.image_url || '',
        link_url: '/',
        link_text: 'Découvrir',
        is_active: true,
      })) as { id?: string } | null;

      await supabase
        .from('student_announcements')
        .update({
          status: 'active',
          carousel_slide_id: slide?.id || null,
        })
        .eq('id', ad.id);

      notify('success', 'Annonce validée et publiée sur le carrousel.');
      await loadAll(true);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur publication annonce.');
    }
  };

  const handleUpdateAdStatus = async (adId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('student_announcements')
        .update({ status })
        .eq('id', adId);
      if (error) throw error;
      notify('success', 'Statut de l’annonce mis à jour.');
      await loadAll(true);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur mise à jour annonce.');
    }
  };

  const handleAddSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSlide(true);
    try {
      let imageUrl = '';
      if (slideFile) imageUrl = await uploadAdminMedia(slideFile, 'carousel');
      await addCarouselSlide({
        title: slideTitle,
        subtitle: slideSubtitle,
        link_url: slideLink || '/',
        image_url: imageUrl,
        is_active: true,
      });
      setSlideTitle('');
      setSlideSubtitle('');
      setSlideLink('/');
      setSlideFile(null);
      notify('success', 'Diapositive ajoutée au carrousel.');
      await loadAll(true);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur ajout diapositive.');
    } finally {
      setSavingSlide(false);
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPartner(true);
    try {
      let logoUrl = '';
      if (partnerFile) logoUrl = await uploadAdminMedia(partnerFile, 'partners');
      await addPartner({
        name: partnerName,
        category: partnerCategory,
        perk: partnerPerk,
        logo_url: logoUrl,
        is_active: true,
      });
      setPartnerName('');
      setPartnerPerk('');
      setPartnerFile(null);
      notify('success', 'Partenaire ajouté.');
      await loadAll(true);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Erreur ajout partenaire.');
    } finally {
      setSavingPartner(false);
    }
  };

  const navGroups: Array<{
    group: string;
    items: Array<{
      id: AdminTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      badgeTone?: string;
    }>;
  }> = [
    {
      group: 'Pilotage',
      items: [
        { id: 'metrics', label: 'Vue globale', icon: LayoutDashboard },
        { id: 'ranking', label: 'Classement', icon: Trophy },
      ],
    },
    {
      group: 'Commerce',
      items: [
        {
          id: 'sellers',
          label: 'Vendeurs',
          icon: Users,
          badge: pendingSellers.length + subPayments.length || undefined,
          badgeTone: 'bg-amber-500 text-slate-950',
        },
        {
          id: 'accounts',
          label: 'Comptes',
          icon: User,
          badge: allAccounts.length || undefined,
        },
        { id: 'orders', label: 'Commandes', icon: ShoppingBag, badge: orders.length || undefined },
        {
          id: 'reviews',
          label: 'Avis clients',
          icon: Star,
          badge: reviews.length || undefined,
          badgeTone: reviews.length > 0 ? 'bg-amber-400 text-slate-950' : undefined,
        },
        { id: 'catalog', label: 'Catalogue', icon: Package, badge: products.length || undefined },
      ],
    },
    {
      group: 'Contenu & Campus',
      items: [
        {
          id: 'ads',
          label: 'Annonces',
          icon: Megaphone,
          badge: pendingAdsCount || undefined,
          badgeTone: 'bg-violet-500 text-white',
        },
        { id: 'carousel', label: 'Carrousel', icon: Images },
        { id: 'partners', label: 'Partenaires', icon: Handshake },
        {
          id: 'ambassadors',
          label: 'Ambassadeurs',
          icon: Award,
          badge: ambassadorPending.length || undefined,
          badgeTone: ambassadorPending.length > 0 ? 'bg-amber-400 text-slate-950' : undefined,
        },
        { id: 'campus', label: 'Campus Life', icon: Building2 },
        {
          id: 'broadcast',
          label: 'Diffusions Push',
          icon: BellRing,
          badge: pushSubscribers.total || undefined,
          badgeTone: pushSubscribers.total > 0 ? 'bg-sky-500 text-slate-950' : undefined,
        },
        {
          id: 'popups',
          label: 'Pop-ups',
          icon: Sparkles,
          badge: popups.filter((p) => p.is_active).length || undefined,
          badgeTone: 'bg-amber-400 text-slate-950',
        },
      ],
    },
  ];

  const flatNavItems = navGroups.flatMap((g) => g.items);
  const currentMeta = TAB_META[tab];
  const adminDisplayName =
    [profile?.prenom, profile?.nom].filter(Boolean).join(' ') ||
    user.email?.split('@')[0] ||
    'SuperAdmin';

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 pt-3 pb-24 lg:py-6 overflow-x-clip">
      <div className="flex flex-col lg:grid lg:grid-cols-[256px_minmax(0,1fr)] gap-4 lg:gap-5 items-start w-full min-w-0">
        {/* Sidebar Desktop claire */}
        <aside
          aria-label="Navigation SuperAdmin"
          className="hidden lg:flex flex-col w-64 shrink-0 bg-white text-slate-700 rounded-3xl p-4 shadow-xs border border-slate-200/80 sticky top-20"
        >
          <div className="flex items-center gap-3 px-2 py-2 pb-4 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-primary-light border border-blue-200 text-primary flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-heading font-extrabold text-sm text-slate-900 leading-tight truncate">
                Console Admin
              </p>
              <p className="text-[11px] text-slate-500 truncate">Campus Market UIDT</p>
            </div>
          </div>

          <nav className="flex-1 py-4 space-y-5">
            {navGroups.map((section) => (
              <div key={section.group} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  {section.group}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-primary-light text-primary font-bold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-slate-400'}`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center ${
                            item.badgeTone ||
                            (active
                              ? 'bg-primary text-white'
                              : 'bg-slate-100 text-slate-600')
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="pt-3 border-t border-slate-100 px-1 space-y-2">
            <Link
              href="/seller"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-xs font-bold text-slate-800 transition-colors"
            >
              <Store className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Mon Espace Vendeur</span>
            </Link>
            <Link
              href="/profile"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Mon Profil</span>
            </Link>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.replace('/');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-xs font-semibold text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Déconnexion</span>
            </button>
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-2 text-[11px] text-amber-800 font-medium">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="leading-snug">Immunité entre pairs active</span>
            </div>
            <p className="text-[11px] text-slate-500 truncate px-1">{adminDisplayName}</p>
          </div>
        </aside>

        {/* Zone principale */}
        <div className="flex-1 min-w-0 w-full space-y-4 lg:space-y-5">
          {/* Menu hamburger mobile (thème blanc harmonisé) */}
          {(() => {
            const activeItem = flatNavItems.find((i) => i.id === tab) || flatNavItems[0];
            return (
              <DashboardMobileDrawer
                variant="light"
                title="Console Admin"
                subtitle={adminDisplayName}
                HeaderIcon={ShieldCheck}
                activeId={tab}
                activeLabel={activeItem?.label || 'Aperçu'}
                activeBadge={activeItem?.badge}
                ActiveIcon={activeItem?.icon}
                groups={navGroups}
                onSelect={(id) => selectTab(id as AdminTab)}
                footerLinks={[
                  { href: '/seller', label: 'Mon Espace Vendeur', icon: Store },
                  { href: '/profile', label: 'Mon Profil', icon: User },
                ]}
                onSignOut={async () => {
                  await signOut();
                  router.replace('/');
                }}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => loadAll(true)}
                    disabled={refreshing || loading}
                    aria-label="Actualiser les données"
                    className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center active:scale-95 transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  </button>
                }
              />
            );
          })()}

          {/* En-tête de section (compact sur mobile, actions regroupées dans le tiroir) */}
          <header className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-heading font-extrabold text-lg sm:text-2xl text-slate-900 tracking-tight leading-tight">
                {currentMeta.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-snug">{currentMeta.subtitle}</p>
            </div>
            <div className="hidden lg:flex items-center gap-2 flex-wrap shrink-0">
              <Link
                href="/seller"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Espace Vendeur</span>
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>Profil</span>
              </Link>
              <button
                type="button"
                onClick={() => loadAll(true)}
                disabled={refreshing || loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Actualiser</span>
              </button>
            </div>
          </header>

          {feedback && (
            <div
              className={`px-4 py-3 rounded-2xl text-xs font-semibold border flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span className="flex items-center gap-2">
                {feedback.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                {feedback.text}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Fermer"
                className="opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span>Chargement des données…</span>
            </div>
          ) : tab === 'metrics' ? (
            <div className="space-y-4">
              {/* Grille KPI cliquable & compacte mobile */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
                {[
                  {
                    label: 'Volume Livré',
                    value: `${deliveredVolume.toLocaleString('fr-FR')} F`,
                    hint: `Brut : ${grossVolume.toLocaleString('fr-FR')} F`,
                    icon: TrendingUp,
                    tone: 'bg-emerald-50 text-emerald-700',
                    hoverBorder: 'hover:border-emerald-300',
                    targetTab: 'orders' as AdminTab,
                  },
                  {
                    label: 'Commandes',
                    value: orders.length.toLocaleString('fr-FR'),
                    hint: `${orders.filter((o) => String(o.status) === 'pending').length} en attente`,
                    icon: ShoppingBag,
                    tone: 'bg-blue-50 text-primary',
                    hoverBorder: 'hover:border-primary/40',
                    targetTab: 'orders' as AdminTab,
                  },
                  {
                    label: 'Vendeurs actifs',
                    value: activeSellers.length.toLocaleString('fr-FR'),
                    hint: `${pendingSellers.length} demande(s)`,
                    icon: Users,
                    tone: 'bg-indigo-50 text-indigo-700',
                    hoverBorder: 'hover:border-indigo-300',
                    targetTab: 'sellers' as AdminTab,
                  },
                  {
                    label: 'Catalogue',
                    value: Number(metrics?.totalProducts ?? products.length).toLocaleString('fr-FR'),
                    hint: `${partners.length} partenaires`,
                    icon: Package,
                    tone: 'bg-amber-50 text-amber-700',
                    hoverBorder: 'hover:border-amber-300',
                    targetTab: 'catalog' as AdminTab,
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <button
                      key={kpi.label}
                      type="button"
                      onClick={() => selectTab(kpi.targetTab)}
                      className={`text-left min-w-0 bg-white rounded-2xl border border-slate-200/80 ${kpi.hoverBorder} active:scale-[0.98] p-3.5 sm:p-5 flex flex-col gap-2.5 sm:gap-3 transition-all cursor-pointer`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
                          {kpi.label}
                        </span>
                        <span
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}
                        >
                          <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-heading font-extrabold text-lg sm:text-2xl text-slate-900 tabular-nums tracking-tight leading-tight truncate">
                          {kpi.value}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1 tabular-nums truncate">
                          {kpi.hint}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Actions rapides si alertes */}
              {(pendingSellers.length > 0 || subPayments.length > 0 || pendingAdsCount > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
                  {pendingSellers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectTab('sellers')}
                      className="bg-amber-50/70 hover:bg-amber-50 border border-amber-200 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                          <Users className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-amber-900 truncate">
                            {pendingSellers.length} vendeur(s) à valider
                          </p>
                          <p className="text-[11px] text-amber-700 truncate">
                            Ouvrir la file de validation
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
                    </button>
                  )}
                  {subPayments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectTab('sellers')}
                      className="bg-blue-50/70 hover:bg-blue-50 border border-blue-200 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                          <CreditCard className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-blue-900 truncate">
                            {subPayments.length} paiement(s) pack
                          </p>
                          <p className="text-[11px] text-blue-700 truncate">
                            Vérifier les références
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-blue-700 shrink-0" />
                    </button>
                  )}
                  {pendingAdsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => selectTab('ads')}
                      className="bg-violet-50/70 hover:bg-violet-50 border border-violet-200 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-violet-100 text-violet-800 flex items-center justify-center shrink-0">
                          <Megaphone className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-violet-900 truncate">
                            {pendingAdsCount} annonce(s) à modérer
                          </p>
                          <p className="text-[11px] text-violet-700 truncate">
                            Publier au carrousel
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-violet-700 shrink-0" />
                    </button>
                  )}
                </div>
              )}

              {/* Bandeau statistiques de visites journalières */}
              <section className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-primary" />
                    <span>Audience & visites</span>
                  </h2>
                  <span className="text-[11px] font-semibold text-slate-400">7 derniers jours</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-[10px] font-semibold text-slate-500">Aujourd’hui</p>
                    <p className="font-heading font-extrabold text-lg text-slate-900 tabular-nums mt-0.5">
                      {dailyVisits.today_visits.toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-[10px] font-semibold text-slate-500">Visiteurs uniques</p>
                    <p className="font-heading font-extrabold text-lg text-primary tabular-nums mt-0.5">
                      {dailyVisits.today_unique.toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-[10px] font-semibold text-slate-500">Hier</p>
                    <p className="font-heading font-extrabold text-lg text-slate-700 tabular-nums mt-0.5">
                      {dailyVisits.yesterday_visits.toLocaleString('fr-FR')}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-primary-light border border-blue-200">
                    <p className="text-[10px] font-semibold text-primary">Total 7 jours</p>
                    <p className="font-heading font-extrabold text-lg text-primary tabular-nums mt-0.5">
                      {dailyVisits.last_7_days_visits.toLocaleString('fr-FR')}
                    </p>
                  </div>
                </div>
              </section>

              {/* Deux colonnes synthèse */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <section className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm text-slate-900">
                      Dernières commandes
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectTab('orders')}
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Tout voir →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {orders.slice(0, 6).map((o, idx) => {
                      const badge = getOrderStatusBadge(String(o.status || 'pending'));
                      return (
                        <button
                          key={String(o.id || idx)}
                          type="button"
                          onClick={() => selectTab('orders')}
                          className="w-full text-left px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {String(o.reference || `#${String(o.id || '').slice(0, 8)}`)} ·{' '}
                              {String(o.buyer_name || 'Étudiant')}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums truncate">
                              {Number(o.price ?? o.total_price ?? 0).toLocaleString('fr-FR')} F ·{' '}
                              {getPaymentMethodLabel(String(o.payment_method || 'cash'))}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="font-heading font-bold text-sm text-slate-900">
                      Top 5 boutiques
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectTab('ranking')}
                      className="text-xs font-bold text-primary hover:underline cursor-pointer"
                    >
                      Classement complet →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {leaderboard.slice(0, 5).map((row) => (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => selectTab('ranking')}
                        className="w-full text-left px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                              row.rank === 1
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.rank}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {row.shopName}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums truncate">
                              {row.deliveredCount} livrées · {row.activeProducts} articles
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-primary tabular-nums shrink-0">
                          {row.points} pts
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          ) : tab === 'sellers' ? (
            <div className="space-y-5">
              {subPayments.length > 0 && (
                <section className="bg-white rounded-3xl border border-blue-200 overflow-hidden">
                  <div className="px-5 py-3.5 bg-blue-50/60 border-b border-blue-100">
                    <h2 className="font-heading font-bold text-sm text-blue-900">
                      Paiements d’abonnement à valider ({subPayments.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {subPayments.map((sp) => (
                      <div
                        key={sp.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-slate-900">
                            {sp.seller?.shop_name ||
                              `${sp.seller?.prenom || ''} ${sp.seller?.nom || ''}`.trim() ||
                              'Vendeur'}{' '}
                            · Pack {sp.plan}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {Number(sp.amount || 0).toLocaleString('fr-FR')} FCFA · {sp.operator} ·
                            Réf : {sp.transaction_ref || '—'}
                          </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await approveSubscriptionPayment(sp.id);
                              notify('success', 'Abonnement validé.');
                              await loadAll(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Approuver
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await rejectSubscriptionPayment(sp.id, 'Référence non vérifiée');
                              notify('success', 'Paiement rejeté.');
                              await loadAll(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                          >
                            Refuser
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {pendingSellers.length > 0 && (
                <section className="bg-white rounded-3xl border border-amber-200 overflow-hidden">
                  <div className="px-5 py-3.5 bg-amber-50/70 border-b border-amber-100">
                    <h2 className="font-heading font-bold text-sm text-amber-900">
                      Demandes vendeurs en attente ({pendingSellers.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {pendingSellers.map((s) => (
                      <div
                        key={s.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-slate-900">
                            {s.shop_name || `${s.prenom || ''} ${s.nom || ''}`}
                          </p>
                          <p className="text-xs text-slate-500">{s.email}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await approveSeller(s.id);
                              notify('success', 'Vendeur validé.');
                              await loadAll(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await rejectSeller(s.id);
                              notify('success', 'Demande refusée.');
                              await loadAll(true);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold"
                          >
                            Refuser
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="w-full max-w-full min-w-0 bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    Comptes vendeurs & SuperAdmins ({filteredSellers.length})
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={sellerSearch}
                      onChange={(e) => setSellerSearch(e.target.value)}
                      placeholder="Rechercher…"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                    />
                  </div>
                </div>

                <div className="w-full max-w-full min-w-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse table-auto">
                    <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-3 sm:px-5 py-3">Boutique</th>
                        <th className="px-3 sm:px-5 py-3 hidden sm:table-cell">Email</th>
                        <th className="px-3 sm:px-5 py-3">Rôle</th>
                        <th className="px-3 sm:px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredSellers.map((s) => {
                        const targetIsSuperAdmin = s.role === 'superadmin';
                        const rawPack = String(s.pack_actuel || s.subscription_plan || 'decouverte').toLowerCase();
                        const expiresTs = s.subscription_expires_at
                          ? new Date(s.subscription_expires_at).getTime()
                          : 0;
                        const isExpiredPack =
                          rawPack !== 'decouverte' && expiresTs > 0 && expiresTs < Date.now();
                        const packLabel = targetIsSuperAdmin
                          ? 'Illimité'
                          : isExpiredPack
                            ? 'Découverte (expiré)'
                            : rawPack === 'pro' || rawPack === 'business'
                              ? 'Business'
                              : rawPack === 'starter'
                                ? 'Pro'
                                : 'Découverte';
                        const name =
                          s.shop_name || `${s.prenom || ''} ${s.nom || ''}`.trim() || 'Compte';
                        return (
                          <tr key={s.id} className="hover:bg-slate-50/70">
                            <td className="px-3 sm:px-5 py-3">
                              <p className="font-bold text-slate-900">{name}</p>
                              <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                                <span
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    targetIsSuperAdmin
                                      ? 'bg-amber-50 text-amber-800'
                                      : packLabel === 'Business'
                                        ? 'bg-amber-100 text-amber-900'
                                        : packLabel === 'Pro'
                                          ? 'bg-primary-light text-primary'
                                          : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {(targetIsSuperAdmin || packLabel === 'Business' || packLabel === 'Pro') && (
                                    <Crown className="w-2.5 h-2.5 shrink-0" />
                                  )}
                                  {packLabel}
                                </span>
                                {s.pavillon && (
                                  <span className="text-[11px] text-slate-500">{s.pavillon}</span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 sm:hidden truncate max-w-[130px] mt-0.5">
                                {s.email}
                              </p>
                            </td>
                            <td className="px-3 sm:px-5 py-3 text-slate-600 hidden sm:table-cell max-w-[220px] truncate">
                              {s.email}
                            </td>
                            <td className="px-3 sm:px-5 py-3">
                              <span
                                className={`inline-flex px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border whitespace-nowrap ${
                                  targetIsSuperAdmin
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : s.is_suspended
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}
                              >
                                {s.is_suspended ? 'Suspendu' : getRoleLabel(s.role)}
                              </span>
                            </td>
                            <td className="px-3 sm:px-5 py-3 text-right">
                              {targetIsSuperAdmin ? (
                                <span
                                  title="SuperAdmin protégé (immunité entre pairs)"
                                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] sm:text-[11px] font-bold whitespace-nowrap"
                                >
                                  <Lock className="w-3 h-3 shrink-0" />
                                  <span className="hidden sm:inline">SuperAdmin </span>Protégé
                                </span>
                              ) : (
                                <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPromoteSeller(s);
                                      setPromotePlan(
                                        rawPack === 'pro' || rawPack === 'business' ? 'pro' : 'starter',
                                      );
                                      setPromoteDays(30);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800 whitespace-nowrap cursor-pointer"
                                  >
                                    <Crown className="w-3 h-3 shrink-0" />
                                    <span>Pack</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await suspendSeller(s.id, !s.is_suspended);
                                      notify(
                                        'success',
                                        s.is_suspended ? 'Compte réactivé.' : 'Compte suspendu.',
                                      );
                                      await loadAll(true);
                                    }}
                                    className="px-2 sm:px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] sm:text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                                  >
                                    {s.is_suspended ? 'Réactiver' : 'Suspendre'}
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : tab === 'accounts' ? (
            (() => {
              const q = accountSearch.trim().toLowerCase();
              const filteredAccounts = allAccounts.filter((acc) => {
                const role = String(acc.role || 'acheteur').toLowerCase();
                if (accountRoleFilter !== 'all') {
                  if (accountRoleFilter === 'suspended') {
                    if (!acc.is_suspended && role !== 'suspendu' && role !== 'vendeur_desactive') return false;
                  } else if (role !== accountRoleFilter) {
                    return false;
                  }
                }
                if (!q) return true;
                return `${acc.prenom || ''} ${acc.nom || ''} ${acc.shop_name || ''} ${acc.email || ''} ${acc.telephone || ''}`
                  .toLowerCase()
                  .includes(q);
              });
              const buyersCount = allAccounts.filter((a) => (a.role || 'acheteur') === 'acheteur').length;
              const sellersCount = allAccounts.filter((a) => a.role === 'vendeur').length;
              const amicalesCount = allAccounts.filter((a) => a.role === 'amicale').length;
              const adminsCount = allAccounts.filter((a) => a.role === 'superadmin').length;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Acheteurs</p>
                      <p className="font-heading font-extrabold text-xl text-slate-900 mt-0.5 tabular-nums">
                        {buyersCount}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Vendeurs</p>
                      <p className="font-heading font-extrabold text-xl text-emerald-600 mt-0.5 tabular-nums">
                        {sellersCount}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">Amicales</p>
                      <p className="font-heading font-extrabold text-xl text-primary mt-0.5 tabular-nums">
                        {amicalesCount}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500">SuperAdmins</p>
                      <p className="font-heading font-extrabold text-xl text-amber-600 mt-0.5 tabular-nums">
                        {adminsCount}
                      </p>
                    </div>
                  </div>

                  <section className="w-full max-w-full min-w-0 bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                    <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={accountSearch}
                          onChange={(e) => setAccountSearch(e.target.value)}
                          placeholder="Nom, boutique, email…"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                        />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={accountRoleFilter}
                          onChange={(e) => setAccountRoleFilter(e.target.value)}
                          aria-label="Filtrer par rôle"
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                        >
                          <option value="all">Tous ({allAccounts.length})</option>
                          <option value="acheteur">Acheteurs ({buyersCount})</option>
                          <option value="vendeur">Vendeurs ({sellersCount})</option>
                          <option value="vendeur_pending">Vendeurs en attente</option>
                          <option value="amicale">Amicales ({amicalesCount})</option>
                          <option value="superadmin">SuperAdmins ({adminsCount})</option>
                          <option value="suspended">Suspendus</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setCreatedTempPwd(null);
                            setShowCreateAccount(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Nouveau compte</span>
                        </button>
                      </div>
                    </div>

                    <div className="w-full max-w-full min-w-0 overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-3 sm:px-5 py-3">Compte</th>
                            <th className="px-3 sm:px-5 py-3 hidden sm:table-cell">Email</th>
                            <th className="px-3 sm:px-5 py-3">Rôle</th>
                            <th className="px-3 sm:px-5 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredAccounts.map((acc) => {
                            const isSA = acc.role === 'superadmin';
                            const displayName =
                              acc.shop_name ||
                              `${acc.prenom || ''} ${acc.nom || ''}`.trim() ||
                              acc.email?.split('@')[0] ||
                              'Utilisateur';
                            const dateStr = acc.created_at
                              ? new Date(acc.created_at).toLocaleDateString('fr-FR', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '—';
                            return (
                              <tr key={acc.id} className="hover:bg-slate-50/70">
                                <td className="px-3 sm:px-5 py-3">
                                  <p className="font-bold text-slate-900 truncate max-w-[140px] sm:max-w-none">
                                    {displayName}
                                  </p>
                                  <p className="text-[11px] text-slate-400 sm:hidden truncate max-w-[135px]">
                                    {acc.email || '—'}
                                  </p>
                                  {acc.telephone && (
                                    <p className="text-[11px] text-slate-500 tabular-nums">
                                      {acc.telephone}
                                    </p>
                                  )}
                                  <p className="text-[10px] text-slate-400 tabular-nums hidden sm:block md:hidden">
                                    {dateStr}
                                  </p>
                                </td>
                                <td className="px-3 sm:px-5 py-3 text-slate-600 hidden sm:table-cell max-w-[200px] truncate">
                                  {acc.email || '—'}
                                </td>
                                <td className="px-3 sm:px-5 py-3">
                                  {isSA ? (
                                    <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border bg-amber-50 text-amber-800 border-amber-200 whitespace-nowrap">
                                      <Lock className="w-2.5 h-2.5 shrink-0" />
                                      SuperAdmin
                                    </span>
                                  ) : (
                                    <select
                                      aria-label={`Changer le rôle de ${displayName}`}
                                      disabled={updatingRoleId === acc.id}
                                      value={String(acc.role || 'acheteur')}
                                      onChange={async (e) => {
                                        const nextRole = e.target.value;
                                        setUpdatingRoleId(acc.id);
                                        try {
                                          await updateUserRoleAdmin(acc.id, nextRole);
                                          notify(
                                            'success',
                                            `Rôle mis à jour : ${getRoleLabel(nextRole)}.`,
                                          );
                                          await loadAll(true);
                                        } catch (err) {
                                          notify(
                                            'error',
                                            err instanceof Error
                                              ? err.message
                                              : 'Impossible de modifier le rôle.',
                                          );
                                        } finally {
                                          setUpdatingRoleId(null);
                                        }
                                      }}
                                      className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-800 disabled:opacity-50 max-w-[140px]"
                                    >
                                      <option value="acheteur">Acheteur</option>
                                      <option value="vendeur">Vendeur</option>
                                      <option value="vendeur_pending">Vendeur en attente</option>
                                      <option value="amicale">Amicale</option>
                                      <option value="vendeur_desactive">Vendeur désactivé</option>
                                      <option value="suspendu">Suspendu</option>
                                    </select>
                                  )}
                                </td>
                                <td className="px-3 sm:px-5 py-3 text-right whitespace-nowrap">
                                  {isSA ? (
                                    <span
                                      title="SuperAdmin protégé (immunité entre pairs)"
                                      className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] sm:text-[11px] font-bold"
                                    >
                                      <Lock className="w-3 h-3 shrink-0" />
                                      <span className="hidden sm:inline">SuperAdmin </span>Protégé
                                    </span>
                                  ) : confirmDeleteAccountId === acc.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await deleteSellerAccount(acc.id);
                                            setConfirmDeleteAccountId(null);
                                            setAllAccounts((prev) =>
                                              prev.filter((item) => item.id !== acc.id),
                                            );
                                            notify('success', 'Compte supprimé.');
                                            await loadAll(true);
                                          } catch (err) {
                                            notify(
                                              'error',
                                              err instanceof Error
                                                ? err.message
                                                : 'Impossible de supprimer ce compte.',
                                            );
                                          }
                                        }}
                                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        Confirmer
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteAccountId(null)}
                                        className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold cursor-pointer"
                                      >
                                        Non
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={resettingPwdId === acc.id}
                                        onClick={async () => {
                                          setResettingPwdId(acc.id);
                                          try {
                                            const res = await adminResetSellerPassword(acc.id);
                                            setTempResetPwd({
                                              email: acc.email || displayName,
                                              password: res.temporaryPassword,
                                            });
                                            notify('success', `Mot de passe réinitialisé pour ${displayName}.`);
                                          } catch (err) {
                                            notify(
                                              'error',
                                              err instanceof Error
                                                ? err.message
                                                : 'Impossible de réinitialiser le mot de passe.',
                                            );
                                          } finally {
                                            setResettingPwdId(null);
                                          }
                                        }}
                                        aria-label={`Réinitialiser le mot de passe de ${displayName}`}
                                        title="Réinitialiser le mot de passe"
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-primary hover:bg-primary-light text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
                                      >
                                        {resettingPwdId === acc.id ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <KeyRound className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteAccountId(acc.id)}
                                        aria-label={`Supprimer le compte ${displayName}`}
                                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Supprimer</span>
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              );
            })()
          ) : tab === 'ranking' ? (
            <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
              {leaderboard.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Aucun classement disponible pour le moment.
                </div>
              ) : (
                <div className="w-full max-w-full min-w-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Rang</th>
                        <th className="px-5 py-3">Boutique</th>
                        <th className="px-5 py-3 text-right hidden sm:table-cell">Livrées</th>
                        <th className="px-5 py-3 text-right hidden md:table-cell">Annul.</th>
                        <th className="px-5 py-3 text-right hidden sm:table-cell">Avis</th>
                        <th className="px-5 py-3 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {leaderboard.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3">
                            <span
                              className={`w-7 h-7 rounded-lg font-extrabold text-xs inline-flex items-center justify-center tabular-nums ${
                                row.rank === 1
                                  ? 'bg-amber-100 text-amber-800'
                                  : row.rank === 2
                                    ? 'bg-slate-200 text-slate-800'
                                    : row.rank === 3
                                      ? 'bg-orange-100 text-orange-800'
                                      : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {row.rank}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <p className="font-bold text-slate-900">
                              {row.shopName}{' '}
                              {row.tier?.icon && (
                                <span className="text-[11px] font-medium text-slate-500">
                                  {row.tier.icon} {row.tier.name}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 sm:hidden tabular-nums">
                              {row.deliveredCount} livr. · {row.activeProducts} art.
                            </p>
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-emerald-700 tabular-nums hidden sm:table-cell">
                            {row.deliveredCount}
                          </td>
                          <td className="px-5 py-3 text-right font-semibold text-rose-600 tabular-nums hidden md:table-cell">
                            {row.cancelledBySellerCount}
                          </td>
                          <td className="px-5 py-3 text-right text-slate-600 tabular-nums hidden sm:table-cell">
                            {row.reviewCount > 0
                              ? `${row.avgRating.toFixed(1)}/5 (${row.reviewCount})`
                              : '—'}
                          </td>
                          <td className="px-5 py-3 text-right font-heading font-extrabold text-sm text-primary tabular-nums">
                            {row.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : tab === 'orders' ? (
            <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Référence ou nom client…"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  aria-label="Filtrer par statut"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="pending">En attente</option>
                  <option value="confirmed">Confirmée</option>
                  <option value="processing">En préparation</option>
                  <option value="shipped">En livraison</option>
                  <option value="delivered">Livrée</option>
                  <option value="cancelled">Annulée</option>
                </select>
              </div>

              <div className="w-full max-w-full min-w-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Commande</th>
                      <th className="px-5 py-3 hidden md:table-cell">Paiement</th>
                      <th className="px-5 py-3 text-right">Montant</th>
                      <th className="px-5 py-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredOrders.slice(0, orderLimit).map((o, idx) => {
                      const id = String(o.id || idx);
                      const badge = getOrderStatusBadge(String(o.status || 'pending'));
                      return (
                        <tr key={id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3">
                            <p className="font-bold text-slate-900">
                              {String(o.reference || `#${id.slice(0, 8)}`)} ·{' '}
                              {String(o.buyer_name || 'Étudiant')}
                            </p>
                            {o.delivery_address ? (
                              <p className="text-[11px] text-slate-500 truncate max-w-[260px]">
                                {String(o.delivery_address)}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-5 py-3 text-slate-600 hidden md:table-cell">
                            {getPaymentMethodLabel(String(o.payment_method || 'cash'))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {Number(o.price ?? o.total_price ?? 0).toLocaleString('fr-FR')} F
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              <select
                                value={String(o.status || 'pending')}
                                aria-label="Changer le statut"
                                onChange={async (e) => {
                                  await updateOrderStatusAdmin(String(o.id), e.target.value);
                                  notify('success', 'Statut commande mis à jour.');
                                  await loadAll(true);
                                }}
                                className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] bg-white"
                              >
                                <option value="pending">En attente</option>
                                <option value="confirmed">Confirmée</option>
                                <option value="processing">En préparation</option>
                                <option value="shipped">En livraison</option>
                                <option value="delivered">Livrée</option>
                                <option value="cancelled">Annulée</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredOrders.length > orderLimit && (
                <div className="p-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setOrderLimit((n) => n + 40)}
                    className="w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    Afficher plus ({filteredOrders.length - orderLimit} restantes)
                  </button>
                </div>
              )}
            </section>
          ) : tab === 'catalog' ? (
            <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Rechercher un article ou rayon…"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                  />
                </div>
              </div>

              <div className="w-full max-w-full min-w-0 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Article</th>
                      <th className="px-5 py-3">Catégorie</th>
                      <th className="px-5 py-3 text-right hidden sm:table-cell">Prix</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredProducts.slice(0, productLimit).map((p) => {
                      const id = String(p.id);
                      const rawImg =
                        (p.image_url ? String(p.image_url) : '') ||
                        (Array.isArray(p.images) && p.images[0] ? String(p.images[0]) : '');
                      const imgSrc = rawImg ? resolveMediaUrl(rawImg) : '/assets/placeholder.webp';
                      const currentCat = String(p.category || '');
                      return (
                        <tr key={id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={imgSrc}
                                alt={String(p.title || 'Article')}
                                loading="lazy"
                                onError={(e) => {
                                  const target = e.currentTarget;
                                  if (!target.dataset.r2fb && rawImg) {
                                    target.dataset.r2fb = '1';
                                    const fb = getFallbackStorageUrl(imgSrc);
                                    if (fb && fb !== imgSrc) {
                                      target.src = fb;
                                      return;
                                    }
                                  }
                                  if (!target.dataset.fb) {
                                    target.dataset.fb = '1';
                                    target.src = '/assets/placeholder.webp';
                                  }
                                }}
                                className="w-11 h-11 rounded-xl object-cover bg-slate-100 border border-slate-200/80 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate max-w-[210px]">
                                  {String(p.title)}
                                </p>
                                <p className="text-[11px] font-bold text-primary sm:hidden tabular-nums">
                                  {Number(p.price || 0).toLocaleString('fr-FR')} F
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <select
                              value={currentCat}
                              disabled={updatingCatProdId === id}
                              aria-label={`Catégorie pour ${String(p.title)}`}
                              onChange={async (e) => {
                                const nextCat = e.target.value;
                                if (!nextCat) return;
                                setUpdatingCatProdId(id);
                                try {
                                  await updateProductCategoryAdmin(id, nextCat);
                                  clearProductsCache();
                                  setProducts((prev) =>
                                    prev.map((item) =>
                                      String(item.id) === id
                                        ? { ...item, category: nextCat }
                                        : item,
                                    ),
                                  );
                                  notify(
                                    'success',
                                    `Catégorie mise à jour : ${getCategoryLabel(nextCat)}.`,
                                  );
                                } catch (err) {
                                  notify(
                                    'error',
                                    err instanceof Error
                                      ? err.message
                                      : 'Impossible de changer la catégorie.',
                                  );
                                } finally {
                                  setUpdatingCatProdId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-primary/40 focus:outline-none focus:border-primary/50 disabled:opacity-50 max-w-[185px]"
                            >
                              {!CATEGORIES.some(
                                (c: { id: string }) => c.id === currentCat,
                              ) && (
                                <option value={currentCat}>
                                  {getCategoryLabel(currentCat)}
                                </option>
                              )}
                              {CATEGORIES.filter((c: { id: string }) => c.id !== 'all').map(
                                (c: { id: string; label: string }) => (
                                  <option key={c.id} value={c.id}>
                                    {c.label}
                                  </option>
                                ),
                              )}
                            </select>
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-primary tabular-nums whitespace-nowrap hidden sm:table-cell">
                            {Number(p.price || 0).toLocaleString('fr-FR')} F
                          </td>
                          <td className="px-5 py-3 text-right">
                            {confirmDeleteProdId === id ? (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteProductAdmin(id);
                                    setConfirmDeleteProdId(null);
                                    notify('success', 'Produit supprimé.');
                                    await loadAll(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                                >
                                  Confirmer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteProdId(null)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold"
                                >
                                  Non
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(id)}
                                className="px-3 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold"
                              >
                                Supprimer
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length > productLimit && (
                <div className="p-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setProductLimit((n) => n + 40)}
                    className="w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                  >
                    Afficher plus ({filteredProducts.length - productLimit} restants)
                  </button>
                </div>
              )}
            </section>
          ) : tab === 'ads' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ads.length === 0 ? (
                <div className="md:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
                  Aucune annonce étudiante payée à modérer.
                </div>
              ) : (
                ads.map((ad) => (
                  <article
                    key={ad.id}
                    className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden flex flex-col"
                  >
                    {ad.image_url && (
                      <div className="aspect-video bg-slate-100 overflow-hidden">
                        <img
                          src={ad.image_url}
                          alt={ad.title || 'Annonce'}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fb) {
                              target.dataset.fb = '1';
                              target.src = '/assets/placeholder.webp';
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-heading font-bold text-sm text-slate-900">
                            {ad.title}
                          </h3>
                          <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {ad.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {ad.prenom} {ad.nom} · {ad.student_email}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {ad.amount} FCFA / {ad.duration_days}j · {ad.payment_operator}
                          {ad.txn_ref ? ` · Réf: ${ad.txn_ref}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        {ad.status === 'a_valider' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePublishAdToCarousel(ad)}
                              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              Publier au carrousel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateAdStatus(ad.id, 'refusee')}
                              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                            >
                              Refuser
                            </button>
                          </>
                        )}
                        {ad.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAdStatus(ad.id, 'archivee')}
                            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                          >
                            Archiver
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          ) : tab === 'carousel' ? (
            <div className="space-y-5">
              <form
                onSubmit={handleAddSlide}
                className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
              >
                <h2 className="font-heading font-bold text-sm text-slate-900">
                  Nouvelle diapositive 16:9
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={slideTitle}
                    onChange={(e) => setSlideTitle(e.target.value)}
                    placeholder="Titre *"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                  />
                  <input
                    value={slideLink}
                    onChange={(e) => setSlideLink(e.target.value)}
                    placeholder="Lien (ex: /student-ad)"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                  />
                </div>
                <input
                  value={slideSubtitle}
                  onChange={(e) => setSlideSubtitle(e.target.value)}
                  placeholder="Sous-titre (optionnel)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 hover:border-primary text-xs font-semibold text-slate-600 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{slideFile ? slideFile.name : 'Choisir une image 16:9'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setSlideFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingSlide}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {savingSlide ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Ajouter</span>
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {slides.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden flex flex-col"
                  >
                    {s.image_url && (
                      <div className="aspect-video bg-slate-100 overflow-hidden">
                        <img
                          src={s.image_url}
                          alt={s.title || 'Slide'}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fb) {
                              target.dataset.fb = '1';
                              target.src = '/assets/placeholder.webp';
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">{s.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {s.subtitle || s.link_url}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleCarouselSlide(s.id, !s.is_active);
                            await loadAll(true);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                            s.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {s.is_active ? 'Active' : 'Inactive'}
                        </button>
                        {confirmDeleteSlideId === s.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCarouselSlide(s.id);
                              setConfirmDeleteSlideId(null);
                              await loadAll(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                          >
                            Confirmer
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlideId(s.id)}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                            aria-label="Supprimer la diapositive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'ambassadors' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                  <p className="text-[11px] font-semibold text-slate-500">En attente</p>
                  <p className="font-heading font-extrabold text-xl sm:text-2xl text-amber-600 mt-0.5 tabular-nums">
                    {ambassadorPending.length}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                  <p className="text-[11px] font-semibold text-slate-500">Ambassadeurs</p>
                  <p className="font-heading font-extrabold text-xl sm:text-2xl text-primary mt-0.5 tabular-nums">
                    {ambassadorsList.length}
                  </p>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                  <p className="text-[11px] font-semibold text-slate-500">Période</p>
                  <input
                    type="month"
                    value={ambassadorMonth}
                    onChange={(e) => setAmbassadorMonth(e.target.value)}
                    aria-label="Mois du suivi ambassadeurs"
                    className="mt-0.5 w-full text-xs font-bold text-slate-900 bg-transparent border border-slate-200 rounded-lg px-2 py-1"
                  />
                </div>
              </div>

              {ambassadorsError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  {ambassadorsError}
                </div>
              )}

              {ambassadorPending.length > 0 && (
                <section className="bg-white rounded-2xl lg:rounded-3xl border border-amber-200 overflow-hidden">
                  <div className="px-4 sm:px-5 py-3 bg-amber-50/70 border-b border-amber-100">
                    <h2 className="font-heading font-bold text-sm text-amber-900">
                      Demandes en attente ({ambassadorPending.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {ambassadorPending.map((req) => {
                      const id = String(req.id || req.user_id || '');
                      const fullName =
                        [req.prenom, req.nom].filter(Boolean).join(' ') ||
                        String(req.shop_name || req.email || 'Étudiant');
                      return (
                        <div
                          key={id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-900 truncate">{fullName}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {String(req.email || '')}
                              {req.telephone ? ` · ${String(req.telephone)}` : ''}
                            </p>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminReviewAmbassador(id, 'approved');
                                  notify('success', `Ambassadeur approuvé : ${fullName}.`);
                                  await loadAll(true);
                                } catch (err) {
                                  notify(
                                    'error',
                                    err instanceof Error ? err.message : 'Erreur approbation.',
                                  );
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              Approuver
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminReviewAmbassador(id, 'rejected');
                                  notify('success', 'Demande refusée.');
                                  await loadAll(true);
                                } catch (err) {
                                  notify(
                                    'error',
                                    err instanceof Error ? err.message : 'Erreur refus.',
                                  );
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                            >
                              Refuser
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="w-full max-w-full min-w-0 bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100">
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    Ambassadeurs actifs ({ambassadorsList.length})
                  </h2>
                </div>
                {ambassadorsList.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Aucun ambassadeur approuvé pour le moment.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {ambassadorsList.map((amb) => {
                      const id = String(amb.id || amb.user_id || '');
                      const fullName =
                        [amb.prenom, amb.nom].filter(Boolean).join(' ') ||
                        String(amb.shop_name || amb.email || 'Ambassadeur');
                      const isPaid = Boolean(amb.is_paid);
                      return (
                        <div
                          key={id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-bold text-sm text-slate-900 truncate flex items-center gap-2">
                              <span>{fullName}</span>
                              {amb.ambassador_code ? (
                                <span className="px-2 py-0.5 rounded bg-primary-light text-primary text-[10px] font-extrabold">
                                  {String(amb.ambassador_code)}
                                </span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {Number(amb.inscrits_count || 0)} inscrits ·{' '}
                              {Number(amb.active_buyers_count || 0)} acheteurs actifs ·{' '}
                              {Number(amb.paid_sellers_count || 0)} vendeurs payants ·{' '}
                              <strong className="text-primary">
                                {Number(amb.points_sargal || 0)} pts Sargal
                              </strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminToggleAmbassadorPayout(id, ambassadorMonth, !isPaid);
                                  notify(
                                    'success',
                                    !isPaid ? 'Récompense marquée versée.' : 'Versement annulé.',
                                  );
                                  await loadAll(true);
                                } catch (err) {
                                  notify(
                                    'error',
                                    err instanceof Error ? err.message : 'Erreur versement.',
                                  );
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                isPaid
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {isPaid ? '✓ Versée' : 'Marquer versée'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminRemoveAmbassador(id);
                                  notify('success', 'Statut ambassadeur retiré.');
                                  await loadAll(true);
                                } catch (err) {
                                  notify(
                                    'error',
                                    err instanceof Error ? err.message : 'Erreur suppression.',
                                  );
                                }
                              }}
                              aria-label={`Retirer ${fullName}`}
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : tab === 'partners' ? (
            <div className="space-y-5">
              <form
                onSubmit={handleAddPartner}
                className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
              >
                <h2 className="font-heading font-bold text-sm text-slate-900">
                  Ajouter un partenaire
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="Nom du partenaire *"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white"
                  />
                  <select
                    value={partnerCategory}
                    onChange={(e) => setPartnerCategory(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="amicale">Amicale</option>
                    <option value="payment">Paiement</option>
                    <option value="local_business">Commerce local</option>
                    <option value="sponsor">Sponsor</option>
                    <option value="autre">Autre</option>
                  </select>
                </div>
                <input
                  value={partnerPerk}
                  onChange={(e) => setPartnerPerk(e.target.value)}
                  placeholder="Avantage / description courte"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 hover:border-primary text-xs font-semibold text-slate-600 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{partnerFile ? partnerFile.name : 'Logo partenaire'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPartnerFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingPartner}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {savingPartner ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Ajouter</span>
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {partners.map((pt) => (
                  <div
                    key={pt.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {pt.logo_url && (
                        <img
                          src={pt.logo_url}
                          alt={pt.name || 'Partenaire'}
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fb) {
                              target.dataset.fb = '1';
                              target.src = '/assets/logo.webp';
                            }
                          }}
                          className="w-11 h-11 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-slate-900 truncate">{pt.name}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {pt.perk || pt.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await togglePartner(pt.id, !pt.is_active);
                          await loadAll(true);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                          pt.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {pt.is_active ? 'Actif' : 'Inactif'}
                      </button>
                      {confirmDeletePartnerId === pt.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deletePartner(pt.id);
                            setConfirmDeletePartnerId(null);
                            await loadAll(true);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                        >
                          Confirmer
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePartnerId(pt.id)}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                          aria-label="Supprimer le partenaire"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'campus' ? (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              {[
                {
                  title: `Logements (${housings.length})`,
                  rows: housings,
                  approveTone: 'bg-teal-600 hover:bg-teal-700',
                  onApprove: (id: string) => moderateHousingAdmin(id, 'available'),
                  onReject: (id: string) => moderateHousingAdmin(id, 'rejected'),
                },
                {
                  title: `Événements (${events.length})`,
                  rows: events,
                  approveTone: 'bg-violet-600 hover:bg-violet-700',
                  onApprove: (id: string) => moderateEventAdmin(id, 'approved'),
                  onReject: (id: string) => moderateEventAdmin(id, 'rejected'),
                },
                {
                  title: `Dons (${donations.length})`,
                  rows: donations,
                  approveTone: 'bg-emerald-600 hover:bg-emerald-700',
                  onApprove: (id: string) => moderateDonationAdmin(id, 'active'),
                  onReject: (id: string) => moderateDonationAdmin(id, 'rejected'),
                },
              ].map((col) => (
                <section
                  key={col.title}
                  className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden"
                >
                  <div className="px-4 py-3.5 border-b border-slate-100">
                    <h2 className="font-heading font-bold text-sm text-slate-900">{col.title}</h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {col.rows.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500">Aucun élément.</p>
                    ) : (
                      col.rows.map((item) => (
                        <div key={String(item.id)} className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {String(item.title || 'Sans titre')}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                              {String(item.status || '')}
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await col.onApprove(String(item.id));
                                await loadAll(true);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-white text-[11px] font-bold ${col.approveTone}`}
                            >
                              Approuver
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await col.onReject(String(item.id));
                                await loadAll(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold"
                            >
                              Refuser
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              ))}
            </div>
          ) : tab === 'broadcast' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {[
                  {
                    label: 'Total appareils abonnés',
                    value: pushSubscribers.total,
                    hint: 'Toutes audiences confondues',
                    icon: BellRing,
                    tone: 'bg-sky-50 text-sky-700',
                  },
                  {
                    label: 'Vendeurs abonnés',
                    value: pushSubscribers.sellers,
                    hint: 'Alertes boutiques & packs',
                    icon: Store,
                    tone: 'bg-emerald-50 text-emerald-700',
                  },
                  {
                    label: 'Acheteurs & visiteurs',
                    value: pushSubscribers.buyers,
                    hint: 'Étudiants UIDT réceptifs',
                    icon: Users,
                    tone: 'bg-violet-50 text-violet-700',
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${kpi.tone}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                      </div>
                      <div>
                        <p className="font-heading font-extrabold text-2xl text-slate-900 tabular-nums">
                          {kpi.value}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">{kpi.hint}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composeur + aperçu live */}
              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
                <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="font-heading font-bold text-base text-slate-900">
                      Nouvelle diffusion push
                    </h2>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        {
                          label: 'Nouveautés',
                          title: '🔥 Nouveaux bons plans sur le campus !',
                          body: 'Découvrez les derniers produits publiés par les étudiants de l’UIDT.',
                          url: '/',
                        },
                        {
                          label: 'Événement',
                          title: '🎉 Nouvel événement campus',
                          body: 'Inscrivez-vous dès maintenant aux prochaines activités des amicales.',
                          url: '/events',
                        },
                        {
                          label: 'Logement',
                          title: '🏠 Places de logement disponibles',
                          body: 'Consultez les nouvelles chambres et colocations vérifiées près de l’UIDT.',
                          url: '/housing',
                        },
                      ].map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => {
                            setPushTitle(tpl.title);
                            setPushBody(tpl.body);
                            setPushUrl(tpl.url);
                            setConfirmingPush(false);
                          }}
                          className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <span className="block text-xs font-bold text-slate-700 mb-1.5">
                        Audience cible
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          {
                            id: 'all' as const,
                            label: 'Tout le monde',
                            count: pushSubscribers.total,
                          },
                          {
                            id: 'sellers' as const,
                            label: 'Vendeurs uniquement',
                            count: pushSubscribers.sellers,
                          },
                          {
                            id: 'buyers' as const,
                            label: 'Acheteurs & visiteurs',
                            count: pushSubscribers.buyers,
                          },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPushAudience(opt.id);
                              setConfirmingPush(false);
                            }}
                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between gap-2 transition-colors ${
                              pushAudience === opt.id
                                ? 'bg-primary text-white border-primary'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums shrink-0 ${
                                pushAudience === opt.id
                                  ? 'bg-white/25 text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {opt.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="admin-push-title"
                          className="text-xs font-bold text-slate-700"
                        >
                          Titre de la notification *
                        </label>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {pushTitle.length}/80
                        </span>
                      </div>
                      <input
                        id="admin-push-title"
                        maxLength={80}
                        value={pushTitle}
                        onChange={(e) => {
                          setPushTitle(e.target.value);
                          setConfirmingPush(false);
                        }}
                        placeholder="Ex: 🔥 Livraison gratuite ce week-end !"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:border-primary/40"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label
                          htmlFor="admin-push-body"
                          className="text-xs font-bold text-slate-700"
                        >
                          Message *
                        </label>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {pushBody.length}/250
                        </span>
                      </div>
                      <textarea
                        id="admin-push-body"
                        rows={3}
                        maxLength={250}
                        value={pushBody}
                        onChange={(e) => {
                          setPushBody(e.target.value);
                          setConfirmingPush(false);
                        }}
                        placeholder="Rédigez un message court, clair et incitatif (5 à 250 caractères)…"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:border-primary/40"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-push-url"
                        className="block text-xs font-bold text-slate-700 mb-1"
                      >
                        Page ouverte au clic
                      </label>
                      <input
                        id="admin-push-url"
                        value={pushUrl}
                        onChange={(e) => setPushUrl(e.target.value)}
                        placeholder="/"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:border-primary/40"
                      />
                      <div className="flex items-center gap-1.5 flex-wrap mt-2">
                        {[
                          { label: 'Accueil', value: '/' },
                          { label: 'Logements', value: '/housing' },
                          { label: 'Événements', value: '/events' },
                          { label: 'Dons', value: '/donations' },
                          { label: 'Annonce 250 F', value: '/student-ad' },
                        ].map((linkOpt) => (
                          <button
                            key={linkOpt.value}
                            type="button"
                            onClick={() => setPushUrl(linkOpt.value)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              pushUrl === linkOpt.value
                                ? 'bg-primary-light text-primary border-blue-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {linkOpt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {confirmingPush ? (
                      <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 space-y-3">
                        <p className="text-xs font-bold text-amber-900">
                          Confirmer l’envoi immédiat à «{' '}
                          {pushAudience === 'sellers'
                            ? `Vendeurs (${pushSubscribers.sellers})`
                            : pushAudience === 'buyers'
                              ? `Acheteurs & visiteurs (${pushSubscribers.buyers})`
                              : `Tout le monde (${pushSubscribers.total})`}{' '}
                          » ?
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            disabled={sendingPush}
                            onClick={async () => {
                              setSendingPush(true);
                              setFeedback(null);
                              try {
                                const res = (await broadcastPushNotification({
                                  title: pushTitle,
                                  body: pushBody,
                                  url: pushUrl || '/',
                                  targetAudience: pushAudience,
                                })) as {
                                  sentCount?: number;
                                  failureCount?: number;
                                  cleanedStaleCount?: number;
                                  broadcast?: PushBroadcastRow;
                                  historyError?: string | null;
                                };
                                setConfirmingPush(false);
                                setPushTitle('');
                                setPushBody('');
                                if (res?.broadcast) {
                                  setPushBroadcasts((prev) => [
                                    res.broadcast as PushBroadcastRow,
                                    ...prev.filter((item) => item.id !== res.broadcast?.id),
                                  ]);
                                }
                                if (res?.historyError) {
                                  setPushHistoryError(res.historyError);
                                }
                                setFeedback({
                                  type: 'success',
                                  text: `Notification diffusée : ${res?.sentCount ?? 0} envoyé(s), ${res?.failureCount ?? 0} échec(s), ${res?.cleanedStaleCount ?? 0} expiré(s) nettoyé(s).`,
                                });
                              } catch (err) {
                                setConfirmingPush(false);
                                setFeedback({
                                  type: 'error',
                                  text:
                                    err instanceof Error
                                      ? err.message
                                      : 'Échec de la diffusion push.',
                                });
                              } finally {
                                setSendingPush(false);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            {sendingPush ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>Confirmer et diffuser</span>
                          </button>
                          <button
                            type="button"
                            disabled={sendingPush}
                            onClick={() => setConfirmingPush(false)}
                            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          if (pushTitle.trim().length < 3 || pushBody.trim().length < 5) {
                            setFeedback({
                              type: 'error',
                              text: 'Veuillez saisir un titre (3–80 car.) et un message (5–250 car.).',
                            });
                            return;
                          }
                          setConfirmingPush(true);
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-blue-700 text-white text-xs font-bold transition-colors w-full sm:w-auto"
                      >
                        <Send className="w-4 h-4" />
                        <span>Diffuser la notification push</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Aperçu mobile temps réel */}
                <aside className="bg-slate-950 text-slate-100 rounded-3xl border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    <span>Aperçu sur téléphone</span>
                  </div>
                  <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-3.5 space-y-1.5 shadow-lg">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="font-bold text-sky-400 uppercase tracking-wide">
                        Campus Market UIDT
                      </span>
                      <span>À l’instant</span>
                    </div>
                    <p className="text-xs font-extrabold text-white break-words">
                      {pushTitle.trim() || 'Titre de votre notification'}
                    </p>
                    <p className="text-[11px] text-slate-300 leading-relaxed break-words">
                      {pushBody.trim() ||
                        'Votre message apparaîtra ici tel qu’il sera reçu par les étudiants.'}
                    </p>
                    <p className="text-[10px] text-slate-500 pt-1 truncate">
                      Cible : {pushUrl.trim() || '/'}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Astuce : un message court avec 1 émoji et un lien précis (`/events`, `/housing`,
                    `/[produit]`) améliore nettement le taux d’ouverture.
                  </p>
                </aside>
              </div>

              {/* Historique des diffusions */}
              <section className="w-full max-w-full min-w-0 bg-white rounded-3xl border border-slate-200/80 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h2 className="font-heading font-bold text-sm text-slate-900">
                      Historique des diffusions ({pushBroadcasts.length})
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      30 dernières campagnes envoyées depuis la console.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={refreshingPush}
                    onClick={async () => {
                      setRefreshingPush(true);
                      try {
                        const rows = await fetchPushBroadcasts({ throwOnError: true });
                        setPushBroadcasts(Array.isArray(rows) ? (rows as PushBroadcastRow[]) : []);
                        setPushHistoryError(null);
                      } catch (err) {
                        setPushHistoryError(
                          err instanceof Error
                            ? err.message
                            : "Impossible d'actualiser l'historique push.",
                        );
                      } finally {
                        setRefreshingPush(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingPush ? 'animate-spin' : ''}`} />
                    <span>Actualiser</span>
                  </button>
                </div>

                {pushHistoryError && (
                  <div className="m-4 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="break-words">{pushHistoryError}</span>
                  </div>
                )}

                {pushBroadcasts.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <BellRing className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">Aucune diffusion enregistrée</p>
                    <p className="text-xs text-slate-500">
                      Vos prochaines notifications push apparaîtront ici avec leurs statistiques.
                    </p>
                  </div>
                ) : (
                  <div className="w-full max-w-full min-w-0 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Notification</th>
                          <th className="px-5 py-3 hidden sm:table-cell">Audience</th>
                          <th className="px-5 py-3">Résultat</th>
                          <th className="px-5 py-3 hidden md:table-cell text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {pushBroadcasts.map((b, idx) => (
                          <tr key={b.id || `bc-${idx}`} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 min-w-[200px] max-w-[360px]">
                              <p className="font-bold text-slate-900 truncate">
                                {b.title || 'Sans titre'}
                              </p>
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                                {b.body || ''}
                              </p>
                            </td>
                            <td className="px-5 py-3 hidden sm:table-cell">
                              <span className="inline-flex px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {b.target_audience === 'sellers'
                                  ? 'Vendeurs'
                                  : b.target_audience === 'buyers'
                                    ? 'Acheteurs'
                                    : 'Tous'}
                              </span>
                            </td>
                            <td className="px-5 py-3 tabular-nums whitespace-nowrap">
                              <span className="font-bold text-emerald-700">
                                {b.sent_count ?? 0} envoyé{(b.sent_count ?? 0) > 1 ? 's' : ''}
                              </span>
                              {(b.failure_count ?? 0) > 0 && (
                                <span className="ml-2 text-rose-600 font-semibold">
                                  {b.failure_count} échec{(b.failure_count ?? 0) > 1 ? 's' : ''}
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3 hidden md:table-cell text-right text-slate-500 whitespace-nowrap tabular-nums">
                              {b.created_at
                                ? new Date(b.created_at).toLocaleString('fr-FR', {
                                    day: '2-digit',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ) : tab === 'reviews' ? (
            (() => {
              const q = reviewSearch.trim().toLowerCase();
              const filteredReviews = q
                ? reviews.filter((r) =>
                    `${r.seller_name || ''} ${r.buyer_name || ''} ${r.comment || ''}`
                      .toLowerCase()
                      .includes(q),
                  )
                : reviews;
              const totalCount = reviews.length;
              const avgScore =
                totalCount > 0
                  ? reviews.reduce((acc, r) => acc + Math.max(1, Math.min(5, Number(r.rating) || 0)), 0) /
                    totalCount
                  : 0;
              const positiveCount = reviews.filter((r) => Number(r.rating) >= 4).length;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Total avis</p>
                      <p className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 mt-1 tabular-nums">
                        {totalCount}
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Note moyenne</p>
                      <p className="font-heading font-extrabold text-xl sm:text-2xl text-amber-600 mt-1 tabular-nums flex items-center gap-1">
                        {totalCount > 0 ? avgScore.toFixed(1) : '—'}
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />
                      </p>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4">
                      <p className="text-[11px] font-semibold text-slate-500">Positifs (4–5★)</p>
                      <p className="font-heading font-extrabold text-xl sm:text-2xl text-emerald-600 mt-1 tabular-nums">
                        {totalCount > 0 ? `${Math.round((positiveCount / totalCount) * 100)}%` : '—'}
                      </p>
                    </div>
                  </div>

                  {reviewsError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                      {reviewsError}
                    </div>
                  )}

                  <section className="w-full max-w-full min-w-0 bg-white rounded-2xl lg:rounded-3xl border border-slate-200/80 overflow-hidden">
                    <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h2 className="font-heading font-bold text-sm text-slate-900">
                        Avis publiés ({filteredReviews.length})
                      </h2>
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          value={reviewSearch}
                          onChange={(e) => setReviewSearch(e.target.value)}
                          placeholder="Boutique, client ou texte…"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:border-primary/40"
                        />
                      </div>
                    </div>

                    {filteredReviews.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        Aucun avis client trouvé.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredReviews.map((rev) => {
                          const score = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 0)));
                          const dateStr = rev.created_at
                            ? new Date(rev.created_at).toLocaleDateString('fr-FR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '';
                          return (
                            <article
                              key={rev.id}
                              className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50/70"
                            >
                              <div className="space-y-1.5 min-w-0 flex-1">
                                <div className="flex items-center flex-wrap gap-2">
                                  <span className="inline-flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                      <Star
                                        key={n}
                                        className={`w-3.5 h-3.5 ${
                                          n <= score
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-slate-200'
                                        }`}
                                      />
                                    ))}
                                  </span>
                                  <span className="text-xs font-bold text-slate-900">
                                    {rev.buyer_name || 'Étudiant'}
                                  </span>
                                  <span className="text-[11px] text-slate-400">→</span>
                                  {rev.seller_id ? (
                                    <Link
                                      href={`/shop/${rev.seller_id}`}
                                      className="text-xs font-bold text-primary hover:underline truncate"
                                    >
                                      {rev.seller_name || 'Boutique'}
                                    </Link>
                                  ) : (
                                    <span className="text-xs font-bold text-slate-700 truncate">
                                      {rev.seller_name || 'Boutique'}
                                    </span>
                                  )}
                                  {dateStr && (
                                    <span className="text-[11px] text-slate-400 tabular-nums">
                                      · {dateStr}
                                    </span>
                                  )}
                                </div>
                                {rev.comment ? (
                                  <p className="text-xs text-slate-700 leading-relaxed break-words">
                                    {rev.comment}
                                  </p>
                                ) : (
                                  <p className="text-[11px] italic text-slate-400">
                                    Note sans commentaire.
                                  </p>
                                )}
                              </div>
                              <div className="shrink-0 flex items-center gap-1.5 self-end sm:self-start">
                                {confirmDeleteReviewId === rev.id ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        try {
                                          await deleteReviewAdmin(rev.id);
                                          setConfirmDeleteReviewId(null);
                                          setReviews((prev) => prev.filter((item) => item.id !== rev.id));
                                          notify('success', 'Avis supprimé.');
                                        } catch (err) {
                                          notify(
                                            'error',
                                            err instanceof Error
                                              ? err.message
                                              : 'Suppression impossible.',
                                          );
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                      Confirmer
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteReviewId(null)}
                                      className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer"
                                    >
                                      Non
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteReviewId(rev.id)}
                                    aria-label="Supprimer cet avis"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span className="sm:hidden">Supprimer</span>
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              );
            })()
          ) : (
            <div className="space-y-5">
              {popupsError && (
                <div className="px-4 py-3 rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-semibold flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p>{popupsError}</p>
                    <p className="text-[11px] opacity-85">
                      En attendant la migration SQL, la pop-up intégrée « Tes produits, en affiches »
                      s’affiche automatiquement sur l’accueil.
                    </p>
                  </div>
                </div>
              )}

              {/* Formulaire création / édition */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingPopup(true);
                  setFeedback(null);
                  try {
                    let finalImg = pImageUrl.trim();
                    if (pImageFile) {
                      finalImg = (await uploadAdminMedia(pImageFile, 'carousel')) as string;
                    }
                    await savePromoPopupAdmin({
                      id: editingPopupId || undefined,
                      eyebrow: pEyebrow,
                      title: pTitle,
                      description: pDesc,
                      bullets: pBullets
                        .split('\n')
                        .map((l) => l.trim())
                        .filter(Boolean),
                      cta_label: pCtaLabel,
                      cta_url: pCtaUrl,
                      secondary_label: pSecondaryLabel,
                      audience: pAudience,
                      priority: Number(pPriority) || 10,
                      starts_at: pStartsAt || null,
                      ends_at: pEndsAt || null,
                      image_url: finalImg,
                      artwork_variant: finalImg ? 'image' : 'poster-fan',
                      is_active: pIsActive,
                    });
                    setEditingPopupId(null);
                    setPTitle('');
                    setPDesc('');
                    setPBullets('');
                    setPImageUrl('');
                    setPImageFile(null);
                    setPStartsAt('');
                    setPEndsAt('');
                    setFeedback({ type: 'success', text: 'Pop-up enregistrée avec succès.' });
                    await loadAll(true);
                  } catch (err) {
                    setFeedback({
                      type: 'error',
                      text: err instanceof Error ? err.message : 'Erreur enregistrement pop-up.',
                    });
                  } finally {
                    setSavingPopup(false);
                  }
                }}
                className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="font-heading font-bold text-base text-slate-900">
                    {editingPopupId ? 'Modifier la pop-up' : 'Créer une pop-up nouveauté'}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPopup({
                        id: editingPopupId || 'preview',
                        slug: 'preview',
                        eyebrow: pEyebrow || 'NOUVEAU SUR CAMPUS MARKET',
                        title: pTitle.trim() || DEFAULT_PROMO_POPUPS[0].title,
                        description: pDesc.trim() || DEFAULT_PROMO_POPUPS[0].description,
                        bullets: pBullets
                          .split('\n')
                          .map((l) => l.trim())
                          .filter(Boolean).length
                          ? pBullets
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean)
                          : DEFAULT_PROMO_POPUPS[0].bullets,
                        cta_label: pCtaLabel.trim() || 'Découvrir',
                        cta_url: pCtaUrl.trim() || '/',
                        secondary_label: pSecondaryLabel.trim() || 'Plus tard',
                        image_url: pImageFile ? URL.createObjectURL(pImageFile) : pImageUrl.trim(),
                        artwork_variant:
                          pImageFile || pImageUrl.trim() ? 'image' : 'poster-fan',
                        audience: pAudience,
                        is_active: true,
                        priority: Number(pPriority) || 10,
                        starts_at: null,
                        ends_at: null,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Aperçu</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Badge supérieur (eyebrow)
                    </label>
                    <input
                      value={pEyebrow}
                      onChange={(e) => setPEyebrow(e.target.value)}
                      placeholder="NOUVEAU SUR CAMPUS MARKET"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
                    <input
                      required
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="Ex: Tes produits, en affiches"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Texte bouton principal
                    </label>
                    <input
                      value={pCtaLabel}
                      onChange={(e) => setPCtaLabel(e.target.value)}
                      placeholder="Créer une affiche"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Lien du bouton
                    </label>
                    <input
                      value={pCtaUrl}
                      onChange={(e) => setPCtaUrl(e.target.value)}
                      placeholder="/seller"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Audience</label>
                    <select
                      value={pAudience}
                      onChange={(e) => setPAudience(e.target.value as PopupAudience)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    >
                      <option value="all">Tout le monde</option>
                      <option value="authenticated">Utilisateurs connectés</option>
                      <option value="sellers">Vendeurs uniquement</option>
                      <option value="buyers">Acheteurs / visiteurs</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Priorité
                      </label>
                      <input
                        type="number"
                        value={pPriority}
                        onChange={(e) => setPPriority(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Bouton secondaire
                      </label>
                      <input
                        value={pSecondaryLabel}
                        onChange={(e) => setPSecondaryLabel(e.target.value)}
                        placeholder="Plus tard"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Début (optionnel)
                    </label>
                    <input
                      type="datetime-local"
                      value={pStartsAt}
                      onChange={(e) => setPStartsAt(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Fin (optionnel)
                    </label>
                    <input
                      type="datetime-local"
                      value={pEndsAt}
                      onChange={(e) => setPEndsAt(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    placeholder="Phrase courte et claire présentant la nouveauté…"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Points clés (1 par ligne, max 5)
                    </label>
                    <textarea
                      rows={3}
                      value={pBullets}
                      onChange={(e) => setPBullets(e.target.value)}
                      placeholder={'6 thèmes créés pour l’UIDT\nPrêt pour ton statut WhatsApp\nQR code direct'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Image gauche (optionnel — sinon éventail d’affiches)
                    </label>
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>{pImageFile ? pImageFile.name : 'Choisir une image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => setPImageFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={pIsActive}
                        onChange={(e) => setPIsActive(e.target.checked)}
                      />
                      <span>Pop-up active dès l’enregistrement</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingPopup}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold disabled:opacity-50"
                  >
                    {savingPopup && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingPopupId ? 'Mettre à jour' : 'Enregistrer la pop-up'}</span>
                  </button>
                  {editingPopupId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPopupId(null);
                        setPTitle('');
                        setPDesc('');
                        setPBullets('');
                        setPImageUrl('');
                        setPImageFile(null);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold"
                    >
                      Annuler
                    </button>
                  )}
                </div>
              </form>

              {/* Liste des pop-ups */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(popups.length > 0 ? popups : DEFAULT_PROMO_POPUPS).map((pp) => {
                  const isFallback = pp.id.startsWith('default-');
                  return (
                    <article
                      key={pp.id}
                      className="bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-heading font-bold text-base text-slate-900">
                            {pp.title}
                          </h3>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              pp.is_active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {isFallback ? 'Intégrée (défaut)' : pp.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{pp.description}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          CTA : <strong>{pp.cta_label}</strong> → {pp.cta_url} · Priorité{' '}
                          {pp.priority}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setPreviewPopup(pp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Prévisualiser</span>
                        </button>
                        {!isFallback && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPopupId(pp.id);
                                setPEyebrow(pp.eyebrow);
                                setPTitle(pp.title);
                                setPDesc(pp.description);
                                setPBullets(pp.bullets.join('\n'));
                                setPCtaLabel(pp.cta_label);
                                setPCtaUrl(pp.cta_url);
                                setPSecondaryLabel(pp.secondary_label);
                                setPAudience(pp.audience);
                                setPPriority(String(pp.priority));
                                setPImageUrl(pp.image_url);
                                setPIsActive(pp.is_active);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Modifier</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await togglePromoPopupAdmin(pp.id, !pp.is_active);
                                await loadAll(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                            >
                              {pp.is_active ? 'Désactiver' : 'Activer'}
                            </button>
                            {confirmDeletePopupId === pp.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deletePromoPopupAdmin(pp.id);
                                  setConfirmDeletePopupId(null);
                                  await loadAll(true);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                              >
                                Confirmer
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePopupId(pp.id)}
                                className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                                aria-label="Supprimer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      {showCreateAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Créer un nouveau compte"
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => !creatingAccount && setShowCreateAccount(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-primary shrink-0" />
                  <span>Nouveau compte utilisateur</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Email <code className="font-mono">@univ-thies.sn</code> obligatoire. Le rôle SuperAdmin reste réservé au SQL Editor.
                </p>
              </div>
              <button
                type="button"
                disabled={creatingAccount}
                onClick={() => setShowCreateAccount(false)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdTempPwd ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-900">
                <p className="font-bold">Compte créé avec succès : {createdTempPwd.email}</p>
                <p>Mot de passe temporaire (à transmettre en privé) :</p>
                <p className="font-mono font-extrabold text-sm bg-white px-3 py-2 rounded-xl border border-emerald-200 select-all">
                  {createdTempPwd.password}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedTempPwd(null);
                    setShowCreateAccount(false);
                  }}
                  className="mt-1 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCreatingAccount(true);
                  try {
                    const res = await adminCreateAccount({
                      role: newAccRole,
                      prenom: newAccPrenom.trim(),
                      nom: newAccNom.trim(),
                      email: newAccEmail.trim().toLowerCase(),
                      telephone: newAccPhone.trim(),
                      password: newAccPassword.trim() || undefined,
                      shopName: newAccRole === 'vendeur' ? newAccShopName.trim() : undefined,
                      shopCategory: newAccRole === 'vendeur' ? newAccShopCategory : undefined,
                      partnerId: newAccRole === 'amicale' ? newAccPartnerId : undefined,
                      pavillon: newAccPavillon.trim() || undefined,
                      chambre: newAccChambre.trim() || undefined,
                    });
                    notify('success', `Compte ${newAccEmail.trim()} créé.`);
                    await loadAll(true);
                    setNewAccPrenom('');
                    setNewAccNom('');
                    setNewAccPhone('');
                    setNewAccPassword('');
                    setNewAccShopName('');
                    setNewAccPartnerId('');
                    setNewAccPavillon('');
                    setNewAccChambre('');
                    if (res?.temporaryPassword) {
                      setCreatedTempPwd({
                        email: newAccEmail.trim().toLowerCase(),
                        password: String(res.temporaryPassword),
                      });
                    } else {
                      setShowCreateAccount(false);
                    }
                    setNewAccEmail('');
                  } catch (err) {
                    notify(
                      'error',
                      err instanceof Error ? err.message : 'Erreur création compte.',
                    );
                  } finally {
                    setCreatingAccount(false);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rôle</label>
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as 'acheteur' | 'vendeur' | 'amicale')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="acheteur">Acheteur (Étudiant)</option>
                    <option value="vendeur">Vendeur (Boutique)</option>
                    <option value="amicale">Amicale / Partenaire</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
                    <input
                      required
                      value={newAccPrenom}
                      onChange={(e) => setNewAccPrenom(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
                    <input
                      required
                      value={newAccNom}
                      onChange={(e) => setNewAccNom(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email UIDT *</label>
                    <input
                      required
                      type="email"
                      placeholder="prenom.nom@univ-thies.sn"
                      value={newAccEmail}
                      onChange={(e) => setNewAccEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Téléphone *</label>
                    <input
                      required
                      placeholder="77XXXXXXX"
                      value={newAccPhone}
                      onChange={(e) => setNewAccPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                {newAccRole === 'vendeur' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nom boutique *</label>
                      <input
                        required
                        value={newAccShopName}
                        onChange={(e) => setNewAccShopName(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Catégorie</label>
                      <select
                        value={newAccShopCategory}
                        onChange={(e) => setNewAccShopCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        {CATEGORIES.filter((c: { id: string }) => c.id !== 'all').map(
                          (c: { id: string; label: string }) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ),
                        )}
                      </select>
                    </div>
                  </div>
                )}

                {newAccRole === 'amicale' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Amicale associée *</label>
                    <select
                      required
                      value={newAccPartnerId}
                      onChange={(e) => setNewAccPartnerId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                    >
                      <option value="">-- Sélectionner une amicale --</option>
                      {partners.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name || pt.id}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Pavillon</label>
                    <input
                      value={newAccPavillon}
                      onChange={(e) => setNewAccPavillon(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Chambre</label>
                    <input
                      value={newAccChambre}
                      onChange={(e) => setNewAccChambre(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mot de passe (laisser vide pour générer automatiquement)
                  </label>
                  <input
                    type="password"
                    value={newAccPassword}
                    onChange={(e) => setNewAccPassword(e.target.value)}
                    placeholder="Min. 8 car., 1 maj., 1 min., 1 chiffre"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={creatingAccount}
                    onClick={() => setShowCreateAccount(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingAccount}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
                  >
                    {creatingAccount && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Créer le compte</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {tempResetPwd && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mot de passe temporaire"
          className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setTempResetPwd(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary shrink-0" />
              <span>Mot de passe temporaire généré</span>
            </h3>
            <p className="text-xs text-slate-600">
              Compte : <strong>{tempResetPwd.email}</strong>
            </p>
            <p className="font-mono font-extrabold text-base bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 select-all text-center">
              {tempResetPwd.password}
            </p>
            <p className="text-[11px] text-slate-500">
              Transmettez ce mot de passe en privé à l’utilisateur. Il ne sera plus affiché après fermeture.
            </p>
            <button
              type="button"
              onClick={() => setTempResetPwd(null)}
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {previewPopup && (
        <PromoPopupModal popup={previewPopup} onDismiss={() => setPreviewPopup(null)} />
      )}

      {promoteSeller && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Changer le pack vendeur"
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => !promotingSeller && setPromoteSeller(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Promouvoir / Activer un pack</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {promoteSeller.shop_name ||
                    `${promoteSeller.prenom || ''} ${promoteSeller.nom || ''}`.trim()}{' '}
                  ({promoteSeller.email})
                </p>
              </div>
              <button
                type="button"
                disabled={promotingSeller}
                onClick={() => setPromoteSeller(null)}
                aria-label="Fermer"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Choisir la formule</p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPromotePlan('starter')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    promotePlan === 'starter'
                      ? 'border-primary bg-primary-light ring-1 ring-primary/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="font-heading font-extrabold text-sm text-slate-900">Pack Pro</p>
                  <p className="text-[11px] font-semibold text-primary mt-0.5">1 000 F / mois</p>
                  <p className="text-[10px] text-slate-500 mt-1">5 articles · 1 promo/mois</p>
                </button>
                <button
                  type="button"
                  onClick={() => setPromotePlan('pro')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    promotePlan === 'pro'
                      ? 'border-amber-400 bg-amber-50 ring-1 ring-amber-300'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="font-heading font-extrabold text-sm text-slate-900">Pack Business</p>
                  <p className="text-[11px] font-semibold text-amber-700 mt-0.5">2 000 F / mois</p>
                  <p className="text-[10px] text-slate-500 mt-1">10 articles · 1 promo/sem.</p>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="promote-duration" className="block text-xs font-bold text-slate-700">
                Durée d’activation
              </label>
              <select
                id="promote-duration"
                value={promoteDays}
                onChange={(e) => setPromoteDays(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value={30}>30 jours (1 mois)</option>
                <option value={60}>60 jours (2 mois)</option>
                <option value={90}>90 jours (3 mois)</option>
                <option value={365}>365 jours (1 an)</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={promotingSeller}
                onClick={() => setPromoteSeller(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={promotingSeller}
                onClick={async () => {
                  setPromotingSeller(true);
                  try {
                    await manuallyActivateSubscription(
                      promoteSeller.id,
                      promotePlan,
                      promoteDays,
                    );
                    notify(
                      'success',
                      `Pack ${promotePlan === 'pro' ? 'Business' : 'Pro'} activé (${promoteDays} j) pour ${
                        promoteSeller.shop_name || promoteSeller.email || 'ce vendeur'
                      }.`,
                    );
                    setPromoteSeller(null);
                    await loadAll(true);
                  } catch (err) {
                    notify(
                      'error',
                      err instanceof Error ? err.message : 'Erreur lors de l’activation du pack.',
                    );
                  } finally {
                    setPromotingSeller(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold disabled:opacity-50 cursor-pointer"
              >
                {promotingSeller && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Activer le pack</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
