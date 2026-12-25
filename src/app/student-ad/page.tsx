import Link from 'next/link';
import { Megaphone, ArrowLeft } from 'lucide-react';

export default function StudentAdPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-5">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-card p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-heading font-extrabold text-xl text-slate-900">
              Passer une annonce étudiante
            </h1>
            <p className="text-xs text-slate-500">
              Carrousel 16:9 en page d’accueil • 250 FCFA / 5 jours
            </p>
          </div>
        </div>
        <p className="text-sm text-slate-600">
          Connectez-vous à votre espace vendeur ou contactez le support Campus Market pour diffuser votre affiche sur le carrousel principal de l’UIDT.
        </p>
        <Link
          href="/seller"
          className="inline-block px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold"
        >
          Accéder à l’Espace Vendeur
        </Link>
      </div>
    </div>
  );
}
