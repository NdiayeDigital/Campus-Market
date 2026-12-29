'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Heart, Search, User, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ThemeToggleButton } from '@/components/theme/ThemeToggle';

const NY_END_DATE_ISO = '2027-01-06T23:59:59Z';

function FireworkBurstSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      fill="none"
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g strokeLinecap="round" strokeWidth="2.2">
        <line x1="32" y1="6" x2="32" y2="16" stroke="#FBBF24" />
        <line x1="32" y1="48" x2="32" y2="58" stroke="#FBBF24" />
        <line x1="6" y1="32" x2="16" y2="32" stroke="#1D4ED8" />
        <line x1="48" y1="32" x2="58" y2="32" stroke="#1D4ED8" />
        <line x1="13.5" y1="13.5" x2="20.5" y2="20.5" stroke="#38BDF8" />
        <line x1="43.5" y1="43.5" x2="50.5" y2="50.5" stroke="#38BDF8" />
        <line x1="50.5" y1="13.5" x2="43.5" y2="20.5" stroke="#F59E0B" />
        <line x1="20.5" y1="43.5" x2="13.5" y2="50.5" stroke="#F59E0B" />
      </g>
      <circle cx="32" cy="32" r="3" fill="#FBBF24" />
      <circle cx="32" cy="4" r="1.6" fill="#FDE68A" />
      <circle cx="60" cy="32" r="1.5" fill="#60A5FA" />
      <circle cx="32" cy="60" r="1.5" fill="#FDE68A" />
      <circle cx="4" cy="32" r="1.5" fill="#60A5FA" />
    </svg>
  );
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [showNewYear, setShowNewYear] = useState(false);

  useEffect(() => {
    try {
      setShowNewYear(Date.now() <= new Date(NY_END_DATE_ISO).getTime());
    } catch {
      setShowNewYear(false);
    }
  }, []);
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
    <header className="sticky-gpu-top z-40 glass-panel border-b border-slate-200/80 pt-safe relative overflow-hidden">
      {/* Feux d'artifice et étincelles confinés au header (thème Nouvel An 2027) */}
      {showNewYear && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden"
        >
          <FireworkBurstSvg className="cm-firework absolute -top-2 left-[14%] w-12 h-12 opacity-60" />
          <FireworkBurstSvg className="cm-firework cm-firework-delay-1 absolute -bottom-2 left-[46%] w-11 h-11 opacity-55" />
          <FireworkBurstSvg className="cm-firework cm-firework-delay-2 absolute -top-1 right-[24%] w-12 h-12 opacity-60" />
          <FireworkBurstSvg className="cm-firework cm-firework-delay-3 absolute bottom-0 right-[6%] w-10 h-10 opacity-50" />
          <span className="cm-twinkle absolute top-2 left-[28%] w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span className="cm-twinkle cm-twinkle-delay-1 absolute bottom-2 left-[60%] w-1.5 h-1.5 rounded-full bg-sky-400" />
          <span className="cm-twinkle cm-twinkle-delay-2 absolute top-3 right-[16%] w-1.5 h-1.5 rounded-full bg-amber-300" />
        </div>
      )}

      {/* Ligne scintillante subtile thème Nouvel An */}
      {showNewYear && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[linear-gradient(90deg,transparent_0%,#1D4ED8_25%,#FBBF24_50%,#1D4ED8_75%,transparent_100%)] bg-[length:200%_100%] animate-shimmer motion-reduce:animate-none opacity-85"
        />
      )}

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
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Rechercher un plat, vêtement, vendeur..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-primary/40 rounded-full transition-colors"
            aria-label="Rechercher sur Campus Market"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Effacer la recherche"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Vœux Nouvel An intégrés avec mini feu d'artifice animé */}
        {showNewYear && (
          <div className="hidden lg:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-light/90 border border-amber-300/70 shadow-2xs shrink-0">
            <FireworkBurstSvg className="w-5 h-5 cm-firework" />
            <span className="text-xs font-heading font-extrabold bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#D97706] dark:from-amber-200 dark:via-yellow-300 dark:to-sky-300 bg-clip-text text-transparent whitespace-nowrap">
              Bonne année 2027
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggleButton />

          <Link
            href="/?favorites=1"
            className="relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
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
            className="relative p-2 rounded-full text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Ouvrir le panier"
          >
            <ShoppingBag className="w-5 h-5" />
            {cart.count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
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
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-semibold hover:bg-blue-100 transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{displayName}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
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
