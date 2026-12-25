'use client';

import { Handshake, Gift } from 'lucide-react';
import {
  DEFAULT_PARTNERS,
  PARTNER_CATEGORIES,
  getBecomePartnerWhatsappUrl,
  getPartnerContactWhatsappUrl,
} from '@/config/partners';
import { resolveMediaUrl } from '@/utils/image-compressor';

export interface PartnerItem {
  id: string;
  name: string;
  category?: string;
  category_label?: string;
  logo_url?: string | null;
  perk?: string | null;
  whatsapp?: string | null;
  is_active?: boolean;
}

export function PartnersSection({ partners }: { partners?: PartnerItem[] }) {
  const active =
    Array.isArray(partners) && partners.length > 0
      ? partners.filter((p) => p.is_active !== false)
      : (DEFAULT_PARTNERS as PartnerItem[]);

  const list = active.length > 0 ? active : (DEFAULT_PARTNERS as PartnerItem[]);
  const marqueeList = list.length > 1 ? [...list, ...list] : list;

  return (
    <section
      id="partners-section"
      aria-label="Partenaires officiels Campus Market"
      className="w-full py-4 space-y-3 overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading font-bold text-base text-slate-900 flex items-center gap-2">
          <Handshake className="w-4 h-4 text-emerald-600" />
          <span>Partenaires & Amicales</span>
        </h2>
        <a
          href={getBecomePartnerWhatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-primary hover:underline"
        >
          Devenir partenaire
        </a>
      </div>

      <div className="overflow-hidden">
        <div className="animate-marquee gap-3">
          {marqueeList.map((partner, idx) => {
            const logoUrl = resolveMediaUrl(partner.logo_url || '');
            const cat =
              PARTNER_CATEGORIES[
                (partner.category as keyof typeof PARTNER_CATEGORIES) || 'autre'
              ] || PARTNER_CATEGORIES.autre;
            const waUrl = getPartnerContactWhatsappUrl(partner);

            return (
              <a
                key={`${partner.id}-${idx}`}
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 w-56 bg-white rounded-2xl p-2.5 border border-slate-200/80 hover:border-primary/40 shadow-card flex items-center gap-2.5"
              >
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={partner.name}
                      className="max-w-full max-h-full object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="font-heading font-black text-primary text-sm">
                      {(partner.name?.[0] || 'P').toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-bold text-xs text-slate-900 truncate">
                    {partner.name}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {partner.category_label || cat.label}
                  </p>
                  {partner.perk && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-md max-w-full truncate">
                      <Gift className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{partner.perk}</span>
                    </span>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
