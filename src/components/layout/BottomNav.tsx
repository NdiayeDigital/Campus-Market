'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  CalendarDays,
  ChevronRight,
  Home,
  Megaphone,
  Package,
  Plus,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function BottomNav() {
  const pathname = usePathname();
  const { user, profile, setAuthModalOpen } = useApp();
  const [publishOpen, setPublishOpen] = useState(false);

  useEffect(() => {
    setPublishOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!publishOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPublishOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [publishOpen]);

  const accountHref =
    profile?.role === 'superadmin'
      ? '/admin'
      : profile?.role === 'vendeur'
        ? '/seller'
        : '/profile';

  const accountActive =
    pathname.startsWith('/profile') ||
    pathname.startsWith('/seller') ||
    pathname.startsWith('/admin');

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="fixed-gpu-bottom z-40 sm:hidden glass-panel border-t border-slate-200/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center px-1">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              pathname === '/'
                ? 'text-primary font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Accueil</span>
          </Link>

          <Link
            href="/housing"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              pathname.startsWith('/housing')
                ? 'text-primary font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="w-5 h-5" />
            <span>Logements</span>
          </Link>

          {/* Bouton central + (Publier) */}
          <button
            type="button"
            onClick={() => setPublishOpen((prev) => !prev)}
            aria-label="Publier un produit, un logement ou une annonce"
            aria-haspopup="dialog"
            aria-expanded={publishOpen}
            className="flex flex-col items-center justify-center gap-0.5 group cursor-pointer focus-visible:outline-none"
          >
            <span className="w-11 h-11 -mt-5 rounded-full bg-primary hover:bg-primary-hover text-white flex items-center justify-center shadow-lg shadow-primary/30 ring-4 ring-white transition-transform duration-200 group-active:scale-95 group-focus-visible:ring-primary/40">
              <Plus
                className={`w-5 h-5 transition-transform duration-200 ${
                  publishOpen ? 'rotate-45' : ''
                }`}
              />
            </span>
            <span className="text-[10px] font-bold leading-none text-primary">
              Publier
            </span>
          </button>

          <Link
            href="/orders"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              pathname.startsWith('/orders')
                ? 'text-primary font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Commandes</span>
          </Link>

          {user ? (
            <Link
              href={accountHref}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                accountActive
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

      {/* Menu rapide de publication */}
      {publishOpen && (
        <div
          className="fixed inset-0 z-50 sm:hidden bg-slate-900/55 backdrop-blur-xs flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPublishOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-publish-menu-title"
            className="w-full bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 overflow-hidden pb-safe"
          >
            <div className="px-5 pt-3 pb-4 border-b border-slate-100 space-y-2">
              <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto" />
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2
                    id="mobile-publish-menu-title"
                    className="font-heading font-extrabold text-base text-slate-900"
                  >
                    Que souhaitez-vous publier ?
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Choisissez un type de publication sur Campus Market
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPublishOpen(false)}
                  aria-label="Fermer le menu de publication"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-2.5">
              <Link
                href="/seller"
                onClick={() => setPublishOpen(false)}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 hover:border-primary/40 hover:bg-blue-50/40 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Tag className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-bold text-sm text-slate-900">
                    Publier un produit
                  </p>
                  <p className="text-xs text-slate-500 leading-snug">
                    Ajoutez un article dans votre boutique étudiante.
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>

              <Link
                href="/housing"
                onClick={() => setPublishOpen(false)}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 hover:border-teal-400/60 hover:bg-teal-50/50 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200/70 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-bold text-sm text-slate-900">
                    Proposer un logement
                  </p>
                  <p className="text-xs text-slate-500 leading-snug">
                    Chambre, studio ou colocation pour étudiants UIDT.
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>

              <Link
                href="/student-ad"
                onClick={() => setPublishOpen(false)}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-slate-200 hover:border-amber-400/60 hover:bg-amber-50/50 transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200/70 flex items-center justify-center shrink-0">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-bold text-sm text-slate-900">
                    Passer une annonce (250 F)
                  </p>
                  <p className="text-xs text-slate-500 leading-snug">
                    Bannière mise en avant pendant 5 jours sur l’accueil.
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>

              <Link
                href="/events"
                onClick={() => setPublishOpen(false)}
                className="flex items-center justify-center gap-1.5 pt-2 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Voir aussi les événements du campus</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
