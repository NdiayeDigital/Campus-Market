'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Check,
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
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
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
import { formatSenegalPhone } from '@/utils/security';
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

export function SellerDashboardClient() {
  const router = useRouter();
  const { user, profile, authLoading, setAuthModalOpen, refreshProfile, signOut } = useApp();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'add' | 'profile'>('overview');
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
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
      const [dash, prods] = await Promise.all([
        getSellerDashboardData(user.id) as Promise<{
          recentOrders?: SellerOrder[];
          totalRevenue?: number;
          deliveredCount?: number;
          pendingCount?: number;
          activeProductsCount?: number;
          maxAllowed?: number;
        } | null>,
        getSellerProducts(user.id),
      ]);
      const ordersList = Array.isArray(dash?.recentOrders) ? dash.recentOrders : [];
      const prodsList = (Array.isArray(prods) ? prods : []) as SellerProduct[];
      setOrders(ordersList);
      setProducts(prodsList);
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

  if (authLoading || (user && !profile)) {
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
  const isOpen = Boolean(profile?.is_open ?? true);
  const maxProducts = Number(sub?.maxProducts || dashStats.maxAllowed || 1);
  const isUnlimitedPlan = Boolean(sub?.isUnlimited || maxProducts >= 999 || maxProducts <= 0);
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

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 space-y-5 overflow-x-hidden">
      {/* En-tête boutique */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src={profile?.avatar_url || '/assets/logo.webp'}
            alt={String(profile?.shop_name || 'Ma boutique')}
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.dataset.fb) {
                target.dataset.fb = '1';
                target.src = '/assets/logo.webp';
              }
            }}
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-slate-200 bg-slate-50 shrink-0 ${
              profile?.avatar_url ? 'object-cover' : 'object-contain p-1'
            }`}
          />
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-xl text-slate-900 truncate">
              {profile?.shop_name || 'Ma Boutique'}
            </h1>
            <p className="text-xs text-slate-500">
              Formule : <strong className="text-primary">{sub?.label || sub?.name || 'Pack Découverte'}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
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

      {/* Onglets */}
      <div className="w-full max-w-full min-w-0 flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'overview', label: 'Aperçu', icon: Store },
          { id: 'products', label: `Produits (${products.length})`, icon: Package },
          { id: 'orders', label: `Commandes (${orders.length})`, icon: ShoppingBag },
          {
            id: 'add',
            label: editingProductId ? 'Modifier' : 'Publier',
            icon: editingProductId ? Pencil : Plus,
          },
          { id: 'profile', label: 'Ma boutique', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'add' && tab !== 'add' && !editingProductId) {
                  resetProductForm();
                }
                setTab(t.id as typeof tab);
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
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
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <p className="text-xs text-slate-500">CA livré</p>
              <p className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900 mt-1 tabular-nums">
                {dashStats.totalRevenue.toLocaleString('fr-FR')}{' '}
                <span className="text-xs font-semibold text-slate-500">FCFA</span>
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <p className="text-xs text-slate-500">En cours</p>
              <p className="font-heading font-extrabold text-xl sm:text-2xl text-amber-600 mt-1 tabular-nums">
                {dashStats.pendingCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <p className="text-xs text-slate-500">Livrées</p>
              <p className="font-heading font-extrabold text-xl sm:text-2xl text-emerald-600 mt-1 tabular-nums">
                {dashStats.deliveredCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <p className="text-xs text-slate-500">Articles actifs</p>
              <p className="font-heading font-extrabold text-xl sm:text-2xl text-primary mt-1 tabular-nums">
                {dashStats.activeProductsCount}
              </p>
            </div>
          </div>

          {/* Barre de quota catalogue */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">Quota d’articles actifs</span>
              <span className="font-bold tabular-nums text-slate-600">
                {isUnlimitedPlan
                  ? `${dashStats.activeProductsCount} / Illimité`
                  : `${dashStats.activeProductsCount} / ${maxProducts}`}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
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
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  resetProductForm();
                  setTab('add');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publier un article</span>
              </button>
            </div>
          </div>

          {/* Dernières commandes */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-sm text-slate-900">
                Dernières commandes reçues
              </h2>
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="text-xs font-bold text-primary hover:underline"
              >
                Tout voir →
              </button>
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-500">Aucune commande reçue pour le moment.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 5).map((o) => {
                  const badge = getOrderStatusBadge(o.status);
                  const amount = Number(o.price ?? o.total_price ?? 0);
                  return (
                    <div key={o.id} className="py-2.5 flex items-center justify-between gap-3">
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
                    </div>
                  );
                })}
              </div>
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
      ) : (
        <div className="space-y-5 max-w-2xl">
          {/* Logo boutique */}
          <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={profile?.avatar_url || '/assets/logo.webp'}
                alt="Logo boutique"
                className={`w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 ${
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
