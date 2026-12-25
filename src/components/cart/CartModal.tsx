'use client';

import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function CartModal() {
  const { cart, isCartOpen, setCartOpen, setCheckoutOpen } = useApp();

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-pop-in">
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
            cart.cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/50"
              >
                <img
                  src={item.image_url || '/assets/placeholder.webp'}
                  alt={item.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 bg-white"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm text-slate-900 truncate">{item.title}</h3>
                  <p className="text-xs font-bold text-primary mt-0.5">
                    {Number(item.price || 0).toLocaleString('fr-FR')} FCFA
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => cart.updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 text-slate-600 hover:text-primary"
                        aria-label="Diminuer la quantité"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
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
            ))
          )}
        </div>

        {cart.cart.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-white space-y-3 pb-safe">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">Total estimé</span>
              <span className="font-heading font-extrabold text-lg text-slate-900">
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
