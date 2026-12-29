'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ShoppingBag, Heart, Search, User, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ThemeToggleButton } from '@/components/theme/ThemeToggle';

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
      {/* Ligne scintillante subtile thème Nouvel An */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-[linear-gradient(90deg,transparent_0%,#1D4ED8_25%,#FBBF24_50%,#1D4ED8_75%,transparent_100%)] bg-[length:200%_100%] animate-shimmer motion-reduce:animate-none opacity-80"
      />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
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
