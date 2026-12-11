/**
 * Onglet « Vie Campus » du SuperAdminDashboard
 * Supervision en temps réel des Amicales, Logements (soumissions étudiantes à valider)
 * et Événements Campus (modération, jauge d'inscrits, export CSV, rattachement compte Amicale).
 */

import { escapeHTML } from '../../utils/security.js';
import { downloadCSV } from '../../utils/export-csv.js';
import {
    EVENT_STATUS_META,
    HOUSING_STATUS_META,
    assignAmicaleAccountByEmailAdmin,
    fetchEventRegistrationsAdmin,
    moderateEventAdmin,
    moderateHousingAdmin,
} from '../../services/campus-life-service.js';

export function renderCampusLifeTab({
    housings = [],
    events = [],
    partners = [],
} = {}) {
    const amicalePartners = partners.filter((p) => p.category === 'amicale');
    const pendingHousings = housings.filter((h) => h.status === 'pending');
    const pendingEvents = events.filter((e) => e.status === 'pending');

    return `
        <div class="flex flex-col gap-6">
            <!-- KPIs Vie de Campus -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div class="bg-white rounded-2xl border border-slate-200/80 p-4">
                    <span class="text-[11px] font-bold text-slate-400 uppercase">Amicales officielles</span>
                    <p class="font-heading font-extrabold text-2xl text-slate-900 mt-1">${amicalePartners.length}</p>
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

            <!-- 1. Attribution du rôle exclusif Amicale -->
            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
                <div>
                    <h3 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <i class="fa-solid fa-user-shield text-blue-600"></i>
                        <span>Rattacher un compte dédié Amicale (role = amicale)</span>
                    </h3>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Le compte rattaché accède directement à son Dashboard Amicale (ni acheteur, ni vendeur) et publie ses maisons/événements en direct.
                    </p>
                </div>
                <form id="admin-assign-amicale-form" class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-1">Email du compte utilisateur *</label>
                        <input type="email" name="email" required placeholder="bureau.amicale@univ-thies.sn" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div>
                        <label class="block text-[11px] font-bold text-slate-700 mb-1">Amicale officielle (Partenaire) *</label>
                        <select name="partner_id" required class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                            <option value="">-- Choisir une amicale --</option>
                            ${amicalePartners
                                .map((p) => `<option value="${escapeHTML(p.id)}">${escapeHTML(p.name)}</option>`)
                                .join('')}
                        </select>
                    </div>
                    <button type="submit" class="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs cursor-pointer">
                        Attribuer le rôle Amicale
                    </button>
                </form>
            </div>

            <!-- 2. Modération des Logements & Soumissions Étudiantes -->
            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
                <h3 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                    <i class="fa-solid fa-house-chimney text-teal-600"></i>
                    <span>Logements & Maisons d'Amicales (${housings.length})</span>
                </h3>
                ${
                    housings.length === 0
                        ? `<p class="text-xs text-slate-500">Aucun logement soumis pour le moment.</p>`
                        : `<div class="flex flex-col gap-2.5">
                                ${housings
                                    .map((h) => {
                                        const st = HOUSING_STATUS_META[h.status] || HOUSING_STATUS_META.pending;
                                        return `
                                            <div class="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div class="min-w-0">
                                                    <div class="flex flex-wrap items-center gap-2">
                                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                        <span class="text-xs font-bold text-slate-600">${escapeHTML(h.neighborhood)}</span>
                                                        <span class="text-[11px] text-slate-400">${escapeHTML(h.partner?.name || h.amicale_name || 'Soumission étudiante')}</span>
                                                    </div>
                                                    <p class="font-bold text-xs sm:text-sm text-slate-900 mt-1">${escapeHTML(h.title)}</p>
                                                    <p class="text-[11px] text-slate-500">${Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA · ${h.available_spots} place(s) · Tél: ${escapeHTML(h.contact_phone)}</p>
                                                </div>
                                                <div class="flex flex-wrap items-center gap-1.5 shrink-0">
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
                                        `;
                                    })
                                    .join('')}
                            </div>`
                }
            </div>

            <!-- 3. Supervision Temps Réel des Événements -->
            <div class="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col gap-3">
                <h3 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                    <i class="fa-solid fa-calendar-days text-violet-600"></i>
                    <span>Événements Campus & Inscrits (${events.length})</span>
                </h3>
                ${
                    events.length === 0
                        ? `<p class="text-xs text-slate-500">Aucun événement enregistré.</p>`
                        : `<div class="flex flex-col gap-2.5">
                                ${events
                                    .map((evt) => {
                                        const st = EVENT_STATUS_META[evt.status] || EVENT_STATUS_META.pending;
                                        return `
                                            <div class="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                <div class="min-w-0">
                                                    <div class="flex flex-wrap items-center gap-2">
                                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                        <span class="text-[11px] font-bold text-violet-700">${evt.registered_count || 0} inscrit(s)</span>
                                                        <span class="text-[11px] text-slate-400">${escapeHTML(evt.partner?.name || evt.organizer_name || 'Organisateur')}</span>
                                                    </div>
                                                    <p class="font-bold text-xs sm:text-sm text-slate-900 mt-1">${escapeHTML(evt.title)}</p>
                                                    <p class="text-[11px] text-slate-500">
                                                        ${escapeHTML(evt.location)} · ${Number(evt.price_fcfa) > 0 ? `${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA` : 'Gratuit'}
                                                        ${evt.payment_wave_phone ? ` · Wave: ${escapeHTML(evt.payment_wave_phone)}` : ''}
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
        </div>
    `;
}

export function bindCampusLifeEvents(containerEl, { onReload, onShowToast } = {}) {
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
