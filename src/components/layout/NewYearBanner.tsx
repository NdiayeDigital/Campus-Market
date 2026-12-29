'use client';

import { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';

const DISMISS_KEY = 'cm_new_year_banner_2026_dismissed';
const END_DATE_ISO = '2027-01-06T23:59:59Z';

function MarqueeItem() {
  return (
    <div className="flex items-center gap-3 pr-12 shrink-0 whitespace-nowrap">
      <span className="inline-flex h-2 w-2 rounded-full bg-amber-300 animate-ping motion-reduce:animate-none" />
      <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent font-extrabold tracking-wide text-[11px] sm:text-xs">
        🎉 BONNE FIN D’ANNÉE 2026 &amp; BONNE ANNÉE 2027 !
      </span>
      <span className="text-blue-200/60" aria-hidden="true">
        •
      </span>
      <span className="text-[11px] sm:text-xs font-medium text-blue-50">
        Toute l’équipe <strong className="font-bold text-white">Campus Market UIDT</strong> vous
        souhaite santé, succès et belles réussites !
      </span>
      <Sparkles
        className="w-3.5 h-3.5 text-amber-300 animate-pulse motion-reduce:animate-none"
        aria-hidden="true"
      />
    </div>
  );
}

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
      className={`group relative overflow-hidden border-b border-amber-300/30 bg-gradient-to-r from-[#0B1F4D] via-[#1D4ED8] to-[#0B1F4D] text-white shadow-[0_2px_18px_rgba(29,78,216,0.35)] transition-all duration-300 ease-out motion-reduce:transition-none ${
        entered && !closing
          ? 'translate-y-0 opacity-100 max-h-14'
          : '-translate-y-2 opacity-0 max-h-0'
      }`}
    >
      {/* Reflet diagonal fluide */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,0.16)_50%,transparent_75%)] bg-[length:220%_100%] animate-shimmer motion-reduce:animate-none"
      />

      {/* Ruban défilant fluide (pause au survol) */}
      <div className="relative overflow-hidden py-2 pr-10">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
          <MarqueeItem />
          <MarqueeItem />
          <MarqueeItem />
          <MarqueeItem />
        </div>
      </div>

      {/* Bouton fermer */}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Fermer la bannière du Nouvel An"
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-[#0B1F4D]/70 hover:bg-white/20 text-blue-100 hover:text-white backdrop-blur-xs transition-all"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
