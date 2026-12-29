'use client';

import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';

const DISMISS_KEY = 'cm_new_year_banner_2026_dismissed';
const END_DATE_ISO = '2027-01-06T23:59:59Z';

export function NewYearBanner() {
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    try {
      const now = Date.now();
      const end = new Date(END_DATE_ISO).getTime();
      if (now > end) return;
      if (window.localStorage.getItem(DISMISS_KEY) === '1') return;
      setMounted(true);
      const raf = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(raf);
    } catch {
      setMounted(true);
      const raf = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  if (!mounted) return null;

  const handleDismiss = () => {
    setClosing(true);
    setEntered(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage error
    }
    window.setTimeout(() => setMounted(false), 320);
  };

  return (
    <div
      role="banner"
      className={`relative overflow-hidden border-b border-white/15 bg-gradient-to-r from-[#0F2557] via-[#1D4ED8] to-[#0EA5E9] text-white transition-all duration-300 ease-out motion-reduce:transition-none ${
        entered && !closing
          ? 'translate-y-0 opacity-100 max-h-24'
          : '-translate-y-3 opacity-0 max-h-0'
      }`}
    >
      {/* Reflet lumineux discret en mouvement */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.18)_50%,transparent_75%)] bg-[length:220%_100%] animate-shimmer motion-reduce:animate-none"
      />

      {/* Étoiles festives subtilement scintillantes */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute left-8 top-2 w-1.5 h-1.5 rounded-full bg-amber-300/90 animate-pulse"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute left-24 bottom-1.5 w-1 h-1 rounded-full bg-white/70 animate-ping"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute right-16 bottom-2 w-1.5 h-1.5 rounded-full bg-amber-300/90 animate-pulse"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute right-32 top-1.5 w-1 h-1 rounded-full bg-white/70 animate-ping"
      />

      <div className="relative max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center pr-10">
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] sm:text-[11px] font-extrabold tracking-wide shadow-2xs">
          <Sparkles className="w-3 h-3 text-amber-300 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
          <span>2026 → 2027</span>
        </span>
        <p className="text-[11px] sm:text-xs font-medium text-blue-50 leading-snug">
          Toute l’équipe <strong className="font-bold text-white">Campus Market UIDT</strong> vous
          souhaite une excellente fin d’année et une nouvelle année pleine de réussite !
        </p>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer le message de fin d’année"
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-full text-blue-100 hover:text-white hover:bg-white/15 active:scale-90 transition-all"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
