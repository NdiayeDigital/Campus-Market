'use client';

import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Clock,
  Store,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function CartModal() {
  const { cart, isCartOpen, setCartOpen, setCheckoutOpen } = useApp();

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs"
      onClick={() => setCartOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mon panier"
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary" />
            <h2 className="font-heading font-bold text-lg text-slate-900">
              Mon Panier ({cart.count})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="p-2 rounded-full text-slate-500 hover:bg-slate-100"
            aria-label="Fermer le panier"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-heading font-semibold text-slate-800">Votre panier est vide</p>
              <p className="text-xs text-slate-500 mt-1">
                Ajoutez des articles ou repas du campus pour commander en chambre.
              </p>
            </div>
          ) : (
            cart.cart.map((item) => {
              const vendorLabel = item.seller_shop_name || item.seller_name || '';
              return (
                <div
                  key={item.id}
                  className="flex gap-3 p-3 rounded-2xl border border-slate-200/80 bg-white"
                >
                  <img
                    src={item.image_url || '/assets/placeholder.webp'}
                    alt={item.title}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fb) {
                        target.dataset.fb = '1';
                        target.src = '/assets/placeholder.webp';
                      }
                    }}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-slate-900 line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                    {vendorLabel && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <Store className="w-3 h-3 shrink-0 text-slate-400" />
                        <span className="truncate">{vendorLabel}</span>
                      </p>
                    )}
                    <p className="text-xs font-extrabold text-primary mt-0.5 tabular-nums">
                      {Number(item.price || 0).toLocaleString('fr-FR')} FCFA
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => cart.updateQuantity(item.id, item.quantity - 1)}
                          className="p-1 text-slate-600 hover:text-primary"
                          aria-label="Diminuer la quantité"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => cart.updateQuantity(item.id, item.quantity + 1)}
                          className="p-1 text-slate-600 hover:text-primary"
                          aria-label="Augmenter la quantité"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => cart.removeItem(item.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.cart.length > 0 && (
          <div className="p-4 border-t border-slate-200/80 bg-slate-50/80 space-y-2.5 pb-safe">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                Livraison campus gratuite
              </span>
              <span className="font-semibold text-emerald-700">Aujourd’hui</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
              <span className="text-sm font-semibold text-slate-700">Total à payer</span>
              <span className="font-heading font-extrabold text-lg text-slate-900 tabular-nums">
                {cart.total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3 px-4 rounded-xl bg-primary text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-hover transition-colors"
            >
              <span>Passer la commande</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
