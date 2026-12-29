'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  BadgeCheck,
  Check,
  Copy,
  HeartHandshake,
  Loader2,
  MessageCircle,
  Search,
  Share2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  DONATION_CATEGORIES,
  fetchActiveDonations,
  fetchPublicDonationDonors,
  submitDonationPledge,
} from '@/services/campus-life-service';
import { formatSenegalPhone } from '@/utils/security';
import { getDonationWhatsAppShareUrl } from '@/utils/share';

interface PartnerMeta {
  id?: string;
  name?: string;
  logo_url?: string | null;
  whatsapp_phone?: string;
  wave_phone?: string;
  om_phone?: string;
  is_verified?: boolean;
  region_or_ufr?: string;
}

interface DonationCampaign {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  banner_url?: string | null;
  goal_amount_fcfa?: number;
  contact_name?: string;
  contact_whatsapp?: string;
  payment_wave_phone?: string;
  payment_om_phone?: string;
  payment_instructions?: string;
  status?: string;
  ends_at?: string | null;
  created_at?: string;
  confirmed_amount_fcfa?: number;
  confirmed_count?: number;
  pending_count?: number;
  partner?: PartnerMeta | null;
}

interface PublicDonor {
  donor_display_name?: string;
  amount_fcfa?: number;
  message?: string;
  created_at?: string;
}

const categoryEntries = Object.entries(DONATION_CATEGORIES) as Array<
  [string, { id: string; label: string; icon?: string }]
>;

export function CampusDonationsClient() {
  const searchParams = useSearchParams();
  const initialId = searchParams?.get('id') || '';

  const [donations, setDonations] = useState<DonationCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeCampaign, setActiveCampaign] = useState<DonationCampaign | null>(null);
  const [donors, setDonors] = useState<PublicDonor[]>([]);
  const [loadingDonors, setLoadingDonors] = useState(false);

  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [amountFcfa, setAmountFcfa] = useState('1000');
  const [paymentMethod, setPaymentMethod] = useState<'wave' | 'om' | 'cash'>('wave');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    reference: string;
    donorName: string;
    amountFcfa: number;
    campaign: DonationCampaign;
  } | null>(null);

  const openCampaign = async (campaign: DonationCampaign) => {
    setActiveCampaign(campaign);
    setReceipt(null);
    setFormError(null);
    setDonors([]);
    setLoadingDonors(true);
    try {
      const list = (await fetchPublicDonationDonors(campaign.id)) as PublicDonor[];
      setDonors(Array.isArray(list) ? list : []);
    } catch {
      setDonors([]);
    } finally {
      setLoadingDonors(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchActiveDonations()
      .then((res: DonationCampaign[]) => {
        if (!active) return;
        const rows = Array.isArray(res) ? res : [];
        setDonations(rows);
        if (initialId) {
          const found = rows.find((d) => d.id === initialId);
          if (found) openCampaign(found);
        }
      })
      .catch(() => {
        if (active) setDonations([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialId]);

  useEffect(() => {
    if (!activeCampaign) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCampaign(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCampaign]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return donations.filter((d) => {
      if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;
      if (!q) return true;
      return [d.title, d.description, d.partner?.name, d.partner?.region_or_ufr]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [donations, selectedCategory, searchQuery]);

  const handleCopy = async (key: string, value: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard indisponible
    }
  };

  const getCoords = (c: DonationCampaign) => ({
    contactName: c.contact_name || c.partner?.name || 'Trésorerie Amicale',
    whatsapp: c.contact_whatsapp || c.partner?.whatsapp_phone || '',
    wave: c.payment_wave_phone || c.partner?.wave_phone || '',
    om: c.payment_om_phone || c.partner?.om_phone || '',
    instructions: c.payment_instructions || '',
  });

  const handleSubmitPledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampaign) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const inserted = (await submitDonationPledge({
        donationId: activeCampaign.id,
        donorName,
        donorPhone,
        amountFcfa: Number(amountFcfa) || 0,
        isAnonymous,
        paymentMethod,
        message,
      })) as { reference?: string };
      setReceipt({
        reference: inserted?.reference || 'DON-OK',
        donorName: isAnonymous ? 'Donateur anonyme' : donorName.trim(),
        amountFcfa: Math.max(0, parseInt(amountFcfa, 10) || 0),
        campaign: activeCampaign,
      });
      setDonorName('');
      setDonorPhone('');
      setMessage('');
      setIsAnonymous(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Impossible d’enregistrer votre promesse de don.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 space-y-5 overflow-x-clip">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">
              Dons & Solidarité Amicales
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Soutenez directement les caisses sociales des amicales vérifiées de l’UIDT Thiès.
            </p>
          </div>
        </div>
        <Link
          href="/amicale"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100/70 border border-rose-200 text-rose-700 text-xs font-bold shrink-0 w-fit"
        >
          Espace Amicale
        </Link>
      </div>

      {/* Bandeau confiance */}
      <div className="rounded-2xl bg-white border border-slate-200/80 px-4 py-3 flex items-center gap-2.5 text-xs text-slate-600">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          <strong className="text-slate-900">0% commission</strong> — Transfert direct vers le
          numéro Wave / Orange Money officiel de l’amicale vérifiée.
        </span>
      </div>

      {/* Recherche & filtres */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une collecte, une amicale ou une UFR…"
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-primary/40"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              selectedCategory === 'all'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Toutes ({donations.length})
          </button>
          {categoryEntries.map(([id, meta]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedCategory(id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                selectedCategory === id
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {meta?.label || id}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des campagnes */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-3xl shimmer-placeholder" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-2">
          <HeartHandshake className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-800">Aucune collecte active</p>
          <p className="text-xs text-slate-500">
            Les campagnes solidaires des amicales vérifiées de l’UIDT apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((d) => {
            const catLabel =
              (DONATION_CATEGORIES as Record<string, { label?: string }>)[d.category || 'social']
                ?.label || 'Solidarité';
            const collected = Number(d.confirmed_amount_fcfa) || 0;
            const goal = Number(d.goal_amount_fcfa) || 0;
            const pct = goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;
            const waUrl = getDonationWhatsAppShareUrl(d);
            return (
              <article
                key={d.id}
                className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden flex flex-col justify-between shadow-card hover:border-rose-300 transition-colors"
              >
                <div>
                  {d.banner_url && (
                    <div className="aspect-video w-full bg-slate-100 overflow-hidden">
                      <img
                        src={d.banner_url}
                        alt={d.title || 'Collecte solidaire'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                        {catLabel}
                      </span>
                      {d.status === 'completed' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                          Objectif atteint
                        </span>
                      )}
                    </div>
                    <div>
                      <h2 className="font-heading font-extrabold text-base text-slate-900 leading-snug">
                        {d.title}
                      </h2>
                      <p className="text-xs text-slate-500 font-semibold flex items-center gap-1 mt-1">
                        <span>{d.partner?.name || 'Amicale UIDT'}</span>
                        {d.partner?.is_verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                        )}
                      </p>
                    </div>
                    {d.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {d.description}
                      </p>
                    )}

                    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200/70 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-extrabold text-rose-700 tabular-nums">
                          {collected.toLocaleString('fr-FR')} FCFA
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {goal > 0
                            ? `sur ${goal.toLocaleString('fr-FR')} F (${pct}%)`
                            : `${d.confirmed_count || 0} donateur(s)`}
                        </span>
                      </div>
                      {goal > 0 && (
                        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-rose-500 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                      <p className="text-[10px] text-slate-500 font-semibold tabular-nums">
                        {d.confirmed_count || 0} don(s) confirmé(s)
                        {(d.pending_count || 0) > 0 ? ` · ${d.pending_count} en vérification` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCampaign(d)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
                  >
                    <HeartHandshake className="w-4 h-4" />
                    <span>{d.status === 'completed' ? 'Voir les détails' : 'Soutenir'}</span>
                  </button>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Partager sur WhatsApp"
                      className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold"
                    >
                      <Share2 className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modale de détail & déclaration de don */}
      {activeCampaign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCampaign.title || 'Campagne solidaire'}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActiveCampaign(null)}
        >
          <div
            className="w-full sm:max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                  {activeCampaign.partner?.name || 'Amicale UIDT'}
                </p>
                <h2 className="font-heading font-extrabold text-lg text-slate-900 leading-snug mt-0.5">
                  {activeCampaign.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveCampaign(null)}
                aria-label="Fermer"
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeCampaign.description && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {activeCampaign.description}
              </p>
            )}

            {/* Coordonnées Wave / OM */}
            {(() => {
              const coords = getCoords(activeCampaign);
              return (
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
                  <p className="text-xs font-bold text-slate-900">
                    Envoyer directement à {coords.contactName}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {coords.wave && (
                      <button
                        type="button"
                        onClick={() => handleCopy('wave', coords.wave)}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-left flex items-center justify-between gap-2 text-xs"
                      >
                        <span>
                          <span className="text-[10px] font-bold text-sky-700 block">Wave</span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {coords.wave}
                          </span>
                        </span>
                        {copiedKey === 'wave' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    )}
                    {coords.om && (
                      <button
                        type="button"
                        onClick={() => handleCopy('om', coords.om)}
                        className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-left flex items-center justify-between gap-2 text-xs"
                      >
                        <span>
                          <span className="text-[10px] font-bold text-amber-700 block">
                            Orange Money
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">{coords.om}</span>
                        </span>
                        {copiedKey === 'om' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    )}
                  </div>
                  {coords.instructions && (
                    <p className="text-[11px] text-slate-600">{coords.instructions}</p>
                  )}
                </div>
              );
            })()}

            {/* Reçu ou formulaire de déclaration */}
            {receipt ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
                  <Check className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-emerald-800">
                    Promesse enregistrée — {receipt.reference}
                  </p>
                  <p className="text-xs text-slate-600">
                    Merci {receipt.donorName} ({receipt.amountFcfa.toLocaleString('fr-FR')} FCFA).
                    Le bureau de l’amicale confirmera votre don après réception du transfert.
                  </p>
                </div>
                {(() => {
                  const wa = formatSenegalPhone(getCoords(receipt.campaign).whatsapp);
                  if (!wa) return null;
                  const txt = `Bonjour, je viens d'enregistrer une promesse de don (${receipt.reference}) de ${receipt.amountFcfa.toLocaleString('fr-FR')} FCFA pour "${receipt.campaign.title}".`;
                  return (
                    <a
                      href={`https://wa.me/${wa}?text=${encodeURIComponent(txt)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Envoyer le justificatif sur WhatsApp</span>
                    </a>
                  );
                })()}
              </div>
            ) : (
              activeCampaign.status !== 'completed' && (
                <form onSubmit={handleSubmitPledge} className="space-y-3 border-t border-slate-100 pt-4">
                  <h3 className="font-heading font-bold text-sm text-slate-900">
                    Déclarer mon don
                  </h3>
                  {formError && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Nom complet *
                      </label>
                      <input
                        required
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="Votre prénom et nom"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Téléphone *
                      </label>
                      <input
                        required
                        value={donorPhone}
                        onChange={(e) => setDonorPhone(e.target.value)}
                        placeholder="77 123 45 67"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Montant (FCFA, min 100) *
                    </label>
                    <input
                      required
                      type="number"
                      min={100}
                      value={amountFcfa}
                      onChange={(e) => setAmountFcfa(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm tabular-nums"
                    />
                    <div className="flex gap-1.5 flex-wrap mt-2">
                      {[500, 1000, 2000, 5000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setAmountFcfa(String(v))}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold tabular-nums"
                        >
                          {v.toLocaleString('fr-FR')} F
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'wave' as const, label: 'Wave' },
                      { id: 'om' as const, label: 'Orange Money' },
                      { id: 'cash' as const, label: 'Espèces' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                          paymentMethod === m.id
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                    />
                    <span>Apparaître en tant que « Donateur anonyme »</span>
                  </label>
                  <textarea
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Mot d’encouragement (optionnel)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Enregistrer ma promesse de don</span>
                  </button>
                </form>
              )
            )}

            {/* Derniers donateurs confirmés */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <h3 className="font-heading font-bold text-sm text-slate-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-rose-600" />
                <span>Donateurs confirmés</span>
              </h3>
              {loadingDonors ? (
                <p className="text-xs text-slate-500">Chargement…</p>
              ) : donors.length === 0 ? (
                <p className="text-xs text-slate-500">Soyez le premier à soutenir cette cause.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                  {donors.map((dn, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {dn.donor_display_name || 'Donateur'}
                        </p>
                        {dn.message && (
                          <p className="text-[11px] text-slate-500 truncate">{dn.message}</p>
                        )}
                      </div>
                      <span className="font-extrabold text-rose-700 tabular-nums shrink-0">
                        {Number(dn.amount_fcfa || 0).toLocaleString('fr-FR')} F
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
