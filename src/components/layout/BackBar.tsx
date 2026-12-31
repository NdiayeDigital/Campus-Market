'use client';

import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

/**
 * Routes qui disposent déjà de leur propre <BackButton /> en tête de contenu.
 * On y masque <BackBar /> pour éviter tout doublon visuel.
 */
const ROUTES_WITH_INLINE_BACK = [
  '/product/',
  '/shop/',
  '/student-ad',
  '/legal',
  '/evenement/',
  '/seller',
  '/amicale',
  '/admin',
];

function navigateBackOrFallback(
  router: ReturnType<typeof useRouter>,
  fallback: string,
) {
  try {
    const hasHistory = typeof window !== 'undefined' && window.history.length > 1;
    const sameOriginReferrer =
      typeof document !== 'undefined' &&
      document.referrer &&
      document.referrer.startsWith(window.location.origin);

    if (hasHistory && sameOriginReferrer) {
      router.back();
      return;
    }

    // Navigation interne Next.js (referrer peut être vide selon la politique)
    if (hasHistory && typeof window !== 'undefined' && window.history.state?.idx > 0) {
      router.back();
      return;
    }
  } catch {
    // Repli vers fallback
  }
  router.push(fallback);
}

export function BackButton({
  label = 'Retour',
  fallback = '/',
  className,
}: {
  label?: string;
  fallback?: string;
  className?: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => navigateBackOrFallback(router, fallback)}
      className={
        className ||
        'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-700 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer'
      }
    >
      <ArrowLeft className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );
}

/**
 * Barre universelle discrète affichée automatiquement sous le Header
 * sur toutes les pages secondaires (logements, événements, dons, commandes,
 * profil, vendeur, amicale, admin...) afin de revenir à la page précédente.
 */
export function BackBar() {
  const pathname = usePathname() || '/';
  const router = useRouter();

  if (pathname === '/') return null;
  if (ROUTES_WITH_INLINE_BACK.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 pt-3 pb-0">
      <button
        type="button"
        onClick={() => navigateBackOrFallback(router, '/')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-700 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour</span>
      </button>
    </div>
  );
}
