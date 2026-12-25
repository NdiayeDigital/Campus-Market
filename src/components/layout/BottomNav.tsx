'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, CalendarDays, Building2, Package, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function BottomNav() {
  const pathname = usePathname();
  const { user, profile, setAuthModalOpen } = useApp();

  const accountHref =
    profile?.role === 'superadmin'
      ? '/admin'
      : profile?.role === 'vendeur'
        ? '/seller'
        : '/profile';

  const items = [
    { href: '/', label: 'Accueil', icon: Home, active: pathname === '/' },
    { href: '/housing', label: 'Logements', icon: Building2, active: pathname.startsWith('/housing') },
    { href: '/events', label: 'Événements', icon: CalendarDays, active: pathname.startsWith('/events') },
    { href: '/orders', label: 'Commandes', icon: Package, active: pathname.startsWith('/orders') },
  ];

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed-gpu-bottom z-40 sm:hidden glass-panel border-t border-slate-200/80 pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                item.active ? 'text-primary font-semibold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user ? (
          <Link
            href={accountHref}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              pathname.startsWith('/profile') ||
              pathname.startsWith('/seller') ||
              pathname.startsWith('/admin')
                ? 'text-primary font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="w-5 h-5" />
            <span>Compte</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 hover:text-slate-800"
          >
            <User className="w-5 h-5" />
            <span>Connexion</span>
          </button>
        )}
      </div>
    </nav>
  );
}
