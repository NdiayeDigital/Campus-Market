import Link from 'next/link';
import { HeartHandshake, ArrowLeft } from 'lucide-react';

export default function DonationsPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
        <HeartHandshake className="w-8 h-8" />
      </div>
      <span className="inline-block px-3 py-1 rounded-full bg-slate-800 text-white text-xs font-bold">
        Bientôt disponible
      </span>
      <h1 className="font-heading font-extrabold text-2xl text-slate-900">
        Dons & Solidarité Amicales
      </h1>
      <p className="text-sm text-slate-600">
        Le module de collecte solidaire pour les caisses sociales des amicales de l’UIDT est en cours de finalisation.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour au catalogue</span>
      </Link>
    </div>
  );
}
