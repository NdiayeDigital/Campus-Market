'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Award,
  Building2,
  Check,
  GraduationCap,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Megaphone,
  Package,
  Phone,
  Save,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { updateBuyerProfile } from '@/services/buyer-service';
import { changeSellerPassword } from '@/services/seller-service';
import { getRoleLabel } from '@/utils/order-status';
import { ThemeSelectorRow } from '@/components/theme/ThemeToggle';

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, authLoading, setAuthModalOpen, refreshProfile, signOut } = useApp();
  const [signingOut, setSigningOut] = useState(false);

  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [pavillon, setPavillon] = useState('');
  const [chambre, setChambre] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (profile?.role === 'amicale') {
      router.replace('/amicale');
      return;
    }
    if (profile) {
      setPrenom(String(profile.prenom || ''));
      setNom(String(profile.nom || ''));
      setPavillon(String(profile.pavillon || ''));
      setChambre(String(profile.chambre || ''));
    }
  }, [profile, router]);

  if (authLoading || profile?.role === 'amicale') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        {profile?.role === 'amicale'
          ? 'Redirection vers votre espace amicale...'
          : 'Chargement du profil...'}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mx-auto">
          <User className="w-7 h-7" />
        </div>
        <h1 className="font-heading font-bold text-xl text-slate-900">Espace Étudiant</h1>
        <p className="text-sm text-slate-600">
          Connectez-vous pour gérer vos commandes, votre profil et accéder aux services UIDT.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
        >
          Se connecter
        </button>
      </div>
    );
  }

  const displayName =
    profile?.shop_name ||
    [profile?.prenom, profile?.nom].filter(Boolean).join(' ') ||
    profile?.full_name ||
    user.email?.split('@')[0] ||
    'Étudiant UIDT';

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('') || 'U';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);
    try {
      await updateBuyerProfile({
        prenom,
        nom,
        pavillon,
        chambre,
      });
      await refreshProfile();
      setProfileFeedback({ type: 'success', text: 'Profil mis à jour avec succès.' });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de mettre à jour votre profil.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    setSavingPwd(true);
    try {
      await changeSellerPassword({ newPassword, confirmPassword });
      setNewPassword('');
      setConfirmPassword('');
      setPwdFeedback({ type: 'success', text: 'Mot de passe modifié avec succès.' });
    } catch (err) {
      setPwdFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Impossible de modifier le mot de passe.',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 space-y-5">
      {/* Carte identité */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fb) {
                  target.dataset.fb = '1';
                  target.src = '/assets/logo.webp';
                }
              }}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary font-heading font-extrabold text-lg flex items-center justify-center shrink-0">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-xl text-slate-900 truncate">
              {displayName}
            </h1>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            {(profile?.telephone || profile?.phone) && (
              <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{String(profile.telephone || profile.phone)}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-bold">
            {getRoleLabel(profile?.role)}
          </span>
          <button
            type="button"
            disabled={signingOut}
            onClick={async () => {
              setSigningOut(true);
              await signOut();
              router.replace('/');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50 transition-colors"
          >
            {signingOut ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogOut className="w-3.5 h-3.5" />
            )}
            <span>Déconnexion</span>
          </button>
        </div>
      </section>

      {/* Préférence d'apparence (Système / Clair / Sombre) */}
      <ThemeSelectorRow />

      {/* Raccourcis espaces & services */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          href="/orders"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-primary/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Mes commandes</p>
            <p className="text-xs text-slate-500">Suivi, historique et avis</p>
          </div>
        </Link>

        {(profile?.role === 'vendeur' || profile?.role === 'superadmin') && (
          <Link
            href="/seller"
            className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-primary/40 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Espace Vendeur</p>
              <p className="text-xs text-slate-500">Articles, stock et commandes reçues</p>
            </div>
          </Link>
        )}

        {(profile?.role === 'amicale' || profile?.role === 'superadmin') && (
          <Link
            href="/amicale"
            className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-teal-400/50 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Espace Amicale</p>
              <p className="text-xs text-slate-500">Logements et événements</p>
            </div>
          </Link>
        )}

        {profile?.role === 'superadmin' && (
          <Link
            href="/admin"
            className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-400/60 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Console SuperAdmin</p>
              <p className="text-xs text-slate-500">Gouvernance et modération</p>
            </div>
          </Link>
        )}

        <Link
          href="/housing"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-primary/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Logements UIDT</p>
            <p className="text-xs text-slate-500">Chambres, studios et amicales</p>
          </div>
        </Link>

        <Link
          href="/student-ad"
          className="flex items-center gap-3 p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-400/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Passer une annonce</p>
            <p className="text-xs text-slate-500">Bannière accueil • 250 FCFA / 5 jours</p>
          </div>
        </Link>
      </section>

      {/* Formulaire coordonnées */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <h2 className="font-heading font-extrabold text-base text-slate-900">
            Mes coordonnées de livraison
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-prenom" className="block text-xs font-bold text-slate-700 mb-1">
              Prénom
            </label>
            <input
              id="profile-prenom"
              required
              value={prenom}
              onChange={(e) => setPrenom(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div>
            <label htmlFor="profile-nom" className="block text-xs font-bold text-slate-700 mb-1">
              Nom
            </label>
            <input
              id="profile-nom"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div>
            <label htmlFor="profile-pavillon" className="block text-xs font-bold text-slate-700 mb-1">
              Pavillon / Résidence
            </label>
            <input
              id="profile-pavillon"
              value={pavillon}
              onChange={(e) => setPavillon(e.target.value)}
              placeholder="Ex: Pavillon A, 1000 lits..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div>
            <label htmlFor="profile-chambre" className="block text-xs font-bold text-slate-700 mb-1">
              Chambre / Repère
            </label>
            <input
              id="profile-chambre"
              value={chambre}
              onChange={(e) => setChambre(e.target.value)}
              placeholder="Ex: 204"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        {profileFeedback && (
          <p
            className={`text-xs font-semibold rounded-xl px-3.5 py-2 border flex items-center gap-1.5 ${
              profileFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {profileFeedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
            {profileFeedback.text}
          </p>
        )}

        <div className="flex items-center justify-between pt-1">
          <Link href="/legal" className="text-xs text-slate-500 hover:text-primary underline">
            Mentions légales & CGU
          </Link>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold disabled:opacity-50 transition-colors"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Enregistrer</span>
          </button>
        </div>
      </form>

      {/* Sécurité / mot de passe */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-slate-700" />
          <h2 className="font-heading font-extrabold text-base text-slate-900">
            Changer mon mot de passe
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-new-pwd" className="block text-xs font-bold text-slate-700 mb-1">
              Nouveau mot de passe
            </label>
            <input
              id="profile-new-pwd"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 8 caractères"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <div>
            <label htmlFor="profile-confirm-pwd" className="block text-xs font-bold text-slate-700 mb-1">
              Confirmer
            </label>
            <input
              id="profile-confirm-pwd"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Répéter le mot de passe"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        {pwdFeedback && (
          <p
            className={`text-xs font-semibold rounded-xl px-3.5 py-2 border ${
              pwdFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {pwdFeedback.text}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-50 transition-colors"
          >
            {savingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Mettre à jour le mot de passe</span>
          </button>
        </div>
      </form>

      {/* Accès dédié Programme Ambassadeurs */}
      <Link
        href="/ambassadeur"
        className="flex items-center justify-between gap-3 bg-white hover:border-primary/40 rounded-2xl sm:rounded-3xl border border-slate-200/80 p-4 sm:p-5 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-heading font-bold text-sm text-slate-900">
              Programme Ambassadeurs
            </p>
            <p className="text-xs text-slate-500 truncate">
              Ouvrir votre espace parrainage et suivre vos points Sargal →
            </p>
          </div>
        </div>
      </Link>
    </div>
  );
}
