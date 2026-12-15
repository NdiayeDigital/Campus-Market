/**
 * Composant AmicaleDashboard
 * Espace de gestion exclusif pour les comptes `role = 'amicale'` (ni acheteur, ni vendeur).
 * - Publication directe des maisons & logements (`status = 'available'`)
 * - Publication directe des événements (`status = 'approved'`) avec coordonnées Wave/OM/WhatsApp
 * - Suivi en temps réel des inscrits & export CSV
 * - Mise à jour des coordonnées officielles de l'amicale
 */

import { supabase } from '../../services/supabase.js';
import { uploadMediaFile } from '../../services/storage-service.js';
import { assertStrongPassword, escapeHTML } from '../../utils/security.js';
import { downloadCSV } from '../../utils/export-csv.js';
import { shareEvent, getEventWhatsAppShareUrl, shareDonation, getDonationWhatsAppShareUrl } from '../../utils/share.js';
import {
    DONATION_CATEGORIES,
    DONATION_STATUS_META,
    EVENT_CATEGORIES,
    EVENT_STATUS_META,
    HOUSING_STATUS_META,
    HOUSING_TYPES,
    deleteAmicaleHousing,
    fetchMyAmicaleContext,
    loginAmicale,
    saveAmicaleDonation,
    saveAmicaleEvent,
    saveAmicaleHousing,
    updateAmicaleEventStatus,
    updateDonationPledgeStatus,
    updateEventRegistrationStatus,
    updateMyAmicaleCoordinates,
} from '../../services/campus-life-service.js';

export function createAmicaleDashboard({
    profile = null,
    onAuthenticated,
    onLoggedOut,
    onNavigate,
    onShowToast,
} = {}) {
    const container = document.createElement('section');
    container.id = 'amicale-dashboard-view';
    container.className = 'w-full max-w-5xl mx-auto flex flex-col gap-5 animate-fade-in';

    let currentProfile = profile && profile.role === 'amicale' ? profile : null;
    let partner = null;
    let housings = [];
    let events = [];
    let registrations = [];
    let donations = [];
    let donationPledges = [];
    let activeTab = 'housings'; // 'housings' | 'events' | 'donations' | 'coords'
    let selectedEventIdForRegs = null;
    let selectedDonationIdForPledges = null;
    let editingHousingId = null;
    let editingEventId = null;
    let removeExistingEventBanner = false;
    let isLoading = false;
    let realtimeChannel = null;

    function toLocalDateTimeInputValue(isoStr) {
        if (!isoStr) return '';
        const d = new Date(isoStr);
        if (Number.isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function cleanupRealtime() {
        if (realtimeChannel) {
            supabase.removeChannel(realtimeChannel);
            realtimeChannel = null;
        }
    }

    function initRealtime() {
        if (!currentProfile?.partner_id || realtimeChannel) return;
        realtimeChannel = supabase
            .channel(`amicale-regs-${currentProfile.partner_id}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'event_registrations' },
                async () => {
                    await refreshContext(true);
                }
            )
            .subscribe();
    }

    async function refreshContext(silent = false) {
        if (!currentProfile?.partner_id) {
            render();
            return;
        }
        if (!silent) {
            isLoading = true;
            render();
        }
        try {
            const ctx = await fetchMyAmicaleContext(currentProfile.partner_id);
            partner = ctx.partner;
            housings = ctx.housings;
            events = ctx.events;
            registrations = ctx.registrations;
            donations = ctx.donations || [];
            donationPledges = ctx.donationPledges || [];
            if (!selectedEventIdForRegs && events.length > 0) {
                selectedEventIdForRegs = events[0].id;
            }
            if (!selectedDonationIdForPledges && donations.length > 0) {
                selectedDonationIdForPledges = donations[0].id;
            }
            initRealtime();
        } catch (err) {
            console.warn('[AmicaleDashboard] Erreur chargement:', err);
        } finally {
            isLoading = false;
            render();
        }
    }

    function renderLoginScreen() {
        container.innerHTML = `
            <div class="max-w-md mx-auto w-full bg-white rounded-3xl border border-slate-200/80 shadow-lg p-6 sm:p-8 flex flex-col gap-5">
                <div class="flex items-center justify-between">
                    <button type="button" id="amicale-login-back" class="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Accueil</span>
                    </button>
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                        Accès Bureau Amicale
                    </span>
                </div>

                <div class="text-center flex flex-col items-center gap-2">
                    <div class="w-14 h-14 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center text-2xl">
                        <i class="fa-solid fa-graduation-cap"></i>
                    </div>
                    <h1 class="font-heading font-extrabold text-xl text-slate-900">Espace Amicale Étudiante</h1>
                    <p class="text-xs text-slate-500 leading-relaxed">
                        Connectez-vous avec les identifiants dédiés de votre amicale pour publier vos maisons et événements en direct.
                    </p>
                </div>

                <form id="amicale-login-form" class="flex flex-col gap-3">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Email du compte Amicale</label>
                        <input type="email" name="email" required placeholder="amicale@univ-thies.sn" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Mot de passe</label>
                        <input type="password" name="password" required placeholder="••••••••" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <button type="submit" id="amicale-login-submit" class="mt-1 w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm transition-colors cursor-pointer">
                        Accéder à mon Dashboard
                    </button>
                </form>
            </div>
        `;

        container.querySelector('#amicale-login-back')?.addEventListener('click', () => onNavigate?.('catalog'));
        const form = container.querySelector('#amicale-login-form');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = container.querySelector('#amicale-login-submit');
            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Connexion...';
            }
            try {
                const fd = new FormData(form);
                const res = await loginAmicale({
                    email: fd.get('email'),
                    password: fd.get('password'),
                });
                currentProfile = res.profile;
                partner = res.partner;
                onShowToast?.(`Bienvenue ${partner?.name || 'dans votre Espace Amicale'} !`, 'success');
                onAuthenticated?.(res);
                await refreshContext();
            } catch (err) {
                onShowToast?.(err.message || 'Connexion impossible.', 'error');
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = 'Accéder à mon Dashboard';
                }
            }
        });
    }

    function renderHousingsTab() {
        const editingHousing = editingHousingId ? housings.find((h) => h.id === editingHousingId) : null;
        return `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form id="amicale-housing-form" class="bg-white rounded-2xl border ${editingHousing ? 'border-teal-400 ring-2 ring-teal-100' : 'border-slate-200/80'} p-4 sm:p-5 flex flex-col gap-3 h-fit">
                    <div class="flex items-center justify-between gap-2">
                        <h2 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                            <i class="fa-solid ${editingHousing ? 'fa-pen-to-square' : 'fa-house-chimney'} text-teal-600"></i>
                            <span>${editingHousing ? 'Modifier le logement' : 'Publier une maison / chambre'}</span>
                        </h2>
                        ${
                            editingHousing
                                ? `<button type="button" id="cancel-edit-housing-btn" class="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer">Annuler</button>`
                                : ''
                        }
                    </div>
                    <p class="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-semibold">
                        Publication directe : vos logements sont mis en ligne immédiatement.
                    </p>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
                        <input type="text" name="title" required value="${escapeHTML(editingHousing?.title || '')}" placeholder="Ex: Maison Amicale - VCN" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Type</label>
                            <select name="housing_type" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                                ${Object.values(HOUSING_TYPES).map((t) => `<option value="${escapeHTML(t.id)}" ${editingHousing?.housing_type === t.id ? 'selected' : ''}>${escapeHTML(t.label)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Quartier *</label>
                            <input type="text" name="neighborhood" required value="${escapeHTML(editingHousing?.neighborhood || '')}" placeholder="Ex: Hersent" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Loyer (FCFA/mois)</label>
                            <input type="number" name="price_fcfa" min="0" value="${editingHousing ? Number(editingHousing.price_fcfa || 0) : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Places dispo</label>
                            <input type="number" name="available_spots" min="0" value="${editingHousing ? Number(editingHousing.available_spots ?? 1) : 1}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Responsable</label>
                            <input type="text" name="contact_name" value="${escapeHTML(editingHousing?.contact_name || '')}" placeholder="Nom social" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Téléphone *</label>
                            <input type="tel" name="contact_phone" required value="${escapeHTML(editingHousing?.contact_phone || partner?.whatsapp_phone || '')}" placeholder="77 000 00 00" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Description</label>
                        <textarea name="description" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">${escapeHTML(editingHousing?.description || '')}</textarea>
                    </div>
                    <button type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs cursor-pointer">
                        ${editingHousing ? 'Enregistrer les modifications' : 'Publier en direct'}
                    </button>
                </form>

                <div class="lg:col-span-2 flex flex-col gap-3">
                    <h2 class="font-heading font-extrabold text-sm text-slate-900">Mes logements publiés (${housings.length})</h2>
                    ${
                        housings.length === 0
                            ? `<div class="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500">Aucun logement enregistré pour votre amicale.</div>`
                            : housings
                                  .map((h) => {
                                      const st = HOUSING_STATUS_META[h.status] || HOUSING_STATUS_META.available;
                                      return `
                                          <div class="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                              <div>
                                                  <div class="flex items-center gap-2">
                                                      <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                      <span class="text-xs font-bold text-slate-500">${escapeHTML(h.neighborhood)}</span>
                                                  </div>
                                                  <h3 class="font-heading font-bold text-sm text-slate-900 mt-1">${escapeHTML(h.title)}</h3>
                                                  <p class="text-[11px] text-slate-500">${Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA · ${h.available_spots} place(s) · ${escapeHTML(h.contact_phone)}</p>
                                              </div>
                                              <div class="flex items-center gap-1.5 shrink-0">
                                                  <button type="button" data-edit-housing="${escapeHTML(h.id)}" class="edit-housing-btn px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-bold cursor-pointer">
                                                      Modifier
                                                  </button>
                                                  <button type="button" data-housing-toggle="${escapeHTML(h.id)}" data-next-status="${h.status === 'available' ? 'full' : 'available'}" class="toggle-housing-btn px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold cursor-pointer">
                                                      ${h.status === 'available' ? 'Marquer complet' : 'Réouvrir'}
                                                  </button>
                                                  <button type="button" data-housing-del="${escapeHTML(h.id)}" class="del-housing-btn w-8 h-8 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center cursor-pointer" title="Supprimer">
                                                      <i class="fa-solid fa-trash text-xs"></i>
                                                  </button>
                                              </div>
                                          </div>
                                      `;
                                  })
                                  .join('')
                    }
                </div>
            </div>
        `;
    }

    function renderEventsTab() {
        const selectedRegs = selectedEventIdForRegs
            ? registrations.filter((r) => r.event_id === selectedEventIdForRegs)
            : [];
        const selectedEvent = events.find((e) => e.id === selectedEventIdForRegs);
        const editingEvent = editingEventId ? events.find((e) => e.id === editingEventId) : null;
        const existingBannerUrl = editingEvent && !removeExistingEventBanner ? editingEvent.banner_url || '' : '';

        return `
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <form id="amicale-event-form" class="bg-white rounded-2xl border ${editingEvent ? 'border-violet-400 ring-2 ring-violet-100' : 'border-slate-200/80'} p-4 sm:p-5 flex flex-col gap-3 h-fit">
                    <div class="flex items-center justify-between gap-2">
                        <h2 class="font-heading font-extrabold text-sm text-slate-900 flex items-center gap-2">
                            <i class="fa-solid ${editingEvent ? 'fa-pen-to-square' : 'fa-calendar-plus'} text-violet-600"></i>
                            <span>${editingEvent ? "Modifier l'événement" : 'Publier un événement'}</span>
                        </h2>
                        ${
                            editingEvent
                                ? `<button type="button" id="cancel-edit-event-btn" class="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer">Annuler</button>`
                                : ''
                        }
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Titre *</label>
                        <input type="text" name="title" required value="${escapeHTML(editingEvent?.title || '')}" placeholder="Ex: Tournoi Inter-UFR 2026" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Catégorie</label>
                            <select name="category" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
                                ${Object.values(EVENT_CATEGORIES).map((c) => `<option value="${escapeHTML(c.id)}" ${editingEvent?.category === c.id ? 'selected' : ''}>${escapeHTML(c.label)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Date & Heure *</label>
                            <input type="datetime-local" name="starts_at" required value="${escapeHTML(toLocalDateTimeInputValue(editingEvent?.starts_at))}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Lieu précis *</label>
                        <input type="text" name="location" required value="${escapeHTML(editingEvent?.location || '')}" placeholder="Ex: Terrain UIDT / Auditorium" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Tarif FCFA (0 si sans frais)</label>
                            <input type="number" name="price_fcfa" min="0" value="${editingEvent ? Number(editingEvent.price_fcfa || 0) : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Jauge max (0 = illimité)</label>
                            <input type="number" name="max_capacity" min="0" value="${editingEvent ? Number(editingEvent.max_capacity || 0) : 0}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div class="border-t border-slate-100 pt-2 flex flex-col gap-2">
                        <span class="text-[11px] font-extrabold text-slate-500 uppercase">Coordonnées visibles (Paiement direct)</span>
                        <div class="grid grid-cols-2 gap-2">
                            <input type="text" name="contact_name" value="${escapeHTML(editingEvent?.contact_name || '')}" placeholder="Nom responsable" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                            <input type="tel" name="contact_whatsapp" value="${escapeHTML(editingEvent?.contact_whatsapp || partner?.whatsapp_phone || '')}" placeholder="WhatsApp" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <input type="tel" name="payment_wave_phone" value="${escapeHTML(editingEvent?.payment_wave_phone || partner?.wave_phone || '')}" placeholder="N° Wave (si payant)" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                            <input type="tel" name="payment_om_phone" value="${escapeHTML(editingEvent?.payment_om_phone || partner?.om_phone || '')}" placeholder="N° Orange Money" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <input type="text" name="payment_instructions" value="${escapeHTML(editingEvent?.payment_instructions || '')}" placeholder="Ex: Permanence Pavillon C 16h-19h" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <textarea name="description" rows="2" placeholder="Programme, conditions..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">${escapeHTML(editingEvent?.description || '')}</textarea>
                    <div class="flex flex-col gap-1.5">
                        <label class="block text-xs font-bold text-slate-700">Affiche / Photo de l'événement (optionnel)</label>
                        <div class="flex items-center gap-2">
                            <input type="file" id="amicale-event-banner-file" accept="image/png,image/jpeg,image/webp,image/gif" class="block w-full text-xs text-slate-600 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100 cursor-pointer">
                            <button type="button" id="amicale-event-banner-clear" class="${existingBannerUrl ? '' : 'hidden '}px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer shrink-0">
                                Retirer
                            </button>
                        </div>
                        <div id="amicale-event-banner-preview" class="${existingBannerUrl ? '' : 'hidden '}mt-1 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                            <img src="${escapeHTML(existingBannerUrl)}" alt="Aperçu affiche" class="w-full h-auto max-h-80 object-contain mx-auto block">
                        </div>
                    </div>
                    <button type="submit" id="amicale-event-submit" class="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs cursor-pointer">
                        ${editingEvent ? 'Enregistrer les modifications' : "Publier l'événement"}
                    </button>
                </form>

                <div class="lg:col-span-2 flex flex-col gap-4">
                    <div class="flex flex-col gap-2">
                        <h2 class="font-heading font-extrabold text-sm text-slate-900">Mes événements (${events.length})</h2>
                        ${
                            events.length === 0
                                ? `<div class="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500">Aucun événement publié.</div>`
                                : events
                                      .map((evt) => {
                                          const st = EVENT_STATUS_META[evt.status] || EVENT_STATUS_META.approved;
                                          const count = registrations.filter((r) => r.event_id === evt.id && r.status !== 'cancelled').length;
                                          const isSelected = evt.id === selectedEventIdForRegs;
                                          return `
                                              <div class="bg-white rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isSelected ? 'border-violet-400 ring-2 ring-violet-100' : 'border-slate-200/80'}">
                                                  <div class="flex items-center gap-3 min-w-0">
                                                      ${
                                                          evt.banner_url
                                                              ? `<img src="${escapeHTML(evt.banner_url)}" alt="${escapeHTML(evt.title)}" class="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-200">`
                                                              : ''
                                                      }
                                                      <div class="min-w-0">
                                                          <div class="flex items-center gap-2">
                                                              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(st.badgeClass)}">${escapeHTML(st.label)}</span>
                                                              <span class="text-[11px] font-bold text-violet-700">${count} inscrit(s)</span>
                                                          </div>
                                                          <h3 class="font-heading font-bold text-sm text-slate-900 mt-1 truncate">${escapeHTML(evt.title)}</h3>
                                                          <p class="text-[11px] text-slate-500 truncate">${escapeHTML(evt.location)}${Number(evt.price_fcfa) > 0 ? ` · ${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA` : ''}</p>
                                                      </div>
                                                  </div>
                                                  <div class="flex items-center gap-1.5 shrink-0 flex-wrap">
                                                      <button type="button" data-edit-evt="${escapeHTML(evt.id)}" class="edit-evt-btn px-2.5 py-1.5 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-bold cursor-pointer">
                                                          Modifier
                                                      </button>
                                                      <button type="button" data-share-evt="${escapeHTML(evt.id)}" class="amicale-share-evt-btn px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer" title="Copier ou partager le lien de l'événement">
                                                          <i class="fa-solid fa-share-nodes text-[11px]"></i>
                                                          <span>Partager</span>
                                                      </button>
                                                      <a href="${escapeHTML(getEventWhatsAppShareUrl({ ...evt, partner }))}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1.5 transition-colors" title="Partager sur WhatsApp">
                                                          <i class="fa-brands fa-whatsapp text-sm"></i>
                                                          <span class="hidden sm:inline">WhatsApp</span>
                                                      </a>
                                                      <button type="button" data-toggle-evt-status="${escapeHTML(evt.id)}" data-next-evt-status="${evt.status === 'cancelled' ? 'approved' : 'cancelled'}" class="toggle-evt-status-btn px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer">
                                                          ${evt.status === 'cancelled' ? 'Republier' : 'Annuler'}
                                                      </button>
                                                      <button type="button" data-select-evt="${escapeHTML(evt.id)}" class="select-evt-regs-btn px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-extrabold cursor-pointer">
                                                          Voir les inscrits
                                                      </button>
                                                  </div>
                                              </div>
                                          `;
                                      })
                                      .join('')
                        }
                    </div>

                    ${
                        selectedEvent
                            ? `
                                <div class="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3">
                                    <div class="flex items-center justify-between gap-2">
                                        <h3 class="font-heading font-extrabold text-sm text-slate-900">
                                            Inscrits — ${escapeHTML(selectedEvent.title)} (${selectedRegs.length})
                                        </h3>
                                        <button type="button" id="amicale-export-regs-csv" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                                            <i class="fa-solid fa-file-csv"></i>
                                            <span>Exporter CSV</span>
                                        </button>
                                    </div>
                                    ${
                                        selectedRegs.length === 0
                                            ? `<p class="text-xs text-slate-500">Aucune inscription pour cet événement.</p>`
                                            : `<div class="flex flex-col gap-2 max-h-72 overflow-y-auto">
                                                    ${selectedRegs
                                                        .map(
                                                            (r) => `
                                                            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                                                                <div>
                                                                    <p class="font-bold text-slate-900">${escapeHTML(r.student_name)} <span class="text-slate-400">(${escapeHTML(r.reference)})</span></p>
                                                                    <p class="text-[11px] text-slate-500">${escapeHTML(r.student_phone)} ${r.pavilion_or_address ? `· ${escapeHTML(r.pavilion_or_address)}` : ''}</p>
                                                                </div>
                                                                <div class="flex items-center gap-1.5">
                                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                        r.status === 'confirmed'
                                                                            ? 'bg-emerald-100 text-emerald-800'
                                                                            : r.status === 'pending_payment'
                                                                                ? 'bg-amber-100 text-amber-800'
                                                                                : 'bg-slate-200 text-slate-600'
                                                                    }">${r.status === 'confirmed' ? 'Confirmé' : r.status === 'pending_payment' ? 'Paiement en attente' : 'Annulé'}</span>
                                                                    ${
                                                                        r.status === 'pending_payment'
                                                                            ? `<button type="button" data-confirm-reg="${escapeHTML(r.id)}" class="confirm-reg-btn px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer">Valider</button>`
                                                                            : ''
                                                                    }
                                                                </div>
                                                            </div>
                                                        `
                                                        )
                                                        .join('')}
                                                </div>`
                                    }
                                </div>
                            `
                            : ''
                    }
                </div>
            </div>
        `;
    }

    function renderDonationsTab() {
        return `
            <div class="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 text-center flex flex-col items-center gap-3">
                <div class="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center text-2xl">
                    <i class="fa-solid fa-hand-holding-heart"></i>
                </div>
                <span class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-slate-800 text-white uppercase tracking-wider">
                    Bientôt disponible
                </span>
                <h2 class="font-heading font-extrabold text-base text-slate-900">
                    Module Dons & Solidarité Amicale
                </h2>
                <p class="text-xs text-slate-600 max-w-md leading-relaxed">
                    Bientôt, vous pourrez lancer des collectes solidaires (caisse sociale, maison d'amicale, projets) et suivre les dons directement depuis votre Espace Amicale.
                </p>
            </div>
        `;
    }

    function renderCoordsTab() {
        return `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                <form id="amicale-coords-form" class="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3">
                    <h2 class="font-heading font-extrabold text-base text-slate-900">Coordonnées & Paiement par défaut</h2>
                    <p class="text-xs text-slate-500">Ces informations sont affichées sur votre fiche annuaire et pré-remplies pour vos événements.</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">UFR / Région</label>
                            <input type="text" name="region_or_ufr" value="${escapeHTML(partner?.region_or_ufr || '')}" placeholder="Ex: UFR SET / Kaolack" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Localisation bureau</label>
                            <input type="text" name="bureau_location" value="${escapeHTML(partner?.bureau_location || '')}" placeholder="Ex: Pavillon B, Chambre 12" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">WhatsApp Bureau</label>
                            <input type="tel" name="whatsapp_phone" value="${escapeHTML(partner?.whatsapp_phone || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">N° Wave</label>
                            <input type="tel" name="wave_phone" value="${escapeHTML(partner?.wave_phone || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">N° Orange Money</label>
                            <input type="tel" name="om_phone" value="${escapeHTML(partner?.om_phone || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Avantage / Message étudiant</label>
                        <input type="text" name="perk" value="${escapeHTML(partner?.perk || '')}" placeholder="Ex: Accueil des nouveaux bacheliers" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Présentation de l'amicale</label>
                        <textarea name="description" rows="3" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">${escapeHTML(partner?.description || '')}</textarea>
                    </div>
                    <button type="submit" class="self-start px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs cursor-pointer">
                        Enregistrer les coordonnées
                    </button>
                </form>

                <form id="amicale-password-form" class="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-3">
                    <h2 class="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <i class="fa-solid fa-key text-blue-600"></i>
                        <span>Modifier mon mot de passe</span>
                    </h2>
                    <p class="text-xs text-slate-500">
                        Utilisez un mot de passe d'au moins 8 caractères contenant des lettres et des chiffres.
                    </p>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Nouveau mot de passe *</label>
                        <input type="password" name="new_password" required minlength="8" autocomplete="new-password" placeholder="••••••••" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Confirmer le nouveau mot de passe *</label>
                        <input type="password" name="confirm_password" required minlength="8" autocomplete="new-password" placeholder="••••••••" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                    </div>
                    <button type="submit" id="amicale-password-submit" class="self-start px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs cursor-pointer">
                        Mettre à jour le mot de passe
                    </button>
                </form>
            </div>
        `;
    }

    function render() {
        if (!currentProfile) {
            renderLoginScreen();
            return;
        }

        container.innerHTML = `
            <div class="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl overflow-hidden ${partner?.logo_url ? 'bg-white border border-white/40' : 'bg-white/15 border border-white/25'} flex items-center justify-center text-xl shrink-0">
                        ${
                            partner?.logo_url
                                ? `<img src="${escapeHTML(partner.logo_url)}" alt="${escapeHTML(partner?.name || 'Logo Amicale')}" class="w-full h-full object-cover">`
                                : '<i class="fa-solid fa-graduation-cap"></i>'
                        }
                    </div>
                    <div>
                        <div class="flex items-center gap-2">
                            <h1 class="font-heading font-extrabold text-lg sm:text-xl">${escapeHTML(partner?.name || 'Mon Espace Amicale')}</h1>
                            ${partner?.is_verified ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400/25 border border-emerald-200/40">Vérifiée</span>' : ''}
                        </div>
                        <p class="text-xs text-blue-100">Compte dédié Amicale · Publication directe activée</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" id="amicale-view-public-housing" class="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer">
                        Logements publics
                    </button>
                    <button type="button" id="amicale-view-public-events" class="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer">
                        Événements publics
                    </button>
                    <button type="button" id="amicale-logout-btn" class="px-3 py-2 rounded-xl bg-red-500/80 hover:bg-red-600 text-xs font-bold cursor-pointer">
                        Déconnexion
                    </button>
                </div>
            </div>

            ${
                !currentProfile.partner_id
                    ? `<div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 font-semibold">
                            Votre compte amicale n'est pas encore rattaché à une fiche partenaire. Contactez le SuperAdmin pour finaliser le rattachement.
                        </div>`
                    : `
                        <div class="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 w-fit overflow-x-auto max-w-full">
                            <button type="button" data-amicale-tab="housings" class="amicale-tab-btn px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 ${activeTab === 'housings' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}">
                                Maisons & Logements
                            </button>
                            <button type="button" data-amicale-tab="events" class="amicale-tab-btn px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 ${activeTab === 'events' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}">
                                Événements & Inscrits
                            </button>
                            <button type="button" data-amicale-tab="donations" class="amicale-tab-btn px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${activeTab === 'donations' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-50'}">
                                <span>Dons & Solidarité</span>
                                <span class="px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-slate-800 text-white">Bientôt</span>
                            </button>
                            <button type="button" data-amicale-tab="coords" class="amicale-tab-btn px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 ${activeTab === 'coords' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}">
                                Coordonnées & Sécurité
                            </button>
                        </div>
                        ${
                            isLoading
                                ? `<div class="h-48 rounded-2xl bg-slate-200/70 animate-pulse"></div>`
                                : activeTab === 'housings'
                                    ? renderHousingsTab()
                                    : activeTab === 'events'
                                        ? renderEventsTab()
                                        : activeTab === 'donations'
                                            ? renderDonationsTab()
                                            : renderCoordsTab()
                        }
                    `
            }
        `;

        bindDashboardEvents();
    }

    function bindDashboardEvents() {
        container.querySelector('#amicale-view-public-housing')?.addEventListener('click', () => onNavigate?.('housing'));
        container.querySelector('#amicale-view-public-events')?.addEventListener('click', () => onNavigate?.('events'));
        container.querySelector('#amicale-view-public-donations')?.addEventListener('click', () => onNavigate?.('donations'));
        container.querySelector('#amicale-logout-btn')?.addEventListener('click', async () => {
            cleanupRealtime();
            await supabase.auth.signOut().catch(() => {});
            currentProfile = null;
            partner = null;
            onLoggedOut?.();
            render();
        });

        container.querySelectorAll('.amicale-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.getAttribute('data-amicale-tab') || 'housings';
                render();
            });
        });

        container.querySelector('#cancel-edit-housing-btn')?.addEventListener('click', () => {
            editingHousingId = null;
            render();
        });

        container.querySelectorAll('.edit-housing-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                editingHousingId = btn.getAttribute('data-edit-housing');
                render();
                container.querySelector('#amicale-housing-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });

        container.querySelector('#amicale-housing-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const fd = new FormData(e.target);
                const existing = editingHousingId ? housings.find((h) => h.id === editingHousingId) : null;
                await saveAmicaleHousing(currentProfile.partner_id, {
                    ...Object.fromEntries(fd.entries()),
                    ...(editingHousingId ? { id: editingHousingId, status: existing?.status || 'available' } : {}),
                    amicale_name: partner?.name || '',
                });
                onShowToast?.(editingHousingId ? 'Logement mis à jour !' : 'Logement publié en direct !', 'success');
                editingHousingId = null;
                await refreshContext(true);
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });

        container.querySelectorAll('.toggle-housing-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-housing-toggle');
                const nextStatus = btn.getAttribute('data-next-status');
                const row = housings.find((h) => h.id === id);
                if (!row) return;
                try {
                    await saveAmicaleHousing(currentProfile.partner_id, { ...row, status: nextStatus });
                    onShowToast?.('Statut mis à jour.', 'success');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelectorAll('.del-housing-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-housing-del');
                try {
                    await deleteAmicaleHousing(id, currentProfile.partner_id);
                    onShowToast?.('Logement supprimé.', 'info');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        const eventBannerInput = container.querySelector('#amicale-event-banner-file');
        const eventBannerPreview = container.querySelector('#amicale-event-banner-preview');
        const eventBannerClear = container.querySelector('#amicale-event-banner-clear');
        let eventBannerObjectUrl = null;

        function clearEventBannerPreview() {
            if (eventBannerObjectUrl) {
                URL.revokeObjectURL(eventBannerObjectUrl);
                eventBannerObjectUrl = null;
            }
            if (eventBannerInput) eventBannerInput.value = '';
            if (eventBannerPreview) {
                eventBannerPreview.classList.add('hidden');
                const img = eventBannerPreview.querySelector('img');
                if (img) img.src = '';
            }
            eventBannerClear?.classList.add('hidden');
            removeExistingEventBanner = true;
        }

        eventBannerInput?.addEventListener('change', () => {
            const file = eventBannerInput.files?.[0];
            if (!file) {
                clearEventBannerPreview();
                return;
            }
            removeExistingEventBanner = false;
            if (eventBannerObjectUrl) URL.revokeObjectURL(eventBannerObjectUrl);
            eventBannerObjectUrl = URL.createObjectURL(file);
            const img = eventBannerPreview?.querySelector('img');
            if (img) img.src = eventBannerObjectUrl;
            eventBannerPreview?.classList.remove('hidden');
            eventBannerClear?.classList.remove('hidden');
        });

        eventBannerClear?.addEventListener('click', clearEventBannerPreview);

        container.querySelector('#cancel-edit-event-btn')?.addEventListener('click', () => {
            editingEventId = null;
            removeExistingEventBanner = false;
            render();
        });

        container.querySelectorAll('.edit-evt-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                editingEventId = btn.getAttribute('data-edit-evt');
                removeExistingEventBanner = false;
                render();
                container.querySelector('#amicale-event-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });

        container.querySelector('#amicale-event-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = container.querySelector('#amicale-event-submit');
            const isEditing = Boolean(editingEventId);
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = isEditing ? 'Enregistrement...' : 'Publication en cours...';
            }
            try {
                const fd = new FormData(e.target);
                const existing = isEditing ? events.find((ev) => ev.id === editingEventId) : null;
                let bannerUrl = existing && !removeExistingEventBanner ? existing.banner_url || '' : '';
                const bannerFile = eventBannerInput?.files?.[0];
                if (bannerFile) {
                    bannerUrl = await uploadMediaFile(bannerFile, {
                        folder: 'events',
                        filename: 'event_banner',
                        maxWidth: 1200,
                        maxHeight: 1600,
                        quality: 0.78,
                    });
                }
                const created = await saveAmicaleEvent(currentProfile.partner_id, {
                    ...Object.fromEntries(fd.entries()),
                    ...(isEditing ? { id: editingEventId, status: existing?.status || 'approved' } : {}),
                    banner_url: bannerUrl,
                    organizer_name: partner?.name || '',
                });
                clearEventBannerPreview();
                editingEventId = null;
                removeExistingEventBanner = false;
                selectedEventIdForRegs = created.id;
                onShowToast?.(isEditing ? 'Événement mis à jour !' : 'Événement publié en direct !', 'success');
                await refreshContext(true);
            } catch (err) {
                onShowToast?.(err.message, 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = isEditing ? 'Enregistrer les modifications' : "Publier l'événement";
                }
            }
        });

        container.querySelectorAll('.select-evt-regs-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedEventIdForRegs = btn.getAttribute('data-select-evt');
                render();
            });
        });

        container.querySelectorAll('.amicale-share-evt-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const evtId = btn.getAttribute('data-share-evt');
                const evt = events.find((e) => e.id === evtId);
                if (evt) shareEvent({ ...evt, partner }, onShowToast);
            });
        });

        container.querySelectorAll('.toggle-evt-status-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const evtId = btn.getAttribute('data-toggle-evt-status');
                const nextStatus = btn.getAttribute('data-next-evt-status');
                try {
                    await updateAmicaleEventStatus(currentProfile.partner_id, evtId, nextStatus);
                    onShowToast?.(nextStatus === 'cancelled' ? 'Événement annulé.' : 'Événement republié !', 'success');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelector('#amicale-donation-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const fd = new FormData(e.target);
                const created = await saveAmicaleDonation(currentProfile.partner_id, Object.fromEntries(fd.entries()));
                selectedDonationIdForPledges = created.id;
                onShowToast?.('Collecte solidaire publiée !', 'success');
                await refreshContext(true);
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });

        container.querySelectorAll('.select-don-pledges-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedDonationIdForPledges = btn.getAttribute('data-select-don');
                render();
            });
        });

        container.querySelectorAll('.amicale-share-don-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const donId = btn.getAttribute('data-share-don');
                const d = donations.find((item) => item.id === donId);
                if (d) shareDonation({ ...d, partner }, onShowToast);
            });
        });

        container.querySelectorAll('.toggle-don-status-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const donId = btn.getAttribute('data-toggle-don-status');
                const nextStatus = btn.getAttribute('data-next-don-status');
                const d = donations.find((item) => item.id === donId);
                if (!d) return;
                try {
                    await saveAmicaleDonation(currentProfile.partner_id, { ...d, status: nextStatus });
                    onShowToast?.('Statut de la collecte mis à jour !', 'success');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelectorAll('.confirm-pledge-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const pledgeId = btn.getAttribute('data-confirm-pledge');
                try {
                    await updateDonationPledgeStatus(pledgeId, 'confirmed');
                    onShowToast?.('Don confirmé ! La jauge publique est mise à jour.', 'success');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelectorAll('.cancel-pledge-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const pledgeId = btn.getAttribute('data-cancel-pledge');
                try {
                    await updateDonationPledgeStatus(pledgeId, 'cancelled');
                    onShowToast?.('Don annulé.', 'info');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelector('#amicale-export-pledges-csv')?.addEventListener('click', () => {
            const d = donations.find((item) => item.id === selectedDonationIdForPledges);
            const pledges = donationPledges.filter((p) => p.donation_id === selectedDonationIdForPledges);
            downloadCSV(
                `dons-${(d?.title || 'collecte').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                pledges.map((p) => [p.reference, p.donor_name, p.donor_phone, p.amount_fcfa, p.payment_method, p.status]),
                ['Référence', 'Donateur', 'Téléphone', 'Montant FCFA', 'Moyen', 'Statut']
            );
        });

        container.querySelectorAll('.confirm-reg-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const regId = btn.getAttribute('data-confirm-reg');
                try {
                    await updateEventRegistrationStatus(regId, 'confirmed');
                    onShowToast?.('Inscription confirmée !', 'success');
                    await refreshContext(true);
                } catch (err) {
                    onShowToast?.(err.message, 'error');
                }
            });
        });

        container.querySelector('#amicale-export-regs-csv')?.addEventListener('click', () => {
            const evt = events.find((e) => e.id === selectedEventIdForRegs);
            const regs = registrations.filter((r) => r.event_id === selectedEventIdForRegs);
            downloadCSV(
                `inscrits-${(evt?.title || 'evenement').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
                regs.map((r) => [r.reference, r.student_name, r.student_phone, r.pavilion_or_address || '', r.status]),
                ['Référence', 'Étudiant', 'Téléphone', 'Pavillon/Adresse', 'Statut']
            );
        });

        container.querySelector('#amicale-coords-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const fd = new FormData(e.target);
                partner = await updateMyAmicaleCoordinates(currentProfile.partner_id, Object.fromEntries(fd.entries()));
                onShowToast?.('Coordonnées enregistrées !', 'success');
                render();
            } catch (err) {
                onShowToast?.(err.message, 'error');
            }
        });

        container.querySelector('#amicale-password-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = container.querySelector('#amicale-password-submit');
            const fd = new FormData(e.target);
            const newPassword = String(fd.get('new_password') || '');
            const confirmPassword = String(fd.get('confirm_password') || '');

            if (!newPassword || !confirmPassword) {
                onShowToast?.('Veuillez renseigner et confirmer le mot de passe.', 'error');
                return;
            }
            if (newPassword !== confirmPassword) {
                onShowToast?.('Les deux mots de passe ne correspondent pas.', 'error');
                return;
            }
            try {
                assertStrongPassword(newPassword);
            } catch (err) {
                onShowToast?.(err.message, 'error');
                return;
            }

            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Mise à jour...';
            }
            try {
                const { error } = await supabase.auth.updateUser({ password: newPassword });
                if (error) throw new Error(error.message);
                await supabase.rpc('complete_password_change').catch(() => {});
                e.target.reset();
                onShowToast?.('Mot de passe mis à jour avec succès !', 'success');
            } catch (err) {
                onShowToast?.(err.message || 'Impossible de modifier le mot de passe.', 'error');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = 'Mettre à jour le mot de passe';
                }
            }
        });
    }

    if (currentProfile) {
        refreshContext();
    } else {
        render();
    }

    return container;
}

export default createAmicaleDashboard;
