'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  Star,
  Store,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  cancelOrderByBuyer,
  fetchBuyerOrders,
  fetchLiveOrderStatus,
  submitOrderReview,
} from '@/services/order-service';
import { formatSenegalPhone } from '@/utils/security';
import {
  getOrderStatusBadge,
  getPaymentMethodLabel,
  isCancellableOrderStatus,
  isCancelledOrderStatus,
  isDeliveredOrderStatus,
} from '@/utils/order-status';

interface OrderRow {
  id?: string;
  reference?: string;
  status?: string;
  price?: number;
  total_price?: number;
  quantity?: number;
  payment_method?: string;
  delivery_address?: string;
  created_at?: string;
  buyer_phone?: string;
  seller_id?: string;
  seller_name?: string;
  seller_shop_name?: string;
  seller_phone?: string;
  product?: {
    title?: string;
    image_url?: string | null;
  } | null;
}

export default function OrdersPage() {
  const { user, profile, setAuthModalOpen } = useApp();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');

  const [refQuery, setRefQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<OrderRow | null>(null);
  const [lookupError, setLookupError] = useState('');

  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [reviewOrder, setReviewOrder] = useState<OrderRow | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<Set<string>>(() => new Set());
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = (await fetchBuyerOrders()) as OrderRow[];
      const list = Array.isArray(res) ? res : [];
      setOrders(list);
      const orderIds = list.map((o) => o.id).filter((id): id is string => Boolean(id));
      if (orderIds.length > 0) {
        const { supabase } = await import('@/services/supabase');
        const { data: existingReviews } = await supabase
          .from('reviews')
          .select('order_id')
          .in('order_id', orderIds);
        if (Array.isArray(existingReviews)) {
          setReviewedOrderIds(
            new Set(
              existingReviews
                .map((r: { order_id?: string | null }) => r.order_id)
                .filter((id): id is string => Boolean(id)),
            ),
          );
        }
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!reviewOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReviewOrder(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [reviewOrder]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'active') {
        return !isDeliveredOrderStatus(o.status) && !isCancelledOrderStatus(o.status);
      }
      if (filter === 'delivered') return isDeliveredOrderStatus(o.status);
      if (filter === 'cancelled') return isCancelledOrderStatus(o.status);
      return true;
    });
  }, [orders, filter]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!refQuery.trim()) return;
    setLookupLoading(true);
    try {
      const res = await fetchLiveOrderStatus({ reference: refQuery.trim() });
      if (!res) {
        setLookupError('Aucune commande trouvée avec cette référence.');
      } else {
        setLookupResult(res as OrderRow);
      }
    } catch {
      setLookupError('Impossible de vérifier cette référence pour le moment.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancel = async (order: OrderRow) => {
    setActionFeedback(null);
    const id = order.id || order.reference || '';
    if (!id) return;
    setCancellingId(id);
    try {
      await cancelOrderByBuyer({
        orderId: order.id,
        reference: order.reference,
        phone: order.buyer_phone || String(profile?.telephone || ''),
      });
      setConfirmCancelId(null);
      setActionFeedback({ type: 'success', text: 'Commande annulée.' });
      await loadOrders();
    } catch (err) {
      setActionFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : "Impossible d'annuler la commande.",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder?.seller_id) return;
    setReviewError('');
    setSubmittingReview(true);
    try {
      const buyerName = [profile?.prenom, profile?.nom].filter(Boolean).join(' ').trim();
      await submitOrderReview({
        sellerId: reviewOrder.seller_id,
        orderId: reviewOrder.id || undefined,
        rating,
        comment,
        buyerName,
      });
      if (reviewOrder.id) {
        setReviewedOrderIds((prev) => {
          const next = new Set(prev);
          next.add(reviewOrder.id as string);
          return next;
        });
      }
      setReviewOrder(null);
      setComment('');
      setRating(5);
      setActionFeedback({ type: 'success', text: 'Merci ! Votre avis a bien été enregistré.' });
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Impossible d'enregistrer votre avis.",
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 space-y-5">
      <div className="flex items-center gap-2.5">
        <Package className="w-6 h-6 text-primary" />
        <div>
          <h1 className="font-heading font-extrabold text-xl text-slate-900">
            Suivi de mes commandes
          </h1>
          <p className="text-xs text-slate-500">
            Consultez l’avancement en direct ou recherchez par référence.
          </p>
        </div>
      </div>

      {/* Suivi par référence */}
      <form
        onSubmit={handleLookup}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3 sm:p-4 flex gap-2"
      >
        <input
          value={refQuery}
          onChange={(e) => setRefQuery(e.target.value)}
          placeholder="Suivre par référence (ex: #CM-1234)"
          aria-label="Référence de commande"
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="submit"
          disabled={lookupLoading}
          className="shrink-0 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>Suivre</span>
        </button>
      </form>

      {lookupError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {lookupError}
        </div>
      )}

      {lookupResult && (() => {
        const badge = getOrderStatusBadge(lookupResult.status);
        const amount = Number(lookupResult.price ?? lookupResult.total_price ?? 0);
        const dateStr = lookupResult.created_at
          ? new Date(lookupResult.created_at).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : null;
        return (
          <div className="bg-white rounded-2xl border border-primary/30 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-heading font-bold text-sm text-slate-900">
                {lookupResult.reference || `#${lookupResult.id?.slice(0, 8)}`}
              </p>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              {amount > 0 && (
                <span className="font-bold text-slate-900 tabular-nums">
                  {amount.toLocaleString('fr-FR')} FCFA
                </span>
              )}
              {dateStr && <span>{dateStr}</span>}
              {lookupResult.delivery_address && <span>{lookupResult.delivery_address}</span>}
              {(lookupResult.seller_shop_name || lookupResult.seller_name) && (
                <span>Vendeur : {lookupResult.seller_shop_name || lookupResult.seller_name}</span>
              )}
            </div>
          </div>
        );
      })()}

      {actionFeedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {actionFeedback.text}
        </div>
      )}

      {!user ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Connectez-vous pour consulter l’historique complet de vos commandes.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold"
          >
            Se connecter
          </button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {orders.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: 'all', label: `Toutes (${orders.length})` },
                { id: 'active', label: 'En cours' },
                { id: 'delivered', label: 'Livrées' },
                { id: 'cancelled', label: 'Annulées' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id as typeof filter)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    filter === item.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-sm text-slate-500">
              {orders.length === 0
                ? 'Vous n’avez pas encore passé de commande.'
                : 'Aucune commande dans cette catégorie.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order, idx) => {
                const badge = getOrderStatusBadge(order.status);
                const amount = Number(order.price ?? order.total_price ?? 0);
                const sellerLabel = order.seller_shop_name || order.seller_name || 'Vendeur UIDT';
                const cleanPhone = formatSenegalPhone(order.seller_phone || '');
                const orderKey = order.id || order.reference || String(idx);
                const dateStr = order.created_at
                  ? new Date(order.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '';

                return (
                  <article
                    key={orderKey}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <img
                          src={order.product?.image_url || '/assets/placeholder.webp'}
                          alt={order.product?.title || 'Article'}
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
                            {order.product?.title || order.reference || `#${order.id?.slice(0, 8)}`}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {order.reference || `#${order.id?.slice(0, 8)}`}
                            {order.quantity ? ` • Qté : ${order.quantity}` : ''}
                            {dateStr ? ` • ${dateStr}` : ''}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                            <Store className="w-3 h-3 text-slate-400 shrink-0" />
                            {order.seller_id ? (
                              <Link
                                href={`/shop/${order.seller_id}`}
                                className="hover:text-primary font-medium truncate"
                              >
                                {sellerLabel}
                              </Link>
                            ) : (
                              <span className="truncate">{sellerLabel}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <p className="font-heading font-extrabold text-sm text-slate-900 mt-1.5 tabular-nums">
                          {amount.toLocaleString('fr-FR')} FCFA
                        </p>
                        <p className="text-[10px] text-slate-500 font-medium">
                          {getPaymentMethodLabel(order.payment_method)}
                        </p>
                      </div>
                    </div>

                    {order.delivery_address && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5 bg-slate-50 rounded-xl px-3 py-1.5">
                        <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>{order.delivery_address}</span>
                      </p>
                    )}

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
                              href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Bonjour ${sellerLabel}, je vous contacte pour la commande ${order.reference || ''}.`)}`}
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

                      <div className="flex items-center gap-2">
                        {isDeliveredOrderStatus(order.status) && order.seller_id && (
                          order.id && reviewedOrderIds.has(order.id) ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Avis publié
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewError('');
                                setRating(5);
                                setComment('');
                                setReviewOrder(order);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
                            >
                              <Star className="w-3.5 h-3.5" />
                              Laisser un avis
                            </button>
                          )
                        )}

                        {isCancellableOrderStatus(order.status) && (
                          confirmCancelId === orderKey ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={cancellingId === (order.id || order.reference)}
                                onClick={() => handleCancel(order)}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold disabled:opacity-50"
                              >
                                Confirmer
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold"
                              >
                                Non
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(orderKey)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                            >
                              <Ban className="w-3 h-3" />
                              Annuler
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modale avis après livraison */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewOrder(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Évaluer ma commande"
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden pb-safe"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-heading font-extrabold text-base text-slate-900">
                Évaluer {reviewOrder.seller_shop_name || reviewOrder.seller_name || 'la boutique'}
              </h2>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReview} className="p-5 space-y-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
                    className="p-1"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        value <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comment s'est passée la livraison ?"
                maxLength={500}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15 resize-none"
              />
              {reviewError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {reviewError}
                </p>
              )}
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold disabled:opacity-50"
              >
                {submittingReview ? 'Publication...' : 'Publier mon avis'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
