'use client';

import { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, Users, Package, ShoppingBag, Building2, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  approveSeller,
  deleteProductAdmin,
  fetchActiveSellers,
  fetchAllOrdersAdmin,
  fetchAllProductsAdmin,
  fetchGlobalMetrics,
  fetchPendingSellers,
  rejectSeller,
  suspendSeller,
} from '@/services/admin-service';
import {
  fetchAllEventsAdmin,
  fetchAllHousingsAdmin,
  moderateEventAdmin,
  moderateHousingAdmin,
} from '@/services/campus-life-service';

interface SellerRow {
  id: string;
  prenom?: string;
  nom?: string;
  shop_name?: string;
  email?: string;
  role?: string;
  is_suspended?: boolean;
}

export function SuperAdminDashboardClient() {
  const { user, profile, authLoading, setAuthModalOpen } = useApp();
  const [tab, setTab] = useState<'metrics' | 'sellers' | 'orders' | 'catalog' | 'campus'>('metrics');
  const [metrics, setMetrics] = useState<Record<string, unknown> | null>(null);
  const [pendingSellers, setPendingSellers] = useState<SellerRow[]>([]);
  const [activeSellers, setActiveSellers] = useState<SellerRow[]>([]);
  const [orders, setOrders] = useState<Array<Record<string, unknown>>>([]);
  const [products, setProducts] = useState<Array<Record<string, unknown>>>([]);
  const [housings, setHousings] = useState<Array<Record<string, unknown>>>([]);
  const [events, setEvents] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(false);

  const isSuperAdmin = profile?.role === 'superadmin';

  const loadAll = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    try {
      const [m, pending, active, ords, prods, h, ev] = await Promise.all([
        fetchGlobalMetrics(),
        fetchPendingSellers(),
        fetchActiveSellers(),
        fetchAllOrdersAdmin(),
        fetchAllProductsAdmin(),
        fetchAllHousingsAdmin(),
        fetchAllEventsAdmin(),
      ]);
      setMetrics(m || {});
      setPendingSellers(Array.isArray(pending) ? pending : []);
      setActiveSellers(Array.isArray(active) ? active : []);
      setOrders(Array.isArray(ords) ? ords : []);
      setProducts(Array.isArray(prods) ? prods : []);
      setHousings(Array.isArray(h) ? h : []);
      setEvents(Array.isArray(ev) ? ev : []);
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (authLoading) {
    return <div className="p-8 text-center text-sm text-slate-500">Chargement SuperAdmin...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
        <ShieldCheck className="w-12 h-12 text-amber-600 mx-auto" />
        <h1 className="font-heading font-bold text-xl text-slate-900">Console SuperAdmin</h1>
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

  if (!isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-2">
        <h1 className="font-heading font-bold text-xl text-rose-600">Accès refusé</h1>
        <p className="text-sm text-slate-600">
          Cette console est strictement réservée aux comptes SuperAdmin.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="w-6 h-6 text-amber-600" />
        <div>
          <h1 className="font-heading font-extrabold text-xl text-slate-900">
            SuperAdmin Campus Market
          </h1>
          <p className="text-xs text-slate-500">
            Gouvernance entre pairs activée : aucun SuperAdmin ne peut être suspendu ou rétrogradé depuis l’interface web.
          </p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'metrics', label: 'Vue globale', icon: ShieldCheck },
          { id: 'sellers', label: `Vendeurs (${activeSellers.length})`, icon: Users },
          { id: 'orders', label: `Commandes (${orders.length})`, icon: ShoppingBag },
          { id: 'catalog', label: `Catalogue (${products.length})`, icon: Package },
          { id: 'campus', label: 'Campus Life', icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : tab === 'metrics' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">Vendeurs actifs</p>
            <p className="font-heading font-extrabold text-2xl text-slate-900">
              {activeSellers.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">En attente</p>
            <p className="font-heading font-extrabold text-2xl text-amber-600">
              {pendingSellers.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">Commandes</p>
            <p className="font-heading font-extrabold text-2xl text-primary">{orders.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-4">
            <p className="text-xs text-slate-500">Produits</p>
            <p className="font-heading font-extrabold text-2xl text-emerald-600">
              {Number(metrics?.totalProducts ?? products.length)}
            </p>
          </div>
        </div>
      ) : tab === 'sellers' ? (
        <div className="space-y-4">
          {pendingSellers.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-heading font-bold text-sm text-amber-700">
                Demandes vendeurs en attente ({pendingSellers.length})
              </h2>
              {pendingSellers.map((s) => (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-amber-200 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm text-slate-900">
                      {s.shop_name || `${s.prenom || ''} ${s.nom || ''}`}
                    </p>
                    <p className="text-xs text-slate-500">{s.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await approveSeller(s.id);
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Valider
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await rejectSeller(s.id);
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold"
                    >
                      Refuser
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-heading font-bold text-sm text-slate-800">
              Comptes vendeurs actifs
            </h2>
            {activeSellers.map((s) => {
              const targetIsSuperAdmin = s.role === 'superadmin';
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm text-slate-900">
                      {s.shop_name || `${s.prenom || ''} ${s.nom || ''}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {s.email} • {s.role}
                    </p>
                  </div>
                  {targetIsSuperAdmin ? (
                    <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                      SuperAdmin protégé
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await suspendSeller(s.id, !s.is_suspended);
                        await loadAll();
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {s.is_suspended ? 'Réactiver' : 'Suspendre'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : tab === 'orders' ? (
        <div className="space-y-2">
          {orders.slice(0, 50).map((o, idx) => (
            <div
              key={String(o.id || idx)}
              className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-sm text-slate-900">
                  {String(o.reference || o.id)}
                </p>
                <p className="text-xs text-slate-500">{String(o.buyer_name || '')}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-semibold">
                {String(o.status || 'en_attente')}
              </span>
            </div>
          ))}
        </div>
      ) : tab === 'catalog' ? (
        <div className="space-y-2">
          {products.slice(0, 50).map((p) => (
            <div
              key={String(p.id)}
              className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{String(p.title)}</p>
                <p className="text-xs text-primary font-semibold">
                  {Number(p.price || 0).toLocaleString('fr-FR')} FCFA
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteProductAdmin(String(p.id));
                  await loadAll();
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold"
              >
                Supprimer
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <h2 className="font-heading font-bold text-sm text-slate-900">
              Logements ({housings.length})
            </h2>
            {housings.map((h) => (
              <div
                key={String(h.id)}
                className="bg-white rounded-2xl border border-slate-100 p-3 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {String(h.title || 'Logement')}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await moderateHousingAdmin(String(h.id), 'approved');
                    await loadAll();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-semibold"
                >
                  Approuver
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h2 className="font-heading font-bold text-sm text-slate-900">
              Événements ({events.length})
            </h2>
            {events.map((ev) => (
              <div
                key={String(ev.id)}
                className="bg-white rounded-2xl border border-slate-100 p-3 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {String(ev.title || 'Événement')}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await moderateEventAdmin(String(ev.id), 'approved');
                    await loadAll();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-semibold"
                >
                  Approuver
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
