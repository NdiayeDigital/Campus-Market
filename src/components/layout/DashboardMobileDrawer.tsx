'use client';

import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { getFallbackStorageUrl } from '@/utils/image-compressor';

export interface DrawerNavItem {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeTone?: string;
}

export interface DrawerNavGroup {
  group: string;
  items: DrawerNavItem[];
}

export interface DrawerFooterLink {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

interface DashboardMobileDrawerProps {
  variant?: 'primary' | 'dark' | 'light';
  title: string;
  subtitle?: string;
  logoUrl?: string | null;
  HeaderIcon: ComponentType<{ className?: string }>;
  activeId: string;
  activeLabel: string;
  activeBadge?: number | string;
  ActiveIcon?: ComponentType<{ className?: string }>;
  groups: DrawerNavGroup[];
  onSelect: (id: string) => void;
  footerLinks?: DrawerFooterLink[];
  onSignOut?: () => void;
  rightSlot?: ReactNode;
  triggerBreakpointClass?: string;
}

export function DashboardMobileDrawer({
  variant = 'light',
  title,
  subtitle,
  logoUrl,
  HeaderIcon,
  activeId,
  activeLabel,
  activeBadge,
  ActiveIcon,
  groups,
  onSelect,
  footerLinks = [],
  onSignOut,
  rightSlot,
  triggerBreakpointClass = 'lg:hidden',
}: DashboardMobileDrawerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [topOffset, setTopOffset] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  useEffect(() => {
    if (!open) return;

    const updateTopOffset = () => {
      const siteHeader = document.querySelector('header');
      if (siteHeader) {
        const rect = siteHeader.getBoundingClientRect();
        setTopOffset(Math.max(0, Math.round(rect.bottom)));
      } else {
        setTopOffset(0);
      }
    };

    updateTopOffset();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updateTopOffset);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updateTopOffset);
    };
  }, [open]);

  const handleClose = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setOpen(false);
  };

  const handlePick = (id: string) => {
    handleClose();
    onSelect(id);
  };

  const barTheme =
    variant === 'primary'
      ? 'bg-primary text-white border-primary-dark/30 shadow-sm'
      : variant === 'dark'
        ? 'bg-slate-950 text-white border-slate-800 shadow-sm'
        : 'bg-white text-slate-900 border-slate-200/90 shadow-xs';

  const triggerBtnTheme =
    variant === 'primary'
      ? 'bg-white/15 hover:bg-white/25 text-white'
      : variant === 'dark'
        ? 'bg-white/10 hover:bg-white/20 text-white'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-800';

  const badgePillTheme =
    variant === 'primary'
      ? 'bg-white/20 text-white'
      : variant === 'dark'
        ? 'bg-white/15 text-amber-300'
        : 'bg-primary-light text-primary';

  const drawerTheme =
    variant === 'primary'
      ? 'bg-primary text-white border-r border-primary-dark/40'
      : variant === 'dark'
        ? 'bg-slate-950 text-slate-100 border-r border-slate-800'
        : 'bg-white text-slate-900 border-r border-slate-200';

  const isDarkSurface = variant === 'primary' || variant === 'dark';

  const groupTitleCls =
    variant === 'primary'
      ? 'text-blue-200/80'
      : variant === 'dark'
        ? 'text-slate-500'
        : 'text-slate-400';

  const dividerCls =
    variant === 'primary'
      ? 'border-white/15'
      : variant === 'dark'
        ? 'border-slate-800/90'
        : 'border-slate-100';

  const iconBoxCls =
    variant === 'primary'
      ? 'bg-white/15 border-white/25 text-white'
      : variant === 'dark'
        ? 'bg-white/10 border-white/15 text-amber-300'
        : 'bg-primary-light border-blue-200 text-primary';

  const drawerPortal =
    mounted &&
    createPortal(
      <div
        className={`${triggerBreakpointClass} fixed inset-x-0 bottom-0 z-[120] transition-opacity duration-200 ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        style={{ top: `${topOffset}px` }}
        inert={!open || undefined}
      >
        {/* Fond sombre flouté sous le header */}
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={handleClose}
          aria-label="Fermer le menu"
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px] cursor-default"
        />

        {/* Panneau latéral coulissant sous le header (le header reste toujours visible) */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={`Menu ${title}`}
          className={`absolute inset-y-0 left-0 w-[285px] max-w-[85vw] flex flex-col shadow-2xl transform transition-transform duration-300 ease-out pb-safe ${drawerTheme} ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* En-tête du tiroir */}
          <div className={`px-4 py-4 border-b flex items-center justify-between gap-2 ${dividerCls}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${iconBoxCls}`}
              >
                {logoUrl && !logoFailed ? (
                  <img
                    src={logoUrl}
                    alt={title}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.r2fb) {
                        target.dataset.r2fb = '1';
                        const fb = getFallbackStorageUrl(logoUrl);
                        if (fb && fb !== logoUrl) {
                          target.src = fb;
                          return;
                        }
                      }
                      setLogoFailed(true);
                    }}
                    className="w-full h-full object-cover bg-white"
                  />
                ) : (
                  <HeaderIcon className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  className={`font-heading font-extrabold text-sm leading-tight truncate ${
                    isDarkSurface ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {title}
                </p>
                {subtitle && (
                  <p
                    className={`text-[11px] truncate ${
                      variant === 'primary'
                        ? 'text-blue-100'
                        : variant === 'dark'
                          ? 'text-slate-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu"
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer ${triggerBtnTheme}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation groupée */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {groups.map((section) => (
              <div key={section.group} className="space-y-1">
                <p
                  className={`px-3 text-[10px] font-bold uppercase tracking-wider mb-1.5 ${groupTitleCls}`}
                >
                  {section.group}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.id === activeId;
                  const itemCls =
                    variant === 'primary'
                      ? active
                        ? 'bg-white text-primary font-bold shadow-xs'
                        : 'text-blue-50 hover:bg-white/10 hover:text-white'
                      : variant === 'dark'
                        ? active
                          ? 'bg-amber-400 text-slate-950 font-bold shadow-xs'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        : active
                          ? 'bg-primary text-white font-bold shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100';

                  const badgeCls = item.badgeTone
                    ? item.badgeTone
                    : variant === 'primary'
                      ? active
                        ? 'bg-primary/15 text-primary'
                        : 'bg-white/20 text-white'
                      : variant === 'dark'
                        ? active
                          ? 'bg-slate-950/20 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                        : active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-700';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handlePick(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer ${itemCls}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center ${badgeCls}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Pied de tiroir : liens rapides + déconnexion */}
          {(footerLinks.length > 0 || onSignOut) && (
            <div className={`px-3 py-3 border-t space-y-1 ${dividerCls}`}>
              {footerLinks.map((lnk) => {
                const LIcon = lnk.icon;
                return (
                  <Link
                    key={lnk.href}
                    href={lnk.href}
                    onClick={() => setOpen(false)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      variant === 'primary'
                        ? 'text-blue-50 hover:bg-white/10 hover:text-white'
                        : variant === 'dark'
                          ? 'text-slate-300 hover:bg-white/10 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <LIcon className="w-4 h-4 shrink-0 opacity-85" />
                      <span>{lnk.label}</span>
                    </span>
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </Link>
                );
              })}

              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSignOut();
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    variant === 'primary'
                      ? 'bg-white/10 hover:bg-rose-500/80 text-white'
                      : variant === 'dark'
                        ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                  }`}
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Déconnexion</span>
                </button>
              )}
            </div>
          )}
        </aside>
      </div>,
      document.body,
    );

  return (
    <>
      {/* Barre compacte mobile avec bouton hamburger */}
      <div
        className={`${triggerBreakpointClass} w-full flex items-center justify-between gap-2 rounded-2xl border px-2.5 py-2 ${barTheme}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`Ouvrir le menu ${title}`}
            aria-expanded={open}
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer ${triggerBtnTheme}`}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex items-center gap-2">
            {ActiveIcon && <ActiveIcon className="w-4 h-4 shrink-0 opacity-85" />}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-sm leading-tight truncate">
                  {activeLabel}
                </span>
                {activeBadge !== undefined && (
                  <span
                    className={`shrink-0 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold tabular-nums flex items-center justify-center ${badgePillTheme}`}
                  >
                    {activeBadge}
                  </span>
                )}
              </div>
              <p
                className={`text-[10px] leading-tight truncate ${
                  variant === 'primary'
                    ? 'text-blue-100/85'
                    : variant === 'dark'
                      ? 'text-slate-400'
                      : 'text-slate-500'
                }`}
              >
                {title}
              </p>
            </div>
          </div>
        </div>

        {rightSlot ? <div className="shrink-0 flex items-center gap-1.5">{rightSlot}</div> : null}
      </div>

      {drawerPortal}
    </>
  );
}
