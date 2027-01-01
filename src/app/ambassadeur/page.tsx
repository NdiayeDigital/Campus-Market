'use client';

import { Award, CheckCircle2, Share2, TrendingUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { AmbassadorCard } from '@/components/ambassador/AmbassadorCard';

export default function AmbassadorPage() {
  const { user, profile, authLoading, setAuthModalOpen, refreshProfile } = useApp();

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-light text-primary text-xs font-bold">
          <Award className="w-3.5 h-3.5" />
          Programme Ambassadeurs UIDT
        </span>
        <h1 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
          Recommandez Campus Market, cumulez des points Sargal
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Devenez ambassadeur de votre pavillon ou UFR, partagez votre code unique sur WhatsApp et suivez vos parrainages en direct chaque mois.
        </p>
      </div>

      {/* 3 étapes simples */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            icon: CheckCircle2,
            title: '1. Inscrivez-vous',
            desc: 'Activez votre demande en un clic avec votre compte Campus Market.',
          },
          {
            icon: Share2,
            title: '2. Partagez',
            desc: 'Envoyez votre lien ou code sur les groupes WhatsApp du campus.',
          },
          {
            icon: TrendingUp,
            title: '3. Gagnez',
            desc: 'Suivez vos inscrits, acheteurs actifs et points Sargal chaque mois.',
          },
        ].map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5"
            >
              <div className="w-9 h-9 rounded-xl bg-primary-light text-primary flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </div>
              <p className="font-heading font-bold text-sm text-slate-900">{step.title}</p>
              <p className="text-xs text-slate-500 leading-snug">{step.desc}</p>
            </div>
          );
        })}
      </div>

      {authLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
          Chargement de votre espace ambassadeur…
        </div>
      ) : !user ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Connectez-vous pour rejoindre le programme Ambassadeurs
          </p>
          <p className="text-xs text-slate-500">
            Accessible à tous les étudiants (acheteurs et vendeurs) de l’UIDT Thiès.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Se connecter / Créer un compte
          </button>
        </div>
      ) : (
        <AmbassadorCard profile={profile} onProfileUpdated={refreshProfile} />
      )}
    </div>
  );
}
