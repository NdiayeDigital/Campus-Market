'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const DISMISS_KEY = 'cm_new_year_fireworks_2027_dismissed';
const END_DATE_ISO = '2027-01-06T23:59:59Z';

/**
 * Bannière de Nouvel An 2027 utilisant l'animation vectorielle officielle
 * /assets/fireworks.svg (optimisée à 16,8 Ko gzip) sur fond bleu nuit Campus Market.
 * Fermable (localStorage) et auto-expirante après le 6 janvier 2027.
 */
export function NewYearBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (Date.now() > new Date(END_DATE_ISO).getTime()) return;
      if (window.localStorage.getItem(DISMISS_KEY) === '1') return;
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div
      role="banner"
      className="relative isolate overflow-hidden bg-gradient-to-r from-[#06112B] via-[#0B2358] to-[#06112B] text-white border-b border-amber-300/25"
    >
      {/* Halo bleu Campus Market au centre */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(29,78,216,0.45)_0%,transparent_70%)]"
      />

      {/* Feux d'artifice officiels (gauche & droite, optimisés SVG SMIL) */}
      <img
        src="/assets/fireworks.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none motion-reduce:hidden absolute -left-8 sm:left-4 md:left-14 top-1/2 -translate-y-1/2 w-36 h-36 sm:w-44 sm:h-44 opacity-95"
      />
      <img
        src="/assets/fireworks.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none motion-reduce:hidden absolute -right-8 sm:right-4 md:right-14 top-1/2 -translate-y-1/2 w-36 h-36 sm:w-44 sm:h-44 opacity-95 scale-x-[-1]"
      />

      {/* Contenu central */}
      <div className="relative z-10 max-w-7xl mx-auto px-10 sm:px-14 py-2.5 flex items-center justify-center text-center min-h-[44px]">
        <p className="text-xs sm:text-[13px] leading-snug text-blue-50">
          <strong className="font-heading font-extrabold bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent">
            Bonne année 2027
          </strong>
          <span className="mx-2 text-amber-300/80" aria-hidden="true">
            •
          </span>
          <span>
            Toute l’équipe <strong className="font-semibold text-white">Campus Market UIDT</strong>{' '}
            vous souhaite une année pleine de réussite !
          </span>
        </p>
      </div>

      {/* Bouton fermer discret */}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer la bannière du Nouvel An"
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 p-1.5 rounded-full text-blue-200/80 hover:text-white hover:bg-white/15 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
