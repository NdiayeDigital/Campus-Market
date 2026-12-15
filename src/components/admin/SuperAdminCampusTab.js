/**
 * Onglet « Vie Campus » du SuperAdminDashboard
 * Supervision complète en temps réel :
 * 1. Amicales & Comptes : création directe de compte Amicale (@univ-thies.sn), certification ✓, suspension, stats
 * 2. Logements & Déposeurs : traçabilité complète (nom, rôle, tél, email, pavillon, date) + filtres + WhatsApp
 * 3. Événements & Inscrits : modération, jauge d'inscrits, coordonnées paiement direct, export CSV
 */

import { escapeHTML } from '../../utils/security.js';
import { downloadCSV } from '../../utils/export-csv.js';
import {
    DONATION_STATUS_META,
    EVENT_STATUS_META,
    HOUSING_STATUS_META,
    HOUSING_TYPES,
    assignAmicaleAccountByEmailAdmin,
    createAmicaleAccountAdmin,
    fetchAllDonationsAdmin,
    fetchEventRegistrationsAdmin,
    moderateDonationAdmin,
    moderateEventAdmin,
    moderateHousingAdmin,
    normalizeSenegalPhone,
    toggleAmicaleAccountSuspensionAdmin,
    togglePartnerVerifiedAdmin,
} from '../../services/campus-life-service.js';

let campusSubTab = 'amicales'; // 'amicales' | 'housings' | 'events' | 'donations'
let housingStatusFilter = 'all'; // 'all' | 'pending' | 'available' | 'paused' | 'rejected'
let housingSearch = '';
let lastCreatedCredentials = null; // { email, temporaryPassword, partnerName }
let preselectedPartnerId = '';
let cachedAdminDonations = [];
let hasLoadedAdminDonations = false;

function formatDateTime(iso) {
    if (!iso) return '';
    try {
        return new Intl.DateTimeFormat('fr-FR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(iso));
    } catch {
        return iso;
    }
}

export function renderCampusLifeTab({
    housings = [],
    events = [],
    partners = [],
    amicaleAccounts = [],
} = {}) {
    const amicalePartners = partners.filter((p) => p.category === 'amicale');
    const pendingHousings = housings.filter((h) => h.status === 'pending');
    const pendingEvents = events.filter((e) => e.status === 'pending');

    return `
        <div class="flex flex-col gap-5">
            <!-- KPIs Vie de Campus -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <span class="text-[11px] font-bold text-slate-400 uppercase">Amicales / Comptes</span>
                    <p class="font-heading font-extrabold text-2xl text-slate-900 mt-1">
                        ${amicalePartners.length} <span class="text-sm font-bold text-blue-600">/ ${amicaleAccounts.length} actif(s)</span>
                    </p>
                </div>
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <span class="text-[11px] font-bold text-slate-400 uppercase">Logements à valider</span>
                    <p class="font-heading font-extrabold text-2xl ${pendingHousings.length > 0 ? 'text-amber-600' : 'text-slate-900'} mt-1">${pendingHousings.length}</p>
                </div>
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <span class="text-[11px] font-bold text-slate-400 uppercase">Total logements</span>
                    <p class="font-heading font-extrabold text-2xl text-teal-700 mt-1">${housings.length}</p>
                </div>
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <span class="text-[11px] font-bold text-slate-400 uppercase">Événements (${pendingEvents.length} en attente)</span>
                    <p class="font-heading font-extrabold text-2xl text-violet-700 mt-1">${events.length}</p>
                </div>
            </div>

            <!-- Sous-onglets structurés -->
            <div class="bg-white rounded-2xl border border-slate-200/80 p-1.5 flex flex-wrap items-center gap-1.5 w-full sm:w-fit">
                <button type="button" data-campus-subtab="amicales" class="campus-subtab-btn flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    campusSubTab === 'amicales' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                }">
                    Amicales & Comptes (${amicalePartners.length})
                </button>
                <button type="button" data-campus-subtab="housings" class="campus-subtab-btn flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    campusSubTab === 'housings' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                }">
                    Logements & Déposeurs (${housings.length})${pendingHousings.length > 0 ? ` · ${pendingHousings.length} !` : ''}
                </button>
                <button type="button" data-campus-subtab="events" class="campus-subtab-btn flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    campusSubTab === 'events' ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                }">
                    Événements (${events.length})
                </button>
                <button type="button" data-campus-subtab="donations" class="campus-subtab-btn flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    campusSubTab === 'donations' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                }">
                    Dons (${cachedAdminDonations.length})
                </button>
            </div>

            ${
                campusSubTab === 'amicales'
                    ? renderAmicalesSubTab({ amicalePartners, amicaleAccounts, housings, events })
                    : campusSubTab === 'housings'
                        ? renderHousingsSubTab({ housings })
                        : campusSubTab === 'events'
                            ? renderEventsSubTab({ events })
                            : renderDonationsSubTab()
            }
        </div>
    `;
}

function renderAmicalesSubTab({ amicalePartners, amicaleAccounts, housings, events }) {
    return `
        <div class="flex flex-col gap-5">
            ${
                lastCreatedCredentials
                    ? `
                        <div class="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div class="text-xs text-emerald-950">
                                <p class="font-extrabold flex items-center gap-1.5">
                                    <i class="fa-solid fa-circle-check text-emerald-600"></i>
                                    <span>Compte Amicale créé pour ${escapeHTML(lastCreatedCredentials.partnerName)} !</span>
                                </p>
                                <p class="mt-1">Email : <strong class="font-mono">${escapeHTML(lastCreatedCredentials.email)}</strong></p>
                                ${
                                    lastCreatedCredentials.temporaryPassword
                                        ? `<p>Mot de passe temporaire : <strong class="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">${escapeHTML(lastCreatedCredentials.temporaryPassword)}</strong> (changement requis à la 1ère connexion)</p>`
                                        : ''
                                }
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                <button type="button" id="copy-amicale-creds-btn" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                                    Copier identifiants
                                </button>
                                <button type="button" id="dismiss-amicale-creds-btn" class="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-xs font-bold cursor-pointer">
                                    Fermer
                                </button>
                            </div>
                        </div>
                    `
                    : ''
            }

            <!-- Création directe d'un compte Amicale (@univ-thies.sn) -->
            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
                <div>
                    <h3 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <i class="fa-solid fa-user-plus text-blue-600"></i>
                        <span>Créer un compte Amicale directement</span>
                    </h3>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Crée le compte dédié (<code class="text-[11px] bg-slate-100 px-1 rounded">role = amicale</code>) avec un email <code class="text-[11px] bg-slate-100 px-1 rounded">@univ-thies.sn</code> et le lie à la fiche partenaire.
                    </p>
                </div>

                ${
                    amicalePartners.length === 0
                        ? `<div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                                Ajoutez d'abord au moins un partenaire de catégorie <strong>Amicale ou Association étudiante</strong> dans l'onglet <strong>Partenaires</strong>.
                            </div>`
                        : `<form id="admin-create-amicale-account-form" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Amicale associée *</label>
                                    <select name="partner_id" id="admin-create-amicale-partner" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                                        <option value="">-- Choisir une amicale --</option>
                                        ${amicalePartners
                                            .map((p) => `<option value="${escapeHTML(p.id)}" ${preselectedPartnerId === p.id ? 'selected' : ''}>${escapeHTML(p.name)}</option>`)
                                            .join('')}
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Email (@univ-thies.sn) *</label>
                                    <input type="email" name="email" required placeholder="amicale.xyz@univ-thies.sn" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Téléphone responsable *</label>
                                    <input type="tel" name="telephone" required placeholder="77 000 00 00" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Prénom responsable *</label>
                                    <input type="text" name="prenom" required placeholder="Ex: Moussa" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Nom responsable *</label>
                                    <input type="text" name="nom" required placeholder="Ex: Diop" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div>
                                    <label class="block text-[11px] font-bold text-slate-700 mb-1">Mot de passe (vide = auto-généré)</label>
                                    <input type="text" name="password" placeholder="Laisser vide pour générer" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div class="sm:col-span-2 lg:col-span-3">
                                    <button type="submit" id="admin-create-amicale-submit" class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs cursor-pointer">
                                        Créer le compte Amicale
                                    </button>
                                </div>
                            </form>`
                }

                <!-- Rattachement d'un compte déjà existant -->
                <details class="mt-2 pt-2 border-t border-slate-100">
                    <summary class="text-xs font-bold text-slate-600 cursor-pointer hover:text-slate-900">
                        Ou rattacher un compte déjà existant par email
                    </summary>
                    <form id="admin-assign-amicale-form" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end mt-3">
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-1">Email existant *</label>
                            <input type="email" name="email" required placeholder="compte@univ-thies.sn" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-[11px] font-bold text-slate-700 mb-1">Amicale officielle *</label>
                            <select name="partner_id" required class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                                <option value="">-- Choisir --</option>
                                ${amicalePartners.map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`).join('')}
                            </select>
                        </div>
                        <button type="submit" class="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs cursor-pointer">
                            Rattacher le rôle
                        </button>
                    </form>
                </details>
            </div>

            <!-- Supervision complète de chaque Amicale -->
            <div class="flex flex-col gap-3">
                <h3 class="font-heading font-extrabold text-sm text-slate-900">
                    Supervision des Amicales (${amicalePartners.length})
                </h3>
                ${
                    amicalePartners.length === 0
                        ? `<div class="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500">Aucune amicale enregistrée.</div>`
                        : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                ${amicalePartners
                                    .map((p) => {
                                        const linkedAccounts = amicaleAccounts.filter((acc) => acc.partner_id === p.id);
                                        const pHousings = housings.filter((h) => h.partner_id === p.id);
                                        const pEvents = events.filter((e) => e.partner_id === p.id);
                                        const totalRegs = pEvents.reduce((sum, e) => sum + (Number(e.registered_count) || 0), 0);
                                        return `
                                            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3">
                                                <div class="flex items-start justify-between gap-2">
                                                    <div class="min-w-0">
                                                        <div class="flex items-center gap-1.5">
                                                            <h4 class="font-heading font-extrabold text-sm text-slate-900 truncate">${escapeHTML(p.name)}</h4>
                                                            ${p.is_verified ? '<i class="fa-solid fa-circle-check text-blue-600 text-xs" title="Vérifiée"></i>' : ''}
                                                        </div>
                                                        <p class="text-[11px] text-slate-500">
                                                            ${escapeHTML(p.region_or_ufr || 'UFR/Région non renseignée')}
                                                            ${p.bureau_location ? ` · ${escapeHTML(p.bureau_location)}` : ''}
                                                        </p>
                                                    </div>
                                                    <button type="button" data-toggle-verified="${escapeHTML(p.id)}" data-next-verified="${!p.is_verified}" class="toggle-partner-verified-btn px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 ${
                                                        p.is_verified ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-600 border-slate-200'
                                                    }">
                                                        ${p.is_verified ? 'Certifiée ✓' : 'Certifier'}
                                                    </button>
                                                </div>

                                                <div class="flex flex-wrap gap-1.5 text-[11px]">
                                                    <span class="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 font-bold">${pHousings.length} maison(s)</span>
                                                    <span class="px-2 py-0.5 rounded-lg bg-violet-50 text-violet-800 font-bold">${pEvents.length} événement(s)</span>
                                                    <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold">${totalRegs} inscrit(s)</span>
                                                </div>

                                                <div class="text-[11px] text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-200/60 flex flex-col gap-1">
                                                    <span><strong>WhatsApp :</strong> ${escapeHTML(p.whatsapp_phone || '—')}</span>
                                                    <span><strong>Wave :</strong> ${escapeHTML(p.wave_phone || '—')} · <strong>OM :</strong> ${escapeHTML(p.om_phone || '—')}</span>
                                                </div>

                                                <div class="border-t border-slate-100 pt-2.5 flex flex-col gap-2">
                                                    <span class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Comptes dédiés liés</span>
                                                    ${
                                                        linkedAccounts.length === 0
                                                            ? `<div class="flex items-center justify-between gap-2">
                                                                    <span class="text-xs text-amber-700 font-semibold">Aucun compte actif</span>
                                                                    <button type="button" data-prefill-partner="${escapeHTML(p.id)}" class="prefill-amicale-create-btn px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold cursor-pointer">
                                                                        + Créer un compte
                                                                    </button>
                                                                </div>`
                                                            : linkedAccounts
                                                                  .map((acc) => {
                                                                      const isSuspended = acc.role === 'amicale_suspendue' || acc.is_suspended;
                                                                      return `
                                                                          <div class="flex items-center justify-between gap-2 text-xs bg-slate-50 px-2.5 py-2 rounded-xl border border-slate-200/70">
                                                                              <div class="min-w-0">
                                                                                  <p class="font-bold text-slate-900 truncate">${escapeHTML(acc.prenom)} ${escapeHTML(acc.nom)}</p>
                                                                                  <p class="text-[11px] text-slate-500 truncate">${escapeHTML(acc.email)} · ${escapeHTML(acc.telephone || '')}</p>
                                                                              </div>
                                                                              <button type="button" data-suspend-amicale="${escapeHTML(acc.id)}" data-next-suspend="${!isSuspended}" class="toggle-amicale-suspend-btn px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer shrink-0 ${
                                                                                  isSuspended ? 'bg-emerald-600 text-white' : 'bg-red-50 text-red-700 border border-red-200'
                                                                              }">
                                                                                  ${isSuspended ? 'Réactiver' : 'Suspendre'}
                                                                              </button>
                                                                          </div>
                                                                      `;
                                                                  })
                                                                  .join('')
                                                    }
                                                </div>
                                            </div>
                                        `;
                                    })
                                    .join('')}
                            </div>`
                }
            </div>
        </div>
    `;
}

function renderHousingsSubTab({ housings }) {
    const q = housingSearch.trim().toLowerCase();
    const filtered = housings.filter((h) => {
        if (housingStatusFilter !== 'all' && h.status !== housingStatusFilter) return false;
        if (!q) return true;
        const hay = [
            h.title,
            h.neighborhood,
            h.contact_name,
            h.contact_phone,
            h.partner?.name,
            h.submitter?.prenom,
            h.submitter?.nom,
            h.submitter?.email,
            h.submitter?.telephone,
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        return hay.includes(q);
    });

    const filters = [
        { id: 'all', label: `Tous (${housings.length})` },
        { id: 'pending', label: `À valider (${housings.filter((h) => h.status === 'pending').length})` },
        { id: 'available', label: `Publiés (${housings.filter((h) => h.status === 'available').length})` },
        { id: 'paused', label: `En pause (${housings.filter((h) => h.status === 'paused').length})` },
        { id: 'rejected', label: `Refusés (${housings.filter((h) => h.status === 'rejected').length})` },
    ];

    return `
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-1.5">
                    ${filters
                        .map(
                            (f) => `
                            <button type="button" data-housing-filter="${f.id}" class="housing-status-filter-btn px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                                housingStatusFilter === f.id ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200'
                            }">${f.label}</button>
                        `
                        )
                        .join('')}
                </div>
                <input
                    type="search"
                    id="admin-housing-search"
                    value="${escapeHTML(housingSearch)}"
                    placeholder="Quartier, déposeur, téléphone..."
                    class="px-3 py-2 rounded-xl border border-slate-200 text-xs sm:w-64"
                >
            </div>

            ${
                filtered.length === 0
                    ? `<p class="text-xs text-slate-500 py-4 text-center">Aucun logement pour ce filtre.</p>`
                    : `<div class="flex flex-col gap-3">
                            ${filtered
                                .map((h) => {
                                    const st = HOUSING_STATUS_META[h.status] || HOUSING_STATUS_META.pending;
                                    const typeCfg = HOUSING_TYPES[h.housing_type] || HOUSING_TYPES.chambre;
                                    const isAmicale = Boolean(h.partner_id);
                                    const submitterName = h.submitter
                                        ? `${h.submitter.prenom || ''} ${h.submitter.nom || ''}`.trim()
                                        : h.contact_name || 'Visiteur non connecté';
                                    const waDigits = normalizeSenegalPhone(h.submitter?.telephone || h.contact_phone);
                                    const waVerifyUrl = waDigits
                                        ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Bonjour ${submitterName}, c'est l'administration Campus Market UIDT concernant votre annonce de logement "${h.title}" à ${h.neighborhood}.`)}`
                                        : '';

                                    return `
                                        <div class="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex flex-col gap-3">
                                            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                                <div class="min-w-0">
                                                    <div class="flex flex-wrap items-center gap-1.5">
                                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200 text-slate-700">${escapeHTML(typeCfg.label)}</span>
                                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isAmicale ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}">
                                                            ${isAmicale ? `Amicale : ${escapeHTML(h.partner?.name || '')}` : 'Déposé par un étudiant'}
                                                        </span>
                                                    </div>
                                                    <p class="font-heading font-extrabold text-sm text-slate-900 mt-1.5">${escapeHTML(h.title)}</p>
                                                    <p class="text-xs text-slate-600 mt-0.5">
                                                        <strong>${escapeHTML(h.neighborhood)}</strong> · ${Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA/mois · ${h.available_spots} place(s)
                                                    </p>
                                                </div>
                                                <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                                                    ${
                                                        waVerifyUrl
                                                            ? `<a href="${escapeHTML(waVerifyUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1">
                                                                    <i class="fa-brands fa-whatsapp"></i>
                                                                    <span>Vérifier</span>
                                                                </a>`
                                                            : ''
                                                    }
                                                    ${
                                                        h.status !== 'available'
                                                            ? `<button type="button" data-mod-housing="${escapeHTML(h.id)}" data-status="available" class="mod-housing-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">Valider / Publier</button>`
                                                            : `<button type="button" data-mod-housing="${escapeHTML(h.id)}" data-status="paused" class="mod-housing-btn px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-bold cursor-pointer">Mettre en pause</button>`
                                                    }
                                                    ${
                                                        h.status !== 'rejected'
                                                            ? `<button type="button" data-mod-housing="${escapeHTML(h.id)}" data-status="rejected" class="mod-housing-btn px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer">Refuser</button>`
                                                            : ''
                                                    }
                                                </div>
                                            </div>

                                            <!-- Traçabilité complète du déposeur -->
                                            <div class="bg-white rounded-xl border border-slate-200/70 p-2.5 text-[11px] text-slate-600 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                                <div><span class="text-slate-400">Déposeur :</span> <strong class="text-slate-900">${escapeHTML(submitterName)}</strong></div>
                                                <div><span class="text-slate-400">Tél annonce / compte :</span> <strong class="text-slate-900">${escapeHTML(h.contact_phone)}${h.submitter?.telephone && h.submitter.telephone !== h.contact_phone ? ` / ${escapeHTML(h.submitter.telephone)}` : ''}</strong></div>
                                                <div><span class="text-slate-400">Email / Rôle :</span> <strong class="text-slate-900">${escapeHTML(h.submitter?.email || 'Non connecté')}</strong> ${h.submitter?.role ? `(${escapeHTML(h.submitter.role)})` : ''}</div>
                                                <div><span class="text-slate-400">Déposé le :</span> <strong class="text-slate-900">${escapeHTML(formatDateTime(h.created_at))}</strong></div>
                                            </div>
                                        </div>
                                    `;
                                })
                                .join('')}
                        </div>`
            }
        </div>
    `;
}

function renderEventsSubTab({ events }) {
    return `
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
            <h3 class="font-heading font-extrabold text-sm text-slate-900">
                Supervision des Événements & Inscrits (${events.length})
            </h3>
            ${
                events.length === 0
                    ? `<p class="text-xs text-slate-500">Aucun événement enregistré.</p>`
                    : `<div class="flex flex-col gap-2.5">
                            ${events
                                .map((evt) => {
                                    const st = EVENT_STATUS_META[evt.status] || EVENT_STATUS_META.pending;
                                    return `
                                        <div class="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div class="min-w-0">
                                                <div class="flex flex-wrap items-center gap-2">
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                    <span class="text-[11px] font-bold text-violet-700">${evt.registered_count || 0} inscrit(s)</span>
                                                    <span class="text-[11px] text-slate-500">${escapeHTML(evt.partner?.name || evt.organizer_name || 'Organisateur')}</span>
                                                </div>
                                                <p class="font-bold text-xs sm:text-sm text-slate-900 mt-1">${escapeHTML(evt.title)}</p>
                                                <p class="text-[11px] text-slate-500">
                                                    ${escapeHTML(evt.location)} · ${escapeHTML(formatDateTime(evt.starts_at))} · ${Number(evt.price_fcfa) > 0 ? `${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA` : 'Gratuit'}
                                                    ${evt.payment_wave_phone ? ` · Wave: ${escapeHTML(evt.payment_wave_phone)}` : ''}
                                                    ${evt.payment_om_phone ? ` · OM: ${escapeHTML(evt.payment_om_phone)}` : ''}
                                                </p>
                                            </div>
                                            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                                                <button type="button" data-export-evt="${escapeHTML(evt.id)}" data-export-title="${escapeHTML(evt.title)}" class="admin-export-evt-btn px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold cursor-pointer">
                                                    CSV Inscrits
                                                </button>
                                                ${
                                                    evt.status !== 'approved'
                                                        ? `<button type="button" data-mod-event="${escapeHTML(evt.id)}" data-status="approved" class="mod-event-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">Approuver</button>`
                                                        : `<button type="button" data-mod-event="${escapeHTML(evt.id)}" data-status="cancelled" class="mod-event-btn px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer">Suspendre</button>`
                                                }
                                            </div>
                                        </div>
                                    `;
                                })
                                .join('')}
                        </div>`
            }
        </div>
    `;
}

function renderDonationsSubTab() {
    return `
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
            <div class="flex items-center justify-between gap-2">
                <h3 class="font-heading font-extrabold text-sm text-slate-900">
                    Supervision des Collectes & Dons (${cachedAdminDonations.length})
                </h3>
                <button type="button" id="admin-refresh-donations-btn" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer">
                    Actualiser
                </button>
            </div>
            ${
                cachedAdminDonations.length === 0
                    ? `<p class="text-xs text-slate-500">Aucune collecte de dons enregistrée.</p>`
                    : `<div class="flex flex-col gap-2.5">
                            ${cachedAdminDonations
                                .map((d) => {
                                    const st = DONATION_STATUS_META[d.status] || DONATION_STATUS_META.active;
                                    return `
                                        <div class="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div class="min-w-0">
                                                <div class="flex flex-wrap items-center gap-2">
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                    <span class="text-[11px] font-bold text-rose-700">${Number(d.confirmed_amount_fcfa || 0).toLocaleString('fr-FR')} FCFA (${d.confirmed_count || 0} dons)</span>
                                                    <span class="text-[11px] text-slate-500">${escapeHTML(d.partner?.name || 'Amicale')}</span>
                                                </div>
                                                <p class="font-bold text-xs sm:text-sm text-slate-900 mt-1">${escapeHTML(d.title)}</p>
                                            </div>
                                            <div class="flex items-center gap-1.5 shrink-0">
                                                ${
                                                    d.status !== 'active'
                                                        ? `<button type="button" data-mod-donation="${escapeHTML(d.id)}" data-status="active" class="mod-donation-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer">Activer</button>`
                                                        : `<button type="button" data-mod-donation="${escapeHTML(d.id)}" data-status="paused" class="mod-donation-btn px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold cursor-pointer">Suspendre</button>`
                                                }
                                            </div>
                                        </div>
                                    `;
                                })
                                .join('')}
                        </div>`
            }
        </div>
    `;
}

export function bindCampusLifeEvents(containerEl, { onReload, onShowToast } = {}) {
    containerEl.querySelectorAll('.campus-subtab-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            campusSubTab = btn.getAttribute('data-campus-subtab') || 'amicales';
            if (campusSubTab === 'donations' && !hasLoadedAdminDonations) {
                cachedAdminDonations = await fetchAllDonationsAdmin();
                hasLoadedAdminDonations = true;
            }
            onReload?.();
        });
    });

    containerEl.querySelector('#admin-refresh-donations-btn')?.addEventListener('click', async () => {
        cachedAdminDonations = await fetchAllDonationsAdmin();
        hasLoadedAdminDonations = true;
        onReload?.();
    });

    containerEl.querySelectorAll('.mod-donation-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-mod-donation');
            const status = btn.getAttribute('data-status');
            try {
                await moderateDonationAdmin(id, status);
                cachedAdminDonations = await fetchAllDonationsAdmin();
                onShowToast?.('Statut de la collecte mis à jour.', 'success');
                onReload?.();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });

    containerEl.querySelector('#copy-amicale-creds-btn')?.addEventListener('click', async () => {
        if (!lastCreatedCredentials) return;
        const text = `Accès Espace Amicale Campus Market (${lastCreatedCredentials.partnerName})\nEmail : ${lastCreatedCredentials.email}\nMot de passe temporaire : ${lastCreatedCredentials.temporaryPassword || '(défini manuellement)'}`;
        try {
            await navigator.clipboard.writeText(text);
            onShowToast?.('Identifiants copiés !', 'success');
        } catch {}
    });

    containerEl.querySelector('#dismiss-amicale-creds-btn')?.addEventListener('click', () => {
        lastCreatedCredentials = null;
        onReload?.();
    });

    containerEl.querySelectorAll('.prefill-amicale-create-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            preselectedPartnerId = btn.getAttribute('data-prefill-partner') || '';
            const selectEl = containerEl.querySelector('#admin-create-amicale-partner');
            if (selectEl) {
                selectEl.value = preselectedPartnerId;
                selectEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    });

    containerEl.querySelector('#admin-create-amicale-account-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = containerEl.querySelector('#admin-create-amicale-submit');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Création en cours...';
        }
        try {
            const fd = new FormData(e.target);
            const partnerId = fd.get('partner_id');
            const selectEl = containerEl.querySelector('#admin-create-amicale-partner');
            const partnerName = selectEl?.options?.[selectEl.selectedIndex]?.text || 'Amicale';
            const res = await createAmicaleAccountAdmin({
                partnerId,
                email: fd.get('email'),
                prenom: fd.get('prenom'),
                nom: fd.get('nom'),
                telephone: fd.get('telephone'),
                password: fd.get('password') || '',
            });
            lastCreatedCredentials = {
                email: res.profile?.email || fd.get('email'),
                temporaryPassword: res.temporaryPassword || null,
                partnerName,
            };
            preselectedPartnerId = '';
            onShowToast?.('Compte Amicale créé avec succès !', 'success');
            await onReload?.();
        } catch (err) {
            onShowToast?.(err.message || 'Impossible de créer le compte Amicale.', 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = 'Créer le compte Amicale';
            }
        }
    });

    containerEl.querySelector('#admin-assign-amicale-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const fd = new FormData(e.target);
            const updated = await assignAmicaleAccountByEmailAdmin({
                email: fd.get('email'),
                partnerId: fd.get('partner_id'),
            });
            onShowToast?.(`Rôle amicale attribué à ${updated.email} !`, 'success');
            await onReload?.();
        } catch (err) {
            onShowToast?.(err.message || 'Erreur attribution rôle.', 'error');
        }
    });

    containerEl.querySelectorAll('.toggle-partner-verified-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const partnerId = btn.getAttribute('data-toggle-verified');
            const nextVal = btn.getAttribute('data-next-verified') === 'true';
            try {
                await togglePartnerVerifiedAdmin(partnerId, nextVal);
                onShowToast?.(nextVal ? 'Amicale certifiée ✓' : 'Certification retirée.', 'success');
                await onReload?.();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });

    containerEl.querySelectorAll('.toggle-amicale-suspend-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const profileId = btn.getAttribute('data-suspend-amicale');
            const nextSuspend = btn.getAttribute('data-next-suspend') === 'true';
            try {
                await toggleAmicaleAccountSuspensionAdmin(profileId, nextSuspend);
                onShowToast?.(nextSuspend ? 'Compte amicale suspendu.' : 'Compte amicale réactivé.', 'info');
                await onReload?.();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });

    containerEl.querySelectorAll('.housing-status-filter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            housingStatusFilter = btn.getAttribute('data-housing-filter') || 'all';
            onReload?.();
        });
    });

    const hSearchEl = containerEl.querySelector('#admin-housing-search');
    hSearchEl?.addEventListener('input', (e) => {
        housingSearch = e.target.value;
        onReload?.();
    });

    containerEl.querySelectorAll('.mod-housing-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-mod-housing');
            const status = btn.getAttribute('data-status');
            try {
                await moderateHousingAdmin(id, status);
                onShowToast?.('Statut logement mis à jour.', 'success');
                await onReload?.();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });

    containerEl.querySelectorAll('.mod-event-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-mod-event');
            const status = btn.getAttribute('data-status');
            try {
                await moderateEventAdmin(id, status);
                onShowToast?.('Statut événement mis à jour.', 'success');
                await onReload?.();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });

    containerEl.querySelectorAll('.admin-export-evt-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-export-evt');
            const title = btn.getAttribute('data-export-title') || 'evenement';
            try {
                const regs = await fetchEventRegistrationsAdmin(id);
                downloadCSV(
                    `inscrits-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                    regs.map((r) => [r.reference, r.student_name, r.student_phone, r.pavilion_or_address || '', r.status, r.created_at]),
                    ['Référence', 'Étudiant', 'Téléphone', 'Pavillon/Adresse', 'Statut', 'Date']
                );
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });
    });
}
