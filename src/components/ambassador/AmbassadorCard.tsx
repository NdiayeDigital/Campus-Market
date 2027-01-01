'use client';

import { useEffect, useState } from 'react';
import { Award, Check, Copy, ExternalLink, Hourglass, Loader2, Share2 } from 'lucide-react';
import {
  fetchMyAmbassadorStats,
  requestAmbassadorStatus,
} from '@/services/ambassador-service';
import { getAmbassadorReferralUrl, getAmbassadorWhatsAppShareUrl } from '@/utils/share';
import { SUPPORT_CONFIG } from '@/config/support';

interface AmbassadorStats {
  approved?: boolean;
  period_month?: string;
  bonus_label?: string | null;
  is_paid?: boolean;
  inscrits_count?: number;
  active_buyers_count?: number;
  paid_sellers_count?: number;
  points_sargal?: number;
}

interface AmbassadorCardProps {
  profile: Record<string, unknown> | null;
  onProfileUpdated: () => Promise<unknown>;
}

export function AmbassadorCard({ profile, onProfileUpdated }: AmbassadorCardProps) {
  const status = String(profile?.ambassador_status || 'none').toLowerCase();
  const code = String(profile?.ambassador_code || '');

  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<AmbassadorStats | null>(null);

  useEffect(() => {
    let active = true;
    if (status === 'approved') {
      fetchMyAmbassadorStats()
        .then((res) => {
          if (active && res && (res as AmbassadorStats).approved) {
            setStats(res as AmbassadorStats);
          }
        })
        .catch(() => {
          // Stats facultatives
        });
    }
    return () => {
      active = false;
    };
  }, [status]);

  const handleRequest = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await requestAmbassadorStatus();
      await onProfileUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible d'envoyer votre demande ambassadeur.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!code) return;
    const url = getAmbassadorReferralUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignoré
    }
  };

  if (status === 'approved') {
    const referralUrl = getAmbassadorReferralUrl(code);
    const whatsappShareUrl = getAmbassadorWhatsAppShareUrl(code);
    const whatsappGroupUrl = SUPPORT_CONFIG.ambassadorsWhatsappGroupUrl || '';

    return (
      <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <Award className="w-3.5 h-3.5" />
              Programme Ambassadeurs
            </span>
            <p className="font-heading font-extrabold text-lg text-slate-900 mt-0.5 tracking-wide">
              {code || 'CODE ACTIF'}
            </p>
            <p className="text-[11px] text-slate-500 truncate" title={referralUrl}>
              {referralUrl}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copié !' : 'Copier le lien'}</span>
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>

        {whatsappGroupUrl && (
          <a
            href={whatsappGroupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Rejoindre le groupe WhatsApp Ambassadeurs</span>
          </a>
        )}

        {stats && (
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-500">
                Suivi du mois ({stats.period_month || ''})
              </span>
              <div className="flex items-center gap-1.5">
                {stats.bonus_label && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    {stats.bonus_label}
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    stats.is_paid
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {stats.is_paid ? 'Versée' : 'En cours'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-500 block">Inscrits</span>
                <strong className="font-heading text-base text-slate-900 tabular-nums">
                  {Number(stats.inscrits_count || 0)}
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-500 block">Acheteurs actifs</span>
                <strong className="font-heading text-base text-slate-900 tabular-nums">
                  {Number(stats.active_buyers_count || 0)}
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-[10px] text-slate-500 block">Vendeurs payants</span>
                <strong className="font-heading text-base text-slate-900 tabular-nums">
                  {Number(stats.paid_sellers_count || 0)}
                </strong>
              </div>
              <div className="p-2.5 rounded-xl bg-primary-light border border-blue-200">
                <span className="text-[10px] text-primary font-semibold block">Points Sargal</span>
                <strong className="font-heading text-base text-primary tabular-nums">
                  {Number(stats.points_sargal || 0)} pts
                </strong>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (status === 'pending') {
    return (
      <section className="bg-amber-50/70 rounded-2xl sm:rounded-3xl border border-amber-200 p-4 sm:p-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Hourglass className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-heading font-bold text-sm text-amber-950">
            Demande ambassadeur en attente
          </h2>
          <p className="text-xs text-amber-800">
            Notre équipe valide votre profil très bientôt. Vous recevrez votre code de parrainage dès validation.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
          <Award className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="font-heading font-bold text-sm text-slate-900">
            Programme Ambassadeurs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-snug">
            Recommandez Campus Market à vos amis sur le campus et gagnez des points Sargal.
          </p>
          {error && <p className="text-xs text-rose-600 font-semibold mt-1">{error}</p>}
        </div>
      </div>
      <button
        type="button"
        disabled={submitting}
        onClick={handleRequest}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
      >
        {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>Devenir ambassadeur</span>
      </button>
    </section>
  );
}
