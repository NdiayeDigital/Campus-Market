'use client';

import { useEffect, useState, useCallback } from 'react';
import { Store, Package, ShoppingBag, Plus, Trash2, Loader2, Power } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  getSellerDashboardData,
  getSellerSubscription,
  toggleShopStatus,
  updateOrderStatus,
} from '@/services/seller-service';
import {
  createProduct,
  deleteProduct,
  getSellerProducts,
  toggleProductStock,
} from '@/services/product-management';
import { CATEGORIES } from '@/services/catalog-service';

interface SellerProduct {
  id: string;
  title: string;
  price: number;
  stock: number;
  category?: string;
  image_url?: string | null;
}

interface SellerOrder {
  id: string;
  reference?: string;
  buyer_name?: string;
  buyer_phone?: string;
  delivery_address?: string;
  total_price?: number;
  status?: string;
}

export function SellerDashboardClient() {
  const { user, profile, authLoading, setAuthModalOpen, refreshProfile } = useApp();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'add'>('overview');
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Formulaire ajout produit
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('5');
  const [category, setCategory] = useState('fast-food');
  const [description, setDescription] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);

  const isSeller = profile?.role === 'vendeur' || profile?.role === 'superadmin';

  const loadData = useCallback(async () => {
    if (!user?.id || !isSeller) return;
    setLoading(true);
    try {
      const [dash, prods] = await Promise.all([
        getSellerDashboardData(user.id) as Promise<{ orders?: SellerOrder[] } | null>,
        getSellerProducts(user.id),
      ]);
      setOrders(Array.isArray(dash?.orders) ? dash.orders : []);
      setProducts(Array.isArray(prods) ? prods : []);
    } catch {
      setFeedback('Impossible de charger les données vendeur.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, isSeller]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const sub = getSellerSubscription(profile) as { label?: string } | null;
  const isOpen = Boolean(profile?.is_open ?? true);

  const handleToggleShop = async () => {
    if (!user?.id) return;
    await toggleShopStatus(user.id, !isOpen);
    await refreshProfile();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingProduct(true);
    setFeedback('');
    try {
      await createProduct({
        sellerId: user.id,
        title: title.trim(),
        price: Number(price),
        stock: Number(stock) || 1,
        category,
      });
      setTitle('');
      setPrice('');
      setDescription('');
      setTab('products');
      await loadData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading font-extrabold text-xl text-slate-900">
            {profile?.shop_name || 'Ma Boutique'}
          </h1>
          <p className="text-xs text-slate-500">
            Formule : <strong className="text-primary">{sub?.label || 'Pack Découverte'}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleShop}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            isOpen
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-slate-100 text-slate-600 border border-slate-200'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{isOpen ? 'Boutique Ouverte' : 'Boutique Fermée'}</span>
        </button>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Aperçu', icon: Store },
          { id: 'products', label: `Produits (${products.length})`, icon: Package },
          { id: 'orders', label: `Commandes (${orders.length})`, icon: ShoppingBag },
          { id: 'add', label: 'Ajouter un article', icon: Plus },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-primary text-white'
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
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : tab === 'overview' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">Articles publiés</p>
            <p className="font-heading font-extrabold text-2xl text-slate-900 mt-1">
              {products.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">Commandes reçues</p>
            <p className="font-heading font-extrabold text-2xl text-primary mt-1">
              {orders.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4 col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-500">Statut</p>
            <p className="font-heading font-bold text-base text-emerald-600 mt-1">
              {isOpen ? 'En ligne' : 'En pause'}
            </p>
          </div>
        </div>
      ) : tab === 'products' ? (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-heading font-bold text-sm text-slate-900 truncate">{p.title}</p>
                <p className="text-xs text-primary font-semibold">
                  {Number(p.price).toLocaleString('fr-FR')} FCFA • Stock: {p.stock}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await toggleProductStock(p.id, p.stock);
                    await loadData();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {p.stock > 0 ? 'Mettre en rupture' : 'Réactiver'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteProduct(p.id);
                    await loadData();
                  }}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                  aria-label="Supprimer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="bg-white rounded-2xl border border-slate-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="font-heading font-bold text-sm text-slate-900">
                  {o.reference || o.id.slice(0, 8)} • {o.buyer_name || 'Client'}
                </p>
                <p className="text-xs text-slate-500">
                  {o.delivery_address || ''} {o.buyer_phone ? `• ${o.buyer_phone}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-semibold">
                  {o.status || 'en_attente'}
                </span>
                {o.status !== 'delivered' && o.status !== 'livree' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateOrderStatus(o.id, 'delivered');
                      await loadData();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Marquer livrée
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <form
          onSubmit={handleCreateProduct}
          className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4 max-w-xl"
        >
          <h2 className="font-heading font-bold text-base text-slate-900">Nouvel article</h2>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de l’article"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              type="number"
              min={50}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Prix (FCFA)"
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <input
              required
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="Stock"
              className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            {CATEGORIES.filter((c: { id: string }) => c.id !== 'all').map(
              (c: { id: string; label: string }) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ),
            )}
          </select>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            disabled={savingProduct}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publier l’article</span>
          </button>
        </form>
      )}
    </div>
  );
}
