'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

const DISMISS_KEY = 'cm_new_year_banner_2027_dismissed';
const END_DATE_ISO = '2027-01-06T23:59:59Z';

/**
 * Bannière de fin d'année minimaliste (modèle Tailwind UI Announcement Banner) :
 * fond sombre épuré, halo ambiant bleu Campus Market & or, typographie nette,
 * bouton de fermeture discret et expiration automatique après le 6 janvier 2027.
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
      className="relative isolate flex items-center justify-between gap-x-4 overflow-hidden bg-slate-950 px-4 py-2 sm:px-6 sm:before:flex-1 border-b border-white/10"
    >
      {/* Halo ambiant subtil bleu Campus Market + or */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 blur-2xl"
      >
        <div className="aspect-[577/180] w-[38rem] bg-gradient-to-r from-[#1D4ED8]/45 via-[#3B82F6]/30 to-[#F59E0B]/35 opacity-70" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <p className="text-xs sm:text-[13px] leading-5 text-slate-200">
          <strong className="font-semibold text-white">Bonne année 2027</strong>
          <svg
            viewBox="0 0 2 2"
            className="mx-2 inline h-0.5 w-0.5 fill-amber-400"
            aria-hidden="true"
          >
            <circle cx={1} cy={1} r={1} />
          </svg>
          Toute l’équipe Campus Market UIDT vous souhaite une année pleine de réussite.
        </p>
        <Link
          href="/events"
          className="flex-none rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-white ring-1 ring-inset ring-white/15 hover:bg-white/20 transition-colors"
        >
          Événements <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      <div className="flex flex-1 justify-end">
        <button
          type="button"
          onClick={handleDismiss}
          className="-m-1.5 p-1.5 text-slate-400 hover:text-white transition-colors"
          aria-label="Fermer la bannière"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
