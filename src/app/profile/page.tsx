'use client';

import Link from 'next/link';
import { LogOut, ShieldCheck, Store, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function ProfilePage() {
  const { user, profile, authLoading, setAuthModalOpen, signOut } = useApp();

  if (authLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        Chargement du profil...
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
          className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
        >
          Se connecter
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-6 py-6 space-y-5">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading font-extrabold text-xl text-slate-900">
              {profile?.shop_name ||
                [profile?.prenom, profile?.nom].filter(Boolean).join(' ') ||
                user.email}
            </h1>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-bold uppercase">
            {profile?.role || 'acheteur'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {(profile?.role === 'vendeur' || profile?.role === 'superadmin') && (
            <Link
              href="/seller"
              className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-slate-200 hover:border-primary/40 text-sm font-semibold text-slate-800"
            >
              <Store className="w-5 h-5 text-primary" />
              <span>Ouvrir mon Espace Vendeur</span>
            </Link>
          )}
          {profile?.role === 'superadmin' && (
            <Link
              href="/admin"
              className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-slate-200 hover:border-primary/40 text-sm font-semibold text-slate-800"
            >
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              <span>Console SuperAdmin</span>
            </Link>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <Link href="/legal" className="text-xs text-slate-500 hover:text-primary underline">
            Mentions légales & CGU
          </Link>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>
    </div>
  );
}
