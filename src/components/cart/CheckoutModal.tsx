'use client';

import { useState, useEffect } from 'react';
import { X, CheckCircle2, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { createOrder } from '@/services/order-service';

export function CheckoutModal() {
  const { cart, profile, isCheckoutOpen, setCheckoutOpen } = useApp();

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [pavillon, setPavillon] = useState('');
  const [chambre, setChambre] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'wave' | 'om'>('cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successRef, setSuccessRef] = useState('');

  useEffect(() => {
    if (profile) {
      if (profile.prenom && !prenom) setPrenom(String(profile.prenom));
      if (profile.nom && !nom) setNom(String(profile.nom));
      if (profile.telephone && !telephone) setTelephone(String(profile.telephone));
      if (profile.pavillon && !pavillon) setPavillon(String(profile.pavillon));
      if (profile.chambre && !chambre) setChambre(String(profile.chambre));
    }
  }, [profile]);

  if (!isCheckoutOpen) return null;

  const handleClose = () => {
    setSuccessRef('');
    setError('');
    setCheckoutOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await createOrder({
        clientNom: nom.trim(),
        clientPrenom: prenom.trim(),
        clientTelephone: telephone.trim(),
        pavillon: pavillon.trim(),
        chambre: chambre.trim(),
        paymentMethod,
        items: cart.cart,
      });
      cart.clearCart();
      setSuccessRef(res.reference);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la commande.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-pop-in">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-heading font-bold text-lg text-slate-900">
            Finaliser la commande
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {successRef ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-lg text-slate-900">
                Commande enregistrée !
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Référence : <strong className="text-primary">{successRef}</strong>
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Le vendeur a été notifié et vous contactera pour la livraison en chambre.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
            >
              Retour au catalogue
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prénom</label>
                <input
                  required
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Ex: Moussa"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom</label>
                <input
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Ex: Diop"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Téléphone (WhatsApp)
              </label>
              <input
                required
                type="tel"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                placeholder="77 123 45 67"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pavillon / Résidence
                </label>
                <input
                  required
                  value={pavillon}
                  onChange={(e) => setPavillon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Ex: Pavillon A"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chambre</label>
                <input
                  required
                  value={chambre}
                  onChange={(e) => setChambre(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="Ex: 12B"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Moyen de paiement
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'cash', label: 'Espèces' },
                  { id: 'wave', label: 'Wave' },
                  { id: 'om', label: 'Orange Money' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id as 'cash' | 'wave' | 'om')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      paymentMethod === opt.id
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-600">Total à payer</span>
              <span className="font-heading font-extrabold text-base text-slate-900">
                {cart.total.toLocaleString('fr-FR')} FCFA
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.cart.length === 0}
              className="w-full py-3 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Confirmer la commande</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
