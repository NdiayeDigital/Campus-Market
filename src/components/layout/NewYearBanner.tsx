'use client';

import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';

const DISMISS_KEY = 'cm_new_year_banner_2026_dismissed';
const END_DATE_ISO = '2027-01-06T23:59:59Z';

export function NewYearBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const now = Date.now();
      const end = new Date(END_DATE_ISO).getTime();
      if (now > end) return;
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
      className="relative bg-gradient-to-r from-primary-dark via-primary to-blue-600 text-white border-b border-white/10"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-center gap-2 text-center pr-10">
        <Sparkles className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <p className="text-[11px] sm:text-xs font-medium leading-snug">
          Toute l’équipe <strong className="font-bold">Campus Market UIDT</strong> vous souhaite
          une excellente fin d’année 2026 et une très belle année{' '}
          <strong className="font-bold text-amber-300">2027</strong> !
        </p>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer le message de fin d’année"
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-1 rounded-full text-blue-100 hover:text-white hover:bg-white/15 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
