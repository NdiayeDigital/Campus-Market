'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  Camera,
  Check,
  Crown,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  Power,
  Save,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { DashboardMobileDrawer } from '@/components/layout/DashboardMobileDrawer';
import { AmbassadorCard } from '@/components/ambassador/AmbassadorCard';
import { SUBSCRIPTION_PLANS } from '@/config/subscription';
import { SUPPORT_CONFIG } from '@/config/support';
import {
  changeSellerPassword,
  getSellerDashboardData,
  getSellerSubscription,
  removeSellerLogo,
  toggleShopStatus,
  updateOrderStatus,
  updateSellerProfile,
  uploadSellerLogo,
} from '@/services/seller-service';
import {
  createProduct,
  deleteProduct,
  getSellerProducts,
  toggleProductStock,
  updateProduct,
} from '@/services/product-management';
import { CATEGORIES, getCategoryLabel } from '@/services/catalog-service';
import { fetchSellerReviews, getSellerRatingStats } from '@/services/review-service';
import { fetchCampusLeaderboard } from '@/services/seller-ranking-service';
import { formatSenegalPhone } from '@/utils/security';
import { getFallbackStorageUrl } from '@/utils/image-compressor';
import {
  getOrderStatusBadge,
  getPaymentMethodLabel,
  isCancelledOrderStatus,
  isDeliveredOrderStatus,
} from '@/utils/order-status';
import {
  PosterGeneratorModal,
  type PosterProductData,
} from '@/components/poster/PosterGeneratorModal';

interface SellerProduct {
  id: string;
  title: string;
  price: number;
  old_price?: number | null;
  stock: number;
  category?: string;
  description?: string;
  image_url?: string | null;
  images?: string[] | null;
  is_active?: boolean;
}

interface SellerOrder {
  id: string;
  reference?: string;
  buyer_name?: string;
  buyer_phone?: string;
  delivery_address?: string;
  payment_method?: string;
  price?: number;
  total_price?: number;
  quantity?: number;
  status?: string;
  created_at?: string;
  product?: {
    title?: string;
    image_url?: string | null;
  } | null;
}

interface DashboardStats {
  totalRevenue: number;
  deliveredCount: number;
  pendingCount: number;
  activeProductsCount: number;
  maxAllowed: number;
}

interface SubscriptionInfo {
  label?: string;
  name?: string;
  status?: string;
  maxProducts?: number;
  isUnlimited?: boolean;
  isSuperAdmin?: boolean;
  plan?: {
    id?: string;
    name?: string;
  };
}

interface PhotoSlot {
  id: string;
  previewUrl: string;
  value: File | string;
  isObjectUrl: boolean;
}

const OFFICIAL_CATEGORIES = CATEGORIES.filter(
  (c: { id: string; label: string }) => c.id !== 'all',
) as Array<{ id: string; label: string }>;

interface SellerReviewRow {
  id: string;
  rating: number;
  comment?: string;
  created_at?: string;
  buyer_name?: string | null;
}

interface SellerLeaderboardRow {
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

export function SellerDashboardClient() {
  const router = useRouter();
  const { user, profile, authLoading, setAuthModalOpen, refreshProfile, signOut } = useApp();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'reviews' | 'ranking' | 'ambassador' | 'add' | 'plans' | 'profile'>('overview');
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [reviews, setReviews] = useState<SellerReviewRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<SellerLeaderboardRow[]>([]);
  const [dashStats, setDashStats] = useState<DashboardStats>({
    totalRevenue: 0,
    deliveredCount: 0,
    pendingCount: 0,
    activeProductsCount: 0,
    maxAllowed: 1,
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'active' | 'delivered' | 'cancelled'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [posterProduct, setPosterProduct] = useState<PosterProductData | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [togglingShop, setTogglingShop] = useState(false);

  // Formulaire ajout / édition produit
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [stockMode, setStockMode] = useState<'unlimited' | 'limited'>('limited');
  const [stock, setStock] = useState('5');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [photoSlots, setPhotoSlots] = useState<PhotoSlot[]>([]);
  const [savingProduct, setSavingProduct] = useState(false);

  // Formulaire profil boutique
  const [shopName, setShopName] = useState('');
  const [shopCategory, setShopCategory] = useState('');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [pavillon, setPavillon] = useState('');
  const [chambre, setChambre] = useState('');
  const [savingShop, setSavingShop] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Mot de passe
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const isSeller = profile?.role === 'vendeur' || profile?.role === 'superadmin';

  useEffect(() => {
    if (profile) {
      setShopName(String(profile.shop_name || ''));
      setShopCategory(String(profile.shop_category || ''));
      setPrenom(String(profile.prenom || ''));
      setNom(String(profile.nom || ''));
      setPavillon(String(profile.pavillon || ''));
      setChambre(String(profile.chambre || ''));
    }
  }, [profile]);

  // Nettoyage des URLs blob locales
  useEffect(() => {
    return () => {
      photoSlots.forEach((slot) => {
        if (slot.isObjectUrl) URL.revokeObjectURL(slot.previewUrl);
      });
    };
  }, [photoSlots]);

  const loadData = useCallback(async () => {
    if (!user?.id || !isSeller) return;
    setLoading(true);
    try {
      const [dash, prods, revs, lb] = await Promise.all([
        getSellerDashboardData(user.id) as Promise<{
          recentOrders?: SellerOrder[];
          totalRevenue?: number;
          deliveredCount?: number;
          pendingCount?: number;
          activeProductsCount?: number;
          maxAllowed?: number;
        } | null>,
        getSellerProducts(user.id),
        fetchSellerReviews(user.id).catch(() => []),
        fetchCampusLeaderboard({ currentSellerId: user.id }).catch(() => []),
      ]);
      const ordersList = Array.isArray(dash?.recentOrders) ? dash.recentOrders : [];
      const prodsList = (Array.isArray(prods) ? prods : []) as SellerProduct[];
      setOrders(ordersList);
      setProducts(prodsList);
      setReviews(Array.isArray(revs) ? (revs as SellerReviewRow[]) : []);
      setLeaderboard(Array.isArray(lb) ? (lb as SellerLeaderboardRow[]) : []);
      setDashStats({
        totalRevenue: Number(dash?.totalRevenue || 0),
        deliveredCount: Number(dash?.deliveredCount || 0),
        pendingCount: Number(dash?.pendingCount || 0),
        activeProductsCount: Number(
          dash?.activeProductsCount ??
            prodsList.filter((p) => p.stock !== 0 && p.is_active !== false).length,
        ),
        maxAllowed: Number(dash?.maxAllowed || 1),
      });
    } catch {
      setFeedback({ type: 'error', text: 'Impossible de charger les données vendeur.' });
    } finally {
      setLoading(false);
    }
  }, [user?.id, isSeller]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const s = String(o.status || 'pending').toLowerCase();
      if (orderFilter === 'pending') return s === 'pending' || s === 'en_attente';
      if (orderFilter === 'active') return s === 'confirmed' || s === 'processing' || s === 'shipped';
      if (orderFilter === 'delivered') return isDeliveredOrderStatus(s);
      if (orderFilter === 'cancelled') return isCancelledOrderStatus(s);
      return true;
    });
  }, [orders, orderFilter]);

  const resetProductForm = () => {
    photoSlots.forEach((slot) => {
      if (slot.isObjectUrl) URL.revokeObjectURL(slot.previewUrl);
    });
    setEditingProductId(null);
    setTitle('');
    setPrice('');
    setOldPrice('');
    setStockMode('limited');
    setStock('5');
    setCategory('');
    setDescription('');
    setPhotoSlots([]);
  };

  const openEditProduct = (product: SellerProduct) => {
    photoSlots.forEach((slot) => {
      if (slot.isObjectUrl) URL.revokeObjectURL(slot.previewUrl);
    });
    setEditingProductId(product.id);
    setTitle(product.title || '');
    setPrice(String(product.price || ''));
    setOldPrice(product.old_price ? String(product.old_price) : '');
    if (product.stock === -1) {
      setStockMode('unlimited');
      setStock('5');
    } else {
      setStockMode('limited');
      setStock(String(product.stock ?? 0));
    }
    setCategory(product.category || '');
    setDescription(product.description || '');
    const existingUrls =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images.filter(Boolean)
        : product.image_url
          ? [product.image_url]
          : [];
    setPhotoSlots(
      existingUrls.slice(0, 3).map((url, idx) => ({
        id: `existing-${idx}-${Date.now()}`,
        previewUrl: url,
        value: url,
        isObjectUrl: false,
      })),
    );
    setFeedback(null);
    setTab('add');
  };

  const handleSelectPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setPhotoSlots((prev) => {
      const remaining = Math.max(0, 3 - prev.length);
      const added: PhotoSlot[] = files.slice(0, remaining).map((file, idx) => ({
        id: `new-${Date.now()}-${idx}`,
        previewUrl: URL.createObjectURL(file),
        value: file,
        isObjectUrl: true,
      }));
      return [...prev, ...added];
    });
    e.target.value = '';
  };

  const handleRemovePhoto = (id: string) => {
    setPhotoSlots((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target?.isObjectUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.id !== id);
    });
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        Chargement de l’espace vendeur...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
        <Store className="w-12 h-12 text-primary mx-auto" />
        <h1 className="font-heading font-bold text-xl text-slate-900">Espace Vendeur</h1>
        <p className="text-sm text-slate-600">
          Connectez-vous avec votre compte vendeur pour gérer votre boutique, vos articles et vos commandes.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
        >
          Se connecter
        </button>
      </div>
    );
  }

  if (!isSeller) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-3">
        <h1 className="font-heading font-bold text-xl text-slate-900">Accès Vendeur requis</h1>
        <p className="text-sm text-slate-600">
          Votre compte actuel ({profile?.role || 'acheteur'}) n’a pas encore le statut vendeur validé.
        </p>
      </div>
    );
  }

  const sub = getSellerSubscription(profile) as SubscriptionInfo | null;
  const isSuperAdmin = profile?.role === 'superadmin' || Boolean(sub?.isSuperAdmin);
  const planDisplayLabel = isSuperAdmin
    ? 'Accès SuperAdmin · Illimité'
    : String(sub?.label || sub?.name || sub?.plan?.name || 'Pack Découverte');
  const isOpen = Boolean(profile?.is_open ?? true);
  const maxProducts = Number(sub?.maxProducts || dashStats.maxAllowed || 1);
  const isUnlimitedPlan = Boolean(
    isSuperAdmin || sub?.isUnlimited || maxProducts >= 999 || maxProducts <= 0,
  );
  const quotaPct = isUnlimitedPlan
    ? 0
    : Math.min(100, Math.round((dashStats.activeProductsCount / maxProducts) * 100));

  const previewPrice = Number(price) || 0;
  const previewOldPrice = Number(oldPrice) || 0;
  const previewDiscount =
    previewOldPrice > previewPrice && previewPrice > 0
      ? Math.round(((previewOldPrice - previewPrice) / previewOldPrice) * 100)
      : 0;

  const handleToggleShop = async () => {
    if (!user?.id) return;
    setTogglingShop(true);
    setFeedback(null);
    try {
      await toggleShopStatus(user.id, !isOpen);
      await refreshProfile();
      setFeedback({
        type: 'success',
        text: !isOpen ? 'Votre boutique est maintenant ouverte.' : 'Votre boutique est en pause.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors du changement de statut.',
      });
    } finally {
      setTogglingShop(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    if (!category) {
      setFeedback({ type: 'error', text: 'Veuillez sélectionner une catégorie.' });
      return;
    }
    const parsedPrice = Number(price);
    if (!parsedPrice || parsedPrice <= 0) {
      setFeedback({ type: 'error', text: 'Veuillez saisir un prix valide.' });
      return;
    }
    const parsedStock = stockMode === 'unlimited' ? -1 : Math.max(0, parseInt(stock, 10) || 0);
    const parsedOldPrice = oldPrice.trim() ? Number(oldPrice) : null;
    const filesPayload = photoSlots.map((s) => s.value);

    setSavingProduct(true);
    setFeedback(null);
    try {
      if (editingProductId) {
        await updateProduct({
          productId: editingProductId,
          sellerId: user.id,
          title: title.trim(),
          price: parsedPrice,
          old_price: parsedOldPrice,
          category,
          stock: parsedStock,
          description: description.trim(),
          imageFiles: filesPayload,
        });
        setFeedback({ type: 'success', text: 'Article mis à jour avec succès.' });
      } else {
        await createProduct({
          sellerId: user.id,
          title: title.trim(),
          price: parsedPrice,
          old_price: parsedOldPrice ?? undefined,
          category,
          stock: parsedStock,
          description: description.trim(),
          imageFiles: filesPayload,
        });
        setFeedback({ type: 'success', text: 'Article publié avec succès.' });
      }
      resetProductForm();
      setTab('products');
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
      });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleOrderTransition = async (
    orderId: string,
    nextStatus: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled',
  ) => {
    setUpdatingOrderId(orderId);
    setFeedback(null);
    try {
      await updateOrderStatus(orderId, nextStatus);
      setFeedback({
        type: 'success',
        text: `Commande passée à « ${getOrderStatusBadge(nextStatus).label} ».`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de mettre à jour la commande.',
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSaveShopProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingShop(true);
    setFeedback(null);
    try {
      await updateSellerProfile({
        sellerId: user.id,
        shopName,
        shopCategory,
        prenom,
        nom,
        pavillon,
        chambre,
      });
      await refreshProfile();
      setFeedback({ type: 'success', text: 'Profil boutique mis à jour.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de mettre à jour la boutique.',
      });
    } finally {
      setSavingShop(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    setUploadingLogo(true);
    setFeedback(null);
    try {
      await uploadSellerLogo({ sellerId: user.id, file });
      await refreshProfile();
      setFeedback({ type: 'success', text: 'Logo boutique mis à jour.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : "Impossible d'envoyer le logo.",
      });
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    if (!user?.id) return;
    setUploadingLogo(true);
    setFeedback(null);
    try {
      await removeSellerLogo(user.id);
      await refreshProfile();
      setFeedback({ type: 'success', text: 'Logo supprimé.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de supprimer le logo.',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPwd(true);
    setFeedback(null);
    try {
      await changeSellerPassword({ newPassword, confirmPassword });
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: 'Mot de passe mis à jour.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de changer le mot de passe.',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  const sellerTabs = [
    { id: 'overview', label: 'Aperçu', icon: Store },
    { id: 'products', label: 'Produits', icon: Package, badge: products.length },
    { id: 'orders', label: 'Commandes', icon: ShoppingBag, badge: orders.length },
    { id: 'reviews', label: 'Avis clients', icon: Star, badge: reviews.length || undefined },
    { id: 'ranking', label: 'Classement', icon: Trophy },
    { id: 'ambassador', label: 'Ambassadeur', icon: Award },
    {
      id: 'add',
      label: editingProductId ? 'Modifier' : 'Publier',
      icon: editingProductId ? Pencil : Plus,
    },
    ...(isSuperAdmin ? [] : [{ id: 'plans', label: 'Abonnement', icon: Crown }]),
    { id: 'profile', label: 'Ma boutique', icon: Settings },
  ];
  const activeSellerTab = sellerTabs.find((t) => t.id === tab) || sellerTabs[0];

  const handleSelectSellerTab = (id: string) => {
    if (id === 'add' && tab !== 'add' && !editingProductId) {
      resetProductForm();
    }
    setTab(id as typeof tab);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-24 lg:py-5 space-y-4 lg:space-y-5 overflow-x-hidden">
      {/* En-tête boutique DESKTOP uniquement (caché sur mobile pour éviter le bloc encombrant) */}
      <section className="hidden lg:flex bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={profile?.avatar_url || '/assets/logo.webp'}
            alt={String(profile?.shop_name || 'Ma boutique')}
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.dataset.r2fb && profile?.avatar_url) {
                target.dataset.r2fb = '1';
                const fb = getFallbackStorageUrl(String(profile.avatar_url));
                if (fb && fb !== String(profile.avatar_url)) {
                  target.src = fb;
                  return;
                }
              }
              if (!target.dataset.fb) {
                target.dataset.fb = '1';
                target.src = '/assets/logo.webp';
              }
            }}
            className={`w-14 h-14 rounded-2xl border border-slate-200 bg-slate-50 shrink-0 ${
              profile?.avatar_url ? 'object-cover' : 'object-contain p-1'
            }`}
          />
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-xl text-slate-900 truncate">
              {profile?.shop_name || 'Ma Boutique'}
            </h1>
            <p className="text-xs text-slate-500">
              Formule : <strong className="text-primary">{planDisplayLabel}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {profile?.role === 'superadmin' && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-800"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Console Admin</span>
            </Link>
          )}
          <Link
            href={`/shop/${user.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Voir ma vitrine</span>
          </Link>
          <button
            type="button"
            disabled={togglingShop}
            onClick={handleToggleShop}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 ${
              isOpen
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>{isOpen ? 'Ouverte' : 'En pause'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              router.replace('/');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </section>

      {/* Barre mobile unifiée avec menu hamburger (gestion du compte isolée dans le tiroir) */}
      <DashboardMobileDrawer
        variant="light"
        triggerBreakpointClass="lg:hidden"
        title={String(profile?.shop_name || 'Ma boutique')}
        subtitle={planDisplayLabel}
        logoUrl={profile?.avatar_url || null}
        HeaderIcon={Store}
        activeId={tab}
        activeLabel={activeSellerTab.label}
        activeBadge={activeSellerTab.badge}
        ActiveIcon={activeSellerTab.icon}
        groups={[
          {
            group: 'Boutique',
            items: sellerTabs,
          },
        ]}
        onSelect={handleSelectSellerTab}
        footerLinks={[
          { href: `/shop/${user.id}`, label: 'Voir ma vitrine', icon: Store },
          ...(profile?.role === 'superadmin'
            ? [{ href: '/admin', label: 'Console Admin', icon: ShieldCheck }]
            : []),
        ]}
        onSignOut={async () => {
          await signOut();
          router.replace('/');
        }}
        rightSlot={
          <button
            type="button"
            disabled={togglingShop}
            onClick={handleToggleShop}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors disabled:opacity-50 ${
              isOpen
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            <span>{isOpen ? 'Ouverte' : 'Pause'}</span>
          </button>
        }
      />

      {/* Onglets desktop */}
      <div className="hidden lg:flex w-full max-w-full min-w-0 gap-2 overflow-x-auto no-scrollbar pb-1">
        {sellerTabs.map((t) => {
          const Icon = t.icon;
          const label = t.badge !== undefined ? `${t.label} (${t.badge})` : t.label;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectSellerTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {feedback.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fermer le message"
            className="opacity-60 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : tab === 'overview' ? (
        <div className="space-y-4">
          {/* Grille KPI compacte & cliquable */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setOrderFilter('delivered');
                setTab('orders');
              }}
              className="text-left bg-white hover:border-emerald-300 active:scale-[0.98] rounded-2xl border border-slate-200/80 p-3 sm:p-4 transition-all cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-slate-500">CA livré</p>
              <p className="font-heading font-extrabold text-lg sm:text-2xl text-slate-900 mt-1 tabular-nums leading-tight">
                {dashStats.totalRevenue.toLocaleString('fr-FR')}{' '}
                <span className="text-[11px] font-semibold text-slate-500">FCFA</span>
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderFilter('pending');
                setTab('orders');
              }}
              className="text-left bg-white hover:border-amber-300 active:scale-[0.98] rounded-2xl border border-slate-200/80 p-3 sm:p-4 transition-all cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-slate-500">En cours</p>
              <p className="font-heading font-extrabold text-lg sm:text-2xl text-amber-600 mt-1 tabular-nums leading-tight">
                {dashStats.pendingCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderFilter('delivered');
                setTab('orders');
              }}
              className="text-left bg-white hover:border-emerald-300 active:scale-[0.98] rounded-2xl border border-slate-200/80 p-3 sm:p-4 transition-all cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-slate-500">Livrées</p>
              <p className="font-heading font-extrabold text-lg sm:text-2xl text-emerald-600 mt-1 tabular-nums leading-tight">
                {dashStats.deliveredCount}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setTab('products')}
              className="text-left bg-white hover:border-primary/40 active:scale-[0.98] rounded-2xl border border-slate-200/80 p-3 sm:p-4 transition-all cursor-pointer"
            >
              <p className="text-[11px] font-semibold text-slate-500">Articles actifs</p>
              <p className="font-heading font-extrabold text-lg sm:text-2xl text-primary mt-1 tabular-nums leading-tight">
                {dashStats.activeProductsCount}
              </p>
            </button>
          </div>

          {/* Barre compacte de quota catalogue (sans bouton redondant avec le FAB mobile) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">Quota d’articles actifs</span>
              <div className="flex items-center gap-2.5">
                <span className="font-bold tabular-nums text-slate-600">
                  {isUnlimitedPlan
                    ? `${dashStats.activeProductsCount} / Illimité`
                    : `${dashStats.activeProductsCount} / ${maxProducts}`}
                </span>
                <button
                  type="button"
                  onClick={() => setTab('products')}
                  className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                >
                  Gérer →
                </button>
              </div>
            </div>
            {!isSuperAdmin && (
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    quotaPct >= 100
                      ? 'bg-rose-500'
                      : quotaPct >= 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            )}
            {!isSuperAdmin &&
              String(profile?.pack_actuel || profile?.subscription_plan || 'decouverte').toLowerCase() !== 'pro' &&
              String(profile?.pack_actuel || profile?.subscription_plan || 'decouverte').toLowerCase() !== 'business' && (
                <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">
                    Besoin de plus d’articles et de promotions ?
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('plans')}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold transition-colors cursor-pointer"
                  >
                    <Crown className="w-3 h-3" />
                    <span>Upgrader</span>
                  </button>
                </div>
              )}
          </div>

          {/* Dernières commandes */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-sm text-slate-900">
                Dernières commandes reçues
              </h2>
              <button
                type="button"
                onClick={() => {
                  setOrderFilter('all');
                  setTab('orders');
                }}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Tout voir →
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="py-5 px-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
                <ShoppingBag className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  Aucune commande reçue pour le moment
                </p>
                <p className="text-[11px] text-slate-500">
                  Vos prochaines commandes étudiantes s’afficheront ici dès validation.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((o) => {
                  const badge = getOrderStatusBadge(o.status);
                  const amount = Number(o.price ?? o.total_price ?? 0);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        setOrderFilter('all');
                        setTab('orders');
                      }}
                      className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 rounded-xl px-1.5 -mx-1.5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {o.product?.title || o.reference || `#${o.id.slice(0, 8)}`}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {o.buyer_name || 'Client'} • {amount.toLocaleString('fr-FR')} FCFA
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Petit historique synthétique des commandes récentes */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-sm text-slate-900">
                Historique récent
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                {orders.length} {orders.length > 1 ? 'commandes' : 'commande'}
              </span>
            </div>
            {orders.length === 0 ? (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-semibold text-slate-500">En attente</p>
                  <p className="font-heading font-extrabold text-sm text-amber-600 tabular-nums mt-0.5">0</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-semibold text-slate-500">Livrées</p>
                  <p className="font-heading font-extrabold text-sm text-emerald-600 tabular-nums mt-0.5">0</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50">
                  <p className="text-[10px] font-semibold text-slate-500">Annulées</p>
                  <p className="font-heading font-extrabold text-sm text-slate-500 tabular-nums mt-0.5">0</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {orders.slice(0, 4).map((o) => {
                  const badge = getOrderStatusBadge(o.status);
                  const dateLabel = o.created_at
                    ? new Date(o.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                      })
                    : '';
                  return (
                    <li
                      key={`hist-${o.id}`}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0 border-slate-100"
                    >
                      <span className="truncate text-slate-700 font-medium">
                        {dateLabel && (
                          <span className="text-slate-400 mr-1.5 tabular-nums">{dateLabel}</span>
                        )}
                        {o.reference || `#${o.id.slice(0, 6)}`} — {badge.label}
                      </span>
                      <span className="shrink-0 font-bold text-slate-900 tabular-nums">
                        {Number(o.price ?? o.total_price ?? 0).toLocaleString('fr-FR')} F
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="space-y-3">
          {products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-3">
              <p className="text-sm text-slate-500">Vous n’avez pas encore publié d’articles.</p>
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setTab('add');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Publier mon premier article</span>
              </button>
            </div>
          ) : (
            products.map((p) => {
              const hasDiscount = Number(p.old_price || 0) > Number(p.price || 0);
              return (
                <article
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={p.image_url || '/assets/placeholder.webp'}
                      alt={p.title}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fb) {
                          target.dataset.fb = '1';
                          target.src = '/assets/placeholder.webp';
                        }
                      }}
                      className="w-14 h-14 rounded-xl object-cover bg-slate-100 border border-slate-200/70 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-heading font-bold text-sm text-slate-900 truncate">
                        {p.title}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap mt-0.5 text-xs">
                        <span className="font-extrabold text-primary tabular-nums">
                          {Number(p.price).toLocaleString('fr-FR')} FCFA
                        </span>
                        {hasDiscount && (
                          <span className="text-slate-400 line-through tabular-nums">
                            {Number(p.old_price).toLocaleString('fr-FR')} F
                          </span>
                        )}
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-600">
                          {getCategoryLabel(p.category || '')}
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold mt-0.5">
                        {p.stock === 0 ? (
                          <span className="text-rose-600">Rupture de stock</span>
                        ) : p.stock === -1 ? (
                          <span className="text-emerald-600">Stock illimité</span>
                        ) : (
                          <span className="text-slate-600">Stock : {p.stock}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setPosterProduct({
                          id: p.id,
                          title: p.title,
                          price: p.price,
                          old_price: p.old_price,
                          category: p.category,
                          image_url: p.image_url,
                          images: p.images,
                          shop_name: String(profile?.shop_name || ''),
                          seller_name: [profile?.prenom, profile?.nom].filter(Boolean).join(' '),
                          pavillon: profile?.pavillon ? String(profile.pavillon) : null,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-800"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Affiche</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleProductStock(p.id, p.stock);
                        await loadData();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {p.stock === 0 ? 'Réactiver' : 'Rupture'}
                    </button>
                    {confirmDeleteId === p.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteProduct(p.id);
                            setConfirmDeleteId(null);
                            setFeedback({ type: 'success', text: 'Article supprimé.' });
                            await loadData();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold"
                        >
                          Non
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                        aria-label="Supprimer l'article"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: `Toutes (${orders.length})` },
              { id: 'pending', label: 'En attente' },
              { id: 'active', label: 'En cours' },
              { id: 'delivered', label: 'Livrées' },
              { id: 'cancelled', label: 'Annulées' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOrderFilter(item.id as typeof orderFilter)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  orderFilter === item.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-500">
              Aucune commande dans ce filtre.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((o) => {
                const badge = getOrderStatusBadge(o.status);
                const status = String(o.status || 'pending').toLowerCase();
                const amount = Number(o.price ?? o.total_price ?? 0);
                const cleanPhone = formatSenegalPhone(o.buyer_phone || '');
                const busy = updatingOrderId === o.id;
                return (
                  <article
                    key={o.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-heading font-bold text-sm text-slate-900">
                          {o.product?.title || o.reference || `#${o.id.slice(0, 8)}`}
                          {o.quantity ? ` × ${o.quantity}` : ''}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Client : <strong>{o.buyer_name || 'Étudiant'}</strong>
                          {o.reference ? ` • ${o.reference}` : ''}
                        </p>
                        {o.delivery_address && (
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                            <span>{o.delivery_address}</span>
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <p className="font-heading font-extrabold text-sm text-slate-900 mt-1 tabular-nums">
                          {amount.toLocaleString('fr-FR')} FCFA
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {getPaymentMethodLabel(o.payment_method)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        {cleanPhone && (
                          <>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                            >
                              <Phone className="w-3 h-3 text-emerald-600" />
                              Appeler
                            </a>
                            <a
                              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Bonjour ${o.buyer_name || ''}, concernant votre commande ${o.reference || ''} sur Campus Market UIDT.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 border border-emerald-200"
                            >
                              <MessageCircle className="w-3 h-3" />
                              WhatsApp
                            </a>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(status === 'pending' || status === 'en_attente') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOrderTransition(o.id, 'confirmed')}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            Confirmer
                          </button>
                        )}
                        {status === 'confirmed' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOrderTransition(o.id, 'processing')}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            En préparation
                          </button>
                        )}
                        {(status === 'confirmed' || status === 'processing') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOrderTransition(o.id, 'shipped')}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            En livraison
                          </button>
                        )}
                        {!isDeliveredOrderStatus(status) && !isCancelledOrderStatus(status) && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleOrderTransition(o.id, 'delivered')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                            >
                              Livrée
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleOrderTransition(o.id, 'cancelled')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold disabled:opacity-50"
                            >
                              Annuler
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'add' ? (
        <form
          onSubmit={handleSaveProduct}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4 max-w-2xl"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading font-extrabold text-base text-slate-900">
              {editingProductId ? 'Modifier l’article' : 'Nouvel article'}
            </h2>
            {editingProductId && (
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setTab('products');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Annuler la modification
              </button>
            )}
          </div>

          {/* Photos (jusqu'à 3) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Photos de l’article ({photoSlots.length}/3)
            </label>
            <div className="flex flex-wrap gap-3">
              {photoSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="relative w-24 h-24 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50"
                >
                  <img
                    src={slot.previewUrl}
                    alt="Aperçu"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(slot.id)}
                    aria-label="Retirer cette photo"
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 text-white flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {photoSlots.length < 3 && (
                <label className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 hover:border-primary hover:bg-blue-50/40 flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-primary cursor-pointer transition-colors">
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-[10px] font-bold">Ajouter</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleSelectPhotos}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Compression automatique et stockage sécurisé (Cloudflare R2).
            </p>
          </div>

          <div>
            <label htmlFor="seller-prod-title" className="block text-xs font-bold text-slate-700 mb-1">
              Titre de l’article *
            </label>
            <input
              id="seller-prod-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Burger Maison, AirPods Pro..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="seller-prod-price" className="block text-xs font-bold text-slate-700 mb-1">
                Prix actuel (FCFA) *
              </label>
              <input
                id="seller-prod-price"
                required
                type="number"
                min={50}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex: 2500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
              />
            </div>
            <div>
              <label htmlFor="seller-prod-old-price" className="block text-xs font-bold text-slate-700 mb-1">
                Ancien prix barré (optionnel)
              </label>
              <input
                id="seller-prod-old-price"
                type="number"
                min={50}
                value={oldPrice}
                onChange={(e) => setOldPrice(e.target.value)}
                placeholder="Ex: 3500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
              />
              {previewDiscount > 0 && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-rose-700 text-white text-[10px] font-bold tabular-nums">
                  Aperçu badge : -{previewDiscount}%
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="seller-prod-cat" className="block text-xs font-bold text-slate-700 mb-1">
                Catégorie *
              </label>
              <select
                id="seller-prod-cat"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
              >
                <option value="">-- Choisir une catégorie --</option>
                {OFFICIAL_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Stock</label>
              <div className="flex gap-2">
                <select
                  value={stockMode}
                  onChange={(e) => setStockMode(e.target.value as 'unlimited' | 'limited')}
                  aria-label="Type de stock"
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="limited">Quantité</option>
                  <option value="unlimited">Illimité</option>
                </select>
                {stockMode === 'limited' && (
                  <input
                    required
                    type="number"
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    aria-label="Quantité en stock"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                )}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="seller-prod-desc" className="block text-xs font-bold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              id="seller-prod-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="État, taille, ingrédients, conditions de livraison..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <button
            type="submit"
            disabled={savingProduct}
            className="px-5 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"
          >
            {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{editingProductId ? 'Enregistrer les modifications' : 'Publier l’article'}</span>
          </button>
        </form>
      ) : tab === 'plans' ? (
        (() => {
          const rawPlan = String(
            profile?.pack_actuel || profile?.subscription_plan || 'decouverte',
          ).toLowerCase();
          const currentPlanKey =
            rawPlan === 'business' || rawPlan === 'pro'
              ? 'pro'
              : rawPlan === 'starter'
                ? 'starter'
                : 'decouverte';

          const orderedPlans = [
            SUBSCRIPTION_PLANS.decouverte,
            SUBSCRIPTION_PLANS.starter,
            SUBSCRIPTION_PLANS.pro,
          ] as Array<{
            id: string;
            name: string;
            priceDisplay: string;
            period: string;
            description: string;
            features: string[];
            paymentLink: string | null;
            badge: string;
          }>;

          return (
            <div className="space-y-4 min-w-0 max-w-full">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1 min-w-0">
                <h2 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <span>Changer de formule</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Paiement sécurisé via <strong>Wave</strong> ou <strong>Orange Money</strong> (SasPay). Activation immédiate après validation.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {orderedPlans.map((plan) => {
                  const isCurrent = plan.id === currentPlanKey;
                  const isPopular = plan.id === 'starter';
                  const isBusiness = plan.id === 'pro';
                  return (
                    <div
                      key={plan.id}
                      className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 bg-white ${
                        isBusiness
                          ? 'border-amber-300 ring-1 ring-amber-200'
                          : isPopular
                            ? 'border-primary/50 ring-1 ring-primary/15'
                            : 'border-slate-200/80'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isBusiness
                                ? 'bg-amber-400 text-slate-950'
                                : isPopular
                                  ? 'bg-primary text-white'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {plan.badge}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-bold text-emerald-600">
                              ✓ Formule actuelle
                            </span>
                          )}
                        </div>

                        <div>
                          <h3 className="font-heading font-extrabold text-base text-slate-900">
                            {plan.name}
                          </h3>
                          <p className="font-heading font-extrabold text-xl text-slate-900 mt-1 tabular-nums">
                            {plan.priceDisplay}
                            {plan.paymentLink && (
                              <span className="text-xs font-semibold text-slate-500">
                                {' '}
                                / {plan.period}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            {plan.description}
                          </p>
                        </div>

                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {plan.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {isCurrent ? (
                        <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold text-center">
                          Actif sur votre boutique
                        </div>
                      ) : plan.paymentLink ? (
                        <a
                          href={plan.paymentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-extrabold transition-colors ${
                            isBusiness
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-primary hover:bg-primary-hover text-white'
                          }`}
                        >
                          <span>Passer au {plan.name}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <div className="w-full py-2.5 rounded-xl bg-slate-50 text-slate-500 text-xs font-semibold text-center">
                          Formule gratuite incluse
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  Paiement déjà effectué ou besoin d’aide pour activer votre pack ?
                </span>
                <a
                  href={`https://wa.me/${SUPPORT_CONFIG.phoneRaw}?text=${encodeURIComponent(
                    `Bonjour Campus Market ! Je souhaite mettre à niveau ma boutique (${profile?.shop_name || user.email}).`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Support WhatsApp</span>
                </a>
              </div>
            </div>
          );
        })()
      ) : tab === 'reviews' ? (
        (() => {
          const stats = getSellerRatingStats(reviews) as {
            avgRating: number;
            totalReviews: number;
            distribution: Record<number, number>;
            recommendationRate: number;
          };
          return (
            <div className="space-y-4 min-w-0 max-w-full">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-heading font-extrabold text-3xl text-slate-900 tabular-nums">
                      {stats.totalReviews > 0 ? stats.avgRating.toFixed(1) : '—'}
                    </span>
                    <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
                  </div>
                  <div className="text-xs text-slate-500">
                    <p className="font-bold text-slate-700">
                      {stats.totalReviews} {stats.totalReviews > 1 ? 'avis reçus' : 'avis reçu'}
                    </p>
                    {stats.totalReviews > 0 && (
                      <p className="text-emerald-600 font-semibold">
                        {stats.recommendationRate}% recommandent
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = stats.distribution[star as 1 | 2 | 3 | 4 | 5] || 0;
                    const pct =
                      stats.totalReviews > 0 ? Math.round((count / stats.totalReviews) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-7 font-bold text-slate-600 tabular-nums shrink-0">
                          {star}★
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-7 text-right text-slate-500 tabular-nums shrink-0">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100">
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    Retours de vos clients
                  </h2>
                </div>
                {reviews.length === 0 ? (
                  <div className="p-8 text-center space-y-1.5">
                    <Star className="w-6 h-6 text-slate-300 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700">
                      Aucun avis client pour le moment
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Les évaluations laissées après livraison de vos commandes apparaîtront ici.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {reviews.map((rev) => {
                      const score = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 0)));
                      const dateStr = rev.created_at
                        ? new Date(rev.created_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '';
                      return (
                        <article key={rev.id} className="p-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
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
                            </div>
                            {dateStr && (
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                {dateStr}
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
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : tab === 'ranking' ? (
        (() => {
          const myRank = leaderboard.find((r) => r.id === user.id) || null;
          return (
            <div className="space-y-4 min-w-0 max-w-full">
              {/* Ma position personnelle */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-slate-500">Votre classement campus</p>
                    <p className="font-heading font-extrabold text-xl text-slate-900 tabular-nums">
                      {myRank
                        ? `#${myRank.rank} sur ${leaderboard.length} boutiques`
                        : 'Non classé pour le moment'}
                    </p>
                    {myRank && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {myRank.tier?.icon ? `${myRank.tier.icon} ` : ''}
                        {myRank.tier?.name || 'Vendeur'} · {myRank.deliveredCount} livrée(s) ·{' '}
                        {myRank.activeProducts} article(s)
                      </p>
                    )}
                  </div>
                </div>
                {myRank && (
                  <div className="px-4 py-2 rounded-2xl bg-primary-light border border-blue-200 text-center shrink-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                      Score
                    </p>
                    <p className="font-heading font-extrabold text-xl text-primary tabular-nums">
                      {myRank.points} pts
                    </p>
                  </div>
                )}
              </div>

              {/* Explication barème */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200/80 px-4 py-3 text-[11px] text-slate-600 leading-snug">
                Le classement récompense les <strong>commandes livrées</strong>, les{' '}
                <strong>avis positifs</strong> et les <strong>articles actifs</strong>, et pénalise
                les annulations vendeur.
              </div>

              {/* Tableau du classement */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="font-heading font-bold text-sm text-slate-900">
                    Classement des vendeurs UIDT
                  </h2>
                  <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                    {leaderboard.length} boutiques
                  </span>
                </div>
                {leaderboard.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Classement indisponible pour le moment.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {leaderboard.map((row) => {
                      const isMe = row.id === user.id;
                      return (
                        <div
                          key={row.id}
                          className={`px-3.5 sm:px-5 py-3 flex items-center justify-between gap-3 ${
                            isMe ? 'bg-primary-light/60' : 'hover:bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg font-extrabold text-xs inline-flex items-center justify-center shrink-0 tabular-nums ${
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
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                <span className="truncate">{row.shopName}</span>
                                {isMe && (
                                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-primary text-white text-[9px] font-extrabold">
                                    Vous
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums truncate">
                                {row.tier?.icon ? `${row.tier.icon} ` : ''}
                                {row.deliveredCount} livr. · {row.activeProducts} art.
                                {row.reviewCount > 0 ? ` · ${row.avgRating.toFixed(1)}★` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="font-heading font-extrabold text-sm text-primary tabular-nums shrink-0">
                            {row.points} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : tab === 'ambassador' ? (
        <div className="space-y-4 min-w-0 max-w-2xl">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1">
            <h2 className="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" />
              <span>Programme Ambassadeurs</span>
            </h2>
            <p className="text-xs text-slate-500">
              Partagez votre lien de parrainage sur le campus pour cumuler des points Sargal chaque mois.
            </p>
          </div>
          <AmbassadorCard profile={profile} onProfileUpdated={refreshProfile} />
        </div>
      ) : (
        <div className="space-y-5 max-w-2xl min-w-0 w-full">
          {/* Logo boutique */}
          <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
            <div className="flex items-center gap-4">
              <img
                src={profile?.avatar_url || '/assets/logo.webp'}
                alt="Logo boutique"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.r2fb && profile?.avatar_url) {
                    target.dataset.r2fb = '1';
                    const fb = getFallbackStorageUrl(String(profile.avatar_url));
                    if (fb && fb !== String(profile.avatar_url)) {
                      target.src = fb;
                      return;
                    }
                  }
                  if (!target.dataset.fb) {
                    target.dataset.fb = '1';
                    target.src = '/assets/logo.webp';
                  }
                }}
                className={`w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 shrink-0 ${
                  profile?.avatar_url ? 'object-cover' : 'object-contain p-1.5'
                }`}
              />
              <div>
                <h2 className="font-heading font-bold text-sm text-slate-900">Logo de la boutique</h2>
                <p className="text-xs text-slate-500">Affiché sur votre vitrine et vos articles.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer">
                {uploadingLogo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                <span>Changer</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadLogo}
                  disabled={uploadingLogo}
                  className="sr-only"
                />
              </label>
              {profile?.avatar_url && (
                <button
                  type="button"
                  disabled={uploadingLogo}
                  onClick={handleRemoveLogo}
                  className="px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                >
                  Retirer
                </button>
              )}
            </div>
          </section>

          {/* Informations boutique */}
          <form
            onSubmit={handleSaveShopProfile}
            className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
          >
            <h2 className="font-heading font-extrabold text-base text-slate-900">
              Informations de la boutique
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nom de la boutique</label>
                <input
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Catégorie principale</label>
                <select
                  value={shopCategory}
                  onChange={(e) => setShopCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">-- Choisir --</option>
                  {OFFICIAL_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Prénom</label>
                <input
                  required
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nom</label>
                <input
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pavillon</label>
                <input
                  value={pavillon}
                  onChange={(e) => setPavillon(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chambre</label>
                <input
                  value={chambre}
                  onChange={(e) => setChambre(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={savingShop}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold disabled:opacity-50"
            >
              {savingShop ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Enregistrer la boutique</span>
            </button>
          </form>

          {/* Mot de passe */}
          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-slate-700" />
              <h2 className="font-heading font-extrabold text-base text-slate-900">
                Changer mon mot de passe
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nouveau mot de passe (min. 8 car.)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmer le mot de passe"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingPwd}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50"
            >
              {savingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Mettre à jour le mot de passe</span>
            </button>
          </form>

          {/* Carte Service client & Support WhatsApp bien visible */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h3 className="font-heading font-extrabold text-sm text-emerald-950">
                  Service client Campus Market
                </h3>
                <p className="text-xs text-emerald-800 leading-snug">
                  Un souci avec une commande, votre boutique ou un abonnement ? Notre équipe vous répond directement sur WhatsApp ({SUPPORT_CONFIG.phoneDisplay}).
                </p>
              </div>
            </div>
            <a
              href={`https://wa.me/${SUPPORT_CONFIG.phoneRaw}?text=${encodeURIComponent(
                `Bonjour le service client Campus Market ! Je contacte le support pour ma boutique (${profile?.shop_name || user.email}).`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-extrabold shadow-xs transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contacter le support</span>
            </a>
          </div>
        </div>
      )}

      <PosterGeneratorModal
        open={Boolean(posterProduct)}
        product={posterProduct}
        onClose={() => setPosterProduct(null)}
      />
    </div>
  );
}
