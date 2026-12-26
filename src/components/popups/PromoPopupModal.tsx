'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Layers, Plus, QrCode, Share2, X } from 'lucide-react';
import type { PromoPopup } from '@/services/popup-service';

function MiniQrPattern({ dark = true }: { dark?: boolean }) {
  const cls = dark ? 'bg-slate-900' : 'bg-white';
  const pattern = [
    1, 1, 1, 0, 1,
    1, 0, 1, 1, 0,
    1, 1, 1, 0, 1,
    0, 1, 0, 1, 1,
    1, 0, 1, 1, 0,
  ];
  return (
    <div
      className={`grid grid-cols-5 gap-[1.5px] p-1 rounded ${dark ? 'bg-white' : 'bg-slate-900'} shrink-0`}
      aria-hidden="true"
    >
      {pattern.map((v, idx) => (
        <span key={idx} className={`w-[3px] h-[3px] rounded-[0.5px] ${v ? cls : 'opacity-0'}`} />
      ))}
    </div>
  );
}

function PosterFanArtwork() {
  return (
    <div
      className="relative w-full h-64 sm:h-full min-h-[260px] flex items-center justify-center overflow-hidden select-none bg-gradient-to-br from-blue-50 via-indigo-50 to-amber-50/80 dark:bg-none dark:bg-[#1f1b4d]"
      aria-hidden="true"
    >
      {/* Halo subtil adaptatif */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-100"
        style={{
          background:
            'radial-gradient(circle at 28% 22%, rgba(59,130,246,0.22), transparent 56%), radial-gradient(circle at 76% 78%, rgba(250,204,21,0.18), transparent 52%)',
        }}
      />
      {/* Carte gauche lointaine (Magazine clair) */}
      <div className="hidden sm:flex flex-col justify-between w-[112px] h-[168px] rounded-xl bg-white shadow-xl border border-slate-200/80 p-2.5 absolute -rotate-[18deg] -translate-x-[102px] translate-y-2">
        <div className="space-y-1.5">
          <span className="inline-block px-1.5 py-0.5 rounded bg-slate-900 text-white text-[7px] font-black tracking-wider">
            MAGAZINE
          </span>
          <div className="w-full h-20 rounded-lg bg-gradient-to-br from-rose-100 via-orange-50 to-amber-100 flex items-center justify-center">
            <div className="w-9 h-11 rounded-md bg-rose-500/90 shadow-inner" />
          </div>
          <p className="text-[9px] font-black text-slate-900 leading-tight">Sac à main</p>
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-slate-100">
          <span className="text-[8px] font-extrabold text-primary">8 500 F</span>
          <MiniQrPattern />
        </div>
      </div>

      {/* Carte gauche intermédiaire (Teranga Wax) */}
      <div
        className="flex flex-col justify-between w-[118px] h-[178px] rounded-xl shadow-xl border border-amber-300/60 p-2.5 absolute -rotate-[10deg] -translate-x-[62px] sm:-translate-x-[58px] translate-y-1"
        style={{
          background:
            'repeating-linear-gradient(45deg, #f59e0b 0px, #f59e0b 8px, #b45309 8px, #b45309 16px)',
        }}
      >
        <div className="bg-[#fffbeb] rounded-lg p-2 flex-1 flex flex-col justify-between">
          <div>
            <span className="text-[7px] font-black uppercase tracking-wider text-amber-800">
              Teranga Wax
            </span>
            <div className="mt-1.5 w-full h-20 rounded-md bg-gradient-to-b from-amber-200 to-orange-100 flex items-center justify-center">
              <div className="w-10 h-10 rounded-full bg-amber-900/80 ring-2 ring-amber-400" />
            </div>
            <p className="text-[9px] font-black text-slate-900 mt-1.5 leading-tight">
              Tresses &amp; Coiffure
            </p>
          </div>
          <div className="flex items-center justify-between">
            <span className="px-1.5 py-0.5 rounded bg-amber-900 text-amber-200 text-[8px] font-black">
              4 000 F
            </span>
            <MiniQrPattern />
          </div>
        </div>
      </div>

      {/* Carte droite lointaine (Épure / Gourmet) */}
      <div className="hidden sm:flex flex-col justify-between w-[112px] h-[168px] rounded-xl bg-amber-50 shadow-xl border border-amber-200/80 p-2.5 absolute rotate-[18deg] translate-x-[102px] translate-y-2">
        <div className="space-y-1.5">
          <span className="inline-block px-1.5 py-0.5 rounded bg-amber-900 text-amber-100 text-[7px] font-black tracking-wider">
            GOURMET
          </span>
          <div className="w-full h-20 rounded-lg bg-gradient-to-br from-emerald-100 to-teal-100 flex items-center justify-center">
            <div className="w-10 h-7 rounded-full bg-amber-700/90 border-2 border-white shadow" />
          </div>
          <p className="text-[9px] font-black text-slate-900 leading-tight">Thieboudienne</p>
        </div>
        <div className="flex items-center justify-between pt-1 border-t border-amber-200/70">
          <span className="text-[8px] font-extrabold text-amber-900">1 500 F</span>
          <MiniQrPattern />
        </div>
      </div>

      {/* Carte droite intermédiaire (Street Drop) */}
      <div className="flex flex-col justify-between w-[118px] h-[178px] rounded-xl bg-gradient-to-br from-violet-700 via-purple-700 to-fuchsia-700 shadow-xl border border-white/25 p-2.5 absolute rotate-[10deg] translate-x-[62px] sm:translate-x-[58px] translate-y-1 text-white">
        <div className="space-y-1.5">
          <span className="inline-block px-1.5 py-0.5 rounded bg-white/20 text-[7px] font-black tracking-wider">
            STREET DROP
          </span>
          <div className="w-full h-20 rounded-lg bg-slate-950/35 flex items-center justify-center border border-white/15">
            <div className="w-10 h-9 rounded-lg bg-sky-400/90 -rotate-6 shadow-md" />
          </div>
          <p className="text-[9px] font-black leading-tight">Baskets Campus</p>
        </div>
        <div className="flex items-center justify-between">
          <span className="px-1.5 py-0.5 rounded bg-yellow-300 text-slate-950 text-[8px] font-black">
            12 000 F
          </span>
          <MiniQrPattern dark={false} />
        </div>
      </div>

      {/* Carte centrale vedette (Flash Promo) */}
      <div className="relative z-10 flex flex-col justify-between w-[144px] h-[216px] rounded-2xl bg-slate-950 shadow-[0_22px_50px_-10px_rgba(0,0,0,0.65)] border border-slate-700/80 p-3 text-white">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="w-4 h-4 rounded-full bg-white p-[1px] flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="/assets/logo.webp"
                alt=""
                className="w-full h-full object-contain"
              />
            </span>
            <span className="text-[7px] font-bold text-slate-300 truncate">Campus Market</span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 text-[6.5px] font-black">
            9:16
          </span>
        </div>

        <div className="w-full h-[94px] rounded-xl bg-gradient-to-br from-amber-100 via-amber-200 to-orange-100 flex items-center justify-center overflow-hidden my-1.5">
          {/* Illustration minimaliste style affiche */}
          <svg viewBox="0 0 80 80" className="w-16 h-16">
            <rect x="26" y="10" width="28" height="22" rx="8" fill="#1e293b" />
            <path d="M18 32 H62 L70 72 H10 Z" fill="#f59e0b" />
            <path d="M14 50 H66 L68 58 H12 Z" fill="#ea580c" />
            <rect x="26" y="16" width="28" height="6" rx="3" fill="#fde047" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-black leading-tight tracking-tight">Robe wax, taille M</p>
          <span className="inline-block px-2 py-0.5 rounded-full bg-yellow-400 text-slate-950 text-[10px] font-black tabular-nums">
            7 500 F
          </span>
          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800">
            <MiniQrPattern />
            <p className="text-[6.5px] text-slate-400 leading-tight flex-1">
              Scanne &amp; commande sur Campus Market
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const BULLET_ICONS = [Layers, Share2, QrCode];

interface PromoPopupModalProps {
  popup: PromoPopup;
  onDismiss: () => void;
  onCtaClick?: () => void;
}

export function PromoPopupModal({ popup, onDismiss, onCtaClick }: PromoPopupModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  const isExternal = /^https?:\/\//i.test(popup.cta_url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-popup-title"
      className="fixed inset-0 z-[70] bg-slate-950/50 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in"
      onClick={onDismiss}
    >
      <div
        className="relative w-full max-w-[740px] rounded-3xl overflow-hidden shadow-[0_28px_80px_-16px_rgba(15,23,42,0.28)] dark:shadow-[0_32px_90px_-16px_rgba(2,6,23,0.85)] border border-slate-200 dark:border-indigo-400/20 bg-white dark:bg-[#181642] grid grid-cols-1 sm:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Bouton fermer */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer la fenêtre"
          className="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-slate-100/90 hover:bg-slate-200 text-slate-700 dark:bg-white/10 dark:hover:bg-white/20 dark:text-slate-100 flex items-center justify-center transition-colors backdrop-blur-xs"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Visuel gauche */}
        <div className="relative bg-blue-50 dark:bg-[#1f1b4d] overflow-hidden border-b sm:border-b-0 sm:border-r border-slate-200/80 dark:border-indigo-400/15">
          {popup.artwork_variant === 'image' && popup.image_url ? (
            <img
              src={popup.image_url}
              alt={popup.title}
              className="w-full h-56 sm:h-full min-h-[240px] object-cover"
            />
          ) : (
            <PosterFanArtwork />
          )}
        </div>

        {/* Contenu droit */}
        <div className="bg-white dark:bg-[#181642] text-slate-900 dark:text-white p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="space-y-2 pr-7">
              {popup.eyebrow && (
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary dark:text-indigo-200/80">
                  {popup.eyebrow}
                </p>
              )}
              <h2
                id="promo-popup-title"
                className="font-heading font-extrabold text-2xl sm:text-[26px] leading-[1.12] tracking-tight text-slate-900 dark:text-white"
              >
                {popup.title}
              </h2>
              {popup.description && (
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-indigo-100/80 leading-relaxed">
                  {popup.description}
                </p>
              )}
            </div>

            {popup.bullets.length > 0 && (
              <ul className="space-y-2.5 pt-1">
                {popup.bullets.map((line, idx) => {
                  const Icon = BULLET_ICONS[idx % BULLET_ICONS.length];
                  return (
                    <li
                      key={`${idx}-${line}`}
                      className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-indigo-50"
                    >
                      <Icon className="w-4 h-4 text-primary dark:text-amber-300 shrink-0" />
                      <span>{line}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            {isExternal ? (
              <a
                href={popup.cta_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  onCtaClick?.();
                  onDismiss();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-blue-700 text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950 text-xs sm:text-sm font-extrabold transition-colors shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[2.6]" />
                <span>{popup.cta_label}</span>
              </a>
            ) : (
              <Link
                href={popup.cta_url}
                onClick={() => {
                  onCtaClick?.();
                  onDismiss();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-blue-700 text-white dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950 text-xs sm:text-sm font-extrabold transition-colors shadow-md"
              >
                <Plus className="w-4 h-4 stroke-[2.6]" />
                <span>{popup.cta_label}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-indigo-100/80 dark:hover:text-white underline underline-offset-4 transition-colors"
            >
              {popup.secondary_label || 'Plus tard'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
