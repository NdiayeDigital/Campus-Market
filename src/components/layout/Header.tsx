'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Heart, Search, User, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ThemeToggleButton } from '@/components/theme/ThemeToggle';

const END_DATE_ISO = '2027-01-06T23:59:59Z';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

const DARK_SPARK_PALETTE = [
  '#FDE68A', // or pâle
  '#FBBF24', // or chaleureux
  '#F59E0B', // ambre
  '#FFFFFF', // blanc pur
  '#93C5FD', // bleu ciel Campus Market
  '#60A5FA', // bleu lumineux
];

const LIGHT_SPARK_PALETTE = [
  '#1D4ED8', // bleu Campus Market
  '#2563EB', // bleu vif
  '#0284C7', // bleu azur
  '#D97706', // or profond (très lisible sur fond clair)
  '#F59E0B', // ambre vif
  '#B45309', // bronze doré
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    profile,
    cart,
    favorites,
    setCartOpen,
    setAuthModalOpen,
    searchQuery,
    setSearchQuery,
  } = useApp();

  const [festiveActive, setFestiveActive] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    try {
      setFestiveActive(Date.now() <= new Date(END_DATE_ISO).getTime());
    } catch {
      setFestiveActive(false);
    }
  }, []);

  // Animation Canvas 2D fluide 60 FPS, adaptée automatiquement au mode clair / sombre
  useEffect(() => {
    if (!festiveActive) return;
    const header = headerRef.current;
    const canvas = canvasRef.current;
    if (!header || !canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isDark = document.documentElement.classList.contains('dark');
    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains('dark');
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    let width = 0;
    let height = 0;
    let rafId = 0;
    let sparks: Spark[] = [];
    let lastBurstAt = 0;
    let burstIndex = 0;

    const resize = () => {
      const rect = header.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnBurst = (zone?: 'left' | 'right' | 'center-left' | 'center-right') => {
      const zones: Array<'left' | 'right' | 'center-left' | 'center-right'> = [
        'left',
        'right',
        'center-left',
        'center-right',
      ];
      const chosen = zone ?? zones[burstIndex % zones.length];
      burstIndex += 1;

      const isNarrow = width < 640;
      let cx = width * 0.15;
      if (isNarrow) {
        cx =
          chosen === 'right' || chosen === 'center-right'
            ? width * (0.76 + Math.random() * 0.18)
            : width * (0.06 + Math.random() * 0.2);
      } else if (chosen === 'left') {
        cx = width * (0.04 + Math.random() * 0.14);
      } else if (chosen === 'right') {
        cx = width * (0.82 + Math.random() * 0.14);
      } else if (chosen === 'center-left') {
        cx = width * (0.14 + Math.random() * 0.1);
      } else {
        cx = width * (0.76 + Math.random() * 0.1);
      }

      const cy = height * (0.18 + Math.random() * 0.56);
      const palette = isDark ? DARK_SPARK_PALETTE : LIGHT_SPARK_PALETTE;
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      const secondaryColor = isDark
        ? Math.random() > 0.35
          ? '#FFFFFF'
          : palette[Math.floor(Math.random() * palette.length)]
        : Math.random() > 0.4
          ? '#D97706'
          : palette[Math.floor(Math.random() * palette.length)];
      const count = isNarrow ? 16 : 26;

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = (isNarrow ? 0.6 : 0.85) + Math.random() * (isNarrow ? 1.25 : 1.7);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.18,
          alpha: isDark ? 0.95 : 0.78,
          decay: 0.011 + Math.random() * 0.011,
          size: 1.15 + Math.random() * 1.15,
          color: i % 3 === 0 ? secondaryColor : baseColor,
          trail: [{ x: cx, y: cy }],
        });
      }
    };

    resize();
    window.addEventListener('resize', resize);

    spawnBurst('left');
    spawnBurst('right');
    if (width >= 900) spawnBurst('center-right');
    lastBurstAt = performance.now();

    const tick = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      if (now - lastBurstAt > 1050 + Math.random() * 650) {
        spawnBurst();
        if (width >= 900 && Math.random() > 0.45) {
          spawnBurst();
        }
        lastBurstAt = now;
      }

      const nextSparks: Spark[] = [];
      for (const s of sparks) {
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 6) s.trail.shift();

        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.968;
        s.vy = s.vy * 0.968 + 0.016;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) continue;

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let i = 1; i < s.trail.length; i++) {
            ctx.lineTo(s.trail[i].x, s.trail[i].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = s.alpha * (isDark ? 0.36 : 0.28);
          ctx.lineWidth = s.size * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.fill();

        nextSparks.push(s);
      }

      ctx.globalAlpha = 1;
      sparks = nextSparks;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      themeObserver.disconnect();
    };
  }, [festiveActive]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (pathname !== '/' && value.trim()) {
      router.push('/');
    }
  };

  const displayName =
    profile?.role === 'amicale'
      ? profile.partner_name || profile.partner_region_or_ufr || profile.shop_name || 'Amicale'
      : profile?.shop_name || profile?.full_name || user?.email?.split('@')[0] || 'Compte';

  return (
    <header
      ref={headerRef}
      className={`sticky-gpu-top z-40 pt-safe isolate overflow-hidden transition-colors duration-300 ${
        festiveActive
          ? 'bg-gradient-to-r from-[#EFF6FF] via-[#DBEAFE] to-[#EFF6FF] text-slate-900 border-b border-blue-200/90 shadow-[0_4px_20px_rgba(29,78,216,0.08)] dark:from-[#050D24] dark:via-[#0B1F4D] dark:to-[#050D24] dark:text-white dark:border-amber-300/25 dark:shadow-[0_6px_28px_rgba(5,13,36,0.35)]'
          : 'glass-panel border-b border-slate-200/80'
      }`}
    >
      {/* Halo ambiant + Feux d'artifice Canvas 2D adaptés au mode clair et sombre */}
      {festiveActive && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.65)_0%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(29,78,216,0.42)_0%,transparent_72%)]"
          />
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full motion-reduce:hidden"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.18)_0%,rgba(239,246,255,0.28)_100%)] dark:bg-[linear-gradient(to_bottom,rgba(5,13,36,0.18)_0%,rgba(5,13,36,0.38)_100%)]"
          />
        </>
      )}

      {/* Ligne supérieure de vœux (permanente jusqu'au 6 janvier 2027) */}
      {festiveActive && (
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-2 pb-1 flex items-center justify-center text-center">
          <p className="text-[11px] sm:text-xs leading-snug text-slate-700 dark:text-blue-50/95 tracking-[0.01em]">
            <strong className="font-heading font-extrabold bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#B45309] dark:from-amber-200 dark:via-yellow-300 dark:to-amber-200 bg-clip-text text-transparent">
              Bonne année 2027
            </strong>
            <span className="hidden sm:inline mx-2 text-amber-600/80 dark:text-amber-300/75" aria-hidden="true">
              •
            </span>
            <span className="block sm:inline text-slate-700 dark:text-blue-100/95">
              Toute l’équipe{' '}
              <strong className="font-semibold text-slate-900 dark:text-white">
                Campus Market UIDT
              </strong>{' '}
              vous souhaite une année pleine de réussite
            </span>
          </p>
        </div>
      )}

      {/* Barre principale de navigation */}
      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 shrink-0 py-1">
          <img
            src="/assets/logo.webp"
            alt="Campus Market UIDT Thiès"
            className="h-9 sm:h-10 w-auto max-w-[138px] sm:max-w-[175px] object-contain block dark:hidden"
          />
          <img
            src="/assets/logo-dark.webp"
            alt="Campus Market UIDT Thiès"
            className="h-9 sm:h-10 w-auto max-w-[138px] sm:max-w-[175px] object-contain hidden dark:block"
          />
          <span className="sr-only">Campus Market UIDT Thiès</span>
        </Link>

        <div className="flex-1 max-w-md relative">
          <Search
            className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
              festiveActive ? 'text-slate-500 dark:text-blue-200/80' : 'text-slate-400'
            }`}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Rechercher un plat, vêtement, vendeur..."
            className={`w-full pl-9 pr-8 py-2 text-sm rounded-full transition-colors border ${
              festiveActive
                ? 'bg-white/85 hover:bg-white focus:bg-white text-slate-900 placeholder:text-slate-500 border-blue-200/80 focus:border-primary/50 focus:outline-none dark:bg-white/10 dark:hover:bg-white/15 dark:focus:bg-white/15 dark:text-white dark:placeholder:text-blue-200/75 dark:border-white/15 dark:focus:border-amber-300/60 backdrop-blur-xs'
                : 'bg-slate-100/90 hover:bg-slate-100 focus:bg-white border-transparent focus:border-primary/40'
            }`}
            aria-label="Rechercher sur Campus Market"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${
                festiveActive
                  ? 'text-slate-500 hover:text-slate-800 dark:text-blue-200 dark:hover:text-white'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              aria-label="Effacer la recherche"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggleButton
            className={
              festiveActive
                ? 'p-2 rounded-full text-slate-700 hover:bg-blue-900/10 dark:text-blue-100 dark:hover:text-white dark:hover:bg-white/15 transition-colors'
                : undefined
            }
          />

          <Link
            href="/?favorites=1"
            className={`relative p-2 rounded-full transition-colors ${
              festiveActive
                ? 'text-slate-700 hover:bg-blue-900/10 dark:text-blue-100 dark:hover:text-white dark:hover:bg-white/15'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            aria-label="Favoris"
          >
            <Heart className="w-5 h-5" />
            {favorites.count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {favorites.count}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className={`relative p-2 rounded-full transition-colors ${
              festiveActive
                ? 'text-slate-700 hover:bg-blue-900/10 dark:text-blue-100 dark:hover:text-white dark:hover:bg-white/15'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            aria-label="Ouvrir le panier"
          >
            <ShoppingBag className="w-5 h-5" />
            {cart.count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white dark:bg-amber-400 dark:text-slate-950 text-[10px] font-bold flex items-center justify-center">
                {cart.count}
              </span>
            )}
          </button>

          {user ? (
            <Link
              href={
                profile?.role === 'superadmin'
                  ? '/admin'
                  : profile?.role === 'vendeur'
                    ? '/seller'
                    : profile?.role === 'amicale'
                      ? '/amicale'
                      : '/profile'
              }
              className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                festiveActive
                  ? 'bg-white/85 hover:bg-white text-primary border border-blue-200/80 dark:bg-white/15 dark:hover:bg-white/25 dark:text-white dark:border-white/20 backdrop-blur-xs'
                  : 'bg-primary-light text-primary hover:bg-blue-100'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{displayName}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                festiveActive
                  ? 'bg-primary hover:bg-primary-hover text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950 shadow-sm'
                  : 'bg-primary text-white hover:bg-primary-hover'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Connexion</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
