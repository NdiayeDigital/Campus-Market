'use client';

import { useEffect, useState } from 'react';
import { Package, Search, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { fetchBuyerOrders, fetchLiveOrderStatus } from '@/services/order-service';

interface OrderRow {
  id?: string;
  reference?: string;
  status?: string;
  total_price?: number;
  created_at?: string;
  pavillon?: string;
  chambre?: string;
}

export default function OrdersPage() {
  const { user, setAuthModalOpen } = useApp();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [refQuery, setRefQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<OrderRow | null>(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchBuyerOrders()
      .then((res: OrderRow[]) => setOrders(Array.isArray(res) ? res : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [user]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!refQuery.trim()) return;
    try {
      const res = await fetchLiveOrderStatus({ reference: refQuery.trim() });
      if (!res) {
        setLookupError('Aucune commande trouvée avec cette référence.');
      } else {
        setLookupResult(res as OrderRow);
      }
    } catch {
      setLookupError('Impossible de vérifier cette référence pour le moment.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 space-y-6">
      <div className="flex items-center gap-2.5">
        <Package className="w-6 h-6 text-primary" />
        <h1 className="font-heading font-extrabold text-xl text-slate-900">
          Suivi de mes commandes
        </h1>
      </div>

      <form
        onSubmit={handleLookup}
        className="bg-white rounded-2xl border border-slate-100 shadow-card p-4 flex gap-2"
      >
        <input
          value={refQuery}
          onChange={(e) => setRefQuery(e.target.value)}
          placeholder="Suivre une commande par référence (ex: CM-...)"
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Search className="w-4 h-4" />
          <span>Suivre</span>
        </button>
      </form>

      {lookupError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {lookupError}
        </div>
      )}

      {lookupResult && (
        <div className="bg-white rounded-2xl border border-primary/30 p-4 space-y-1">
          <p className="text-xs text-slate-500">Résultat du suivi</p>
          <p className="font-heading font-bold text-base text-slate-900">
            Référence : {lookupResult.reference}
          </p>
          <p className="text-sm font-semibold text-primary">
            Statut : {lookupResult.status || 'en_attente'}
          </p>
        </div>
      )}

      {!user ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Connectez-vous pour consulter l’historique complet de vos commandes.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            Se connecter
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center text-sm text-slate-500">
          Vous n’avez pas encore passé de commande.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order, idx) => (
            <div
              key={order.id || idx}
              className="bg-white rounded-2xl border border-slate-100 shadow-card p-4 flex items-center justify-between"
            >
              <div>
                <p className="font-heading font-bold text-sm text-slate-900">
                  {order.reference || `#${order.id?.slice(0, 8)}`}
                </p>
                <p className="text-xs text-slate-500">
                  {order.pavillon} {order.chambre ? `• Ch. ${order.chambre}` : ''}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 rounded-full bg-primary-light text-primary text-[11px] font-semibold">
                  {order.status || 'en_attente'}
                </span>
                {order.total_price !== undefined && (
                  <p className="text-xs font-bold text-slate-800 mt-1">
                    {Number(order.total_price).toLocaleString('fr-FR')} FCFA
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
