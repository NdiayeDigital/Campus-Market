'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { X, Loader2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { loginBuyer, registerBuyer, verifyBuyerOtp } from '@/services/buyer-service';
import { getDashboardPathForRole } from '@/utils/order-status';

export function BuyerAuthModal() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthModalOpen, setAuthModalOpen, refreshProfile } = useApp();
  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await loginBuyer({ email: email.trim(), password });
      await refreshProfile();
      setAuthModalOpen(false);
      const profileRole = (result?.profile as { role?: string } | undefined)?.role;
      const targetPath = getDashboardPathForRole(profileRole);
      if (targetPath && pathname !== targetPath) {
        router.push(targetPath);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Identifiants invalides.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerBuyer({
        email: email.trim(),
        password,
        prenom: prenom.trim(),
        nom: nom.trim(),
        telephone: telephone.trim(),
      });
      setMode('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’inscription.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await verifyBuyerOtp({
        email: email.trim(),
        token: otp.trim(),
        password,
        registrationData: { prenom: prenom.trim(), nom: nom.trim(), telephone: telephone.trim() },
      });
      await refreshProfile();
      setAuthModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Code OTP invalide.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-pop-in">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-heading font-bold text-lg text-slate-900">
            {mode === 'login'
              ? 'Connexion Étudiant'
              : mode === 'register'
                ? 'Créer un compte UIDT'
                : 'Vérification par code OTP'}
          </h2>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email UIDT ou personnel
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder="prenom.nom@univ-thies.sn"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mot de passe
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Se connecter</span>
              </button>
              <p className="text-center text-xs text-slate-500">
                Pas encore de compte ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('register');
                  }}
                  className="text-primary font-semibold hover:underline"
                >
                  S’inscrire
                </button>
              </p>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  placeholder="Prénom"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  required
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Nom"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <input
                required
                type="tel"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="Téléphone (77 ...)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@univ-thies.sn"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mot de passe (min 6 car.)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Recevoir le code OTP</span>
              </button>
              <p className="text-center text-xs text-slate-500">
                Déjà inscrit ?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('login');
                  }}
                  className="text-primary font-semibold hover:underline"
                >
                  Se connecter
                </button>
              </p>
            </form>
          )}

          {mode === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <p className="text-xs text-slate-600">
                Un code de confirmation a été envoyé à <strong>{email}</strong>.
              </p>
              <input
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Code à 6 chiffres"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-center tracking-widest text-base font-bold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Valider mon compte</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
