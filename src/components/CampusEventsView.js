/**
 * Composant CampusEventsView
 * Page « Événements Campus » (#evenements / #events).
 * - Agenda filtrable des événements des amicales et du campus
 * - Coordonnées visibles de l'amicale organisatrice (WhatsApp, Wave, OM, permanence)
 * - Inscription gratuite ou pré-réservation pour événement payant (paiement direct Amicale ↔ Étudiant)
 */

import { escapeHTML } from '../utils/security.js';
import { shareEvent, getEventWhatsAppShareUrl } from '../utils/share.js';
import { setEventSEO } from '../utils/seo.js';
import {
    EVENT_CATEGORIES,
    fetchPublishedEvents,
    normalizeSenegalPhone,
    registerForCampusEvent,
} from '../services/campus-life-service.js';

export function createCampusEventsView({
    initialEventId = null,
    currentUser = null,
    onBackToCatalog,
    onOpenAmicaleSpace,
    onShowToast,
} = {}) {
    const container = document.createElement('section');
    container.id = 'campus-events-view';
    container.className = 'w-full max-w-5xl mx-auto flex flex-col gap-5 animate-fade-in';

    let events = [];
    let isLoading = true;
    let selectedCategory = 'all';
    let searchQuery = '';
    let activeModalEvent = null;
    let registrationReceipt = null; // { reference, event, studentName, isPaid }

    function formatEventDate(isoStr) {
        try {
            const d = new Date(isoStr);
            return new Intl.DateTimeFormat('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }).format(d);
        } catch {
            return isoStr || '';
        }
    }

    function getRelativeTimeBadge(isoStr) {
        try {
            const now = new Date();
            const target = new Date(isoStr);
            const diffDays = Math.floor((target.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0)) / 86400000);
            if (diffDays === 0) return { label: "Aujourd'hui", cls: 'bg-rose-600 text-white' };
            if (diffDays === 1) return { label: 'Demain', cls: 'bg-amber-500 text-slate-950' };
            if (diffDays > 1 && diffDays <= 7) return { label: `Dans ${diffDays} j`, cls: 'bg-violet-100 text-violet-800' };
            return null;
        } catch {
            return null;
        }
    }

    async function loadEvents() {
        isLoading = true;
        render();
        try {
            events = await fetchPublishedEvents();
            if (initialEventId) {
                const target = events.find((e) => e.id === initialEventId);
                if (target) {
                    activeModalEvent = target;
                    setEventSEO(target);
                } else {
                    onShowToast?.('Événement introuvable ou terminé.', 'info');
                }
            }
        } catch (err) {
            console.warn('[CampusEventsView] Erreur chargement:', err);
        } finally {
            isLoading = false;
            render();
        }
    }

    function getFilteredEvents() {
        const q = searchQuery.trim().toLowerCase();
        return events.filter((evt) => {
            if (selectedCategory !== 'all' && evt.category !== selectedCategory) return false;
            if (!q) return true;
            const hay = [
                evt.title,
                evt.location,
                evt.organizer_name,
                evt.partner?.name,
                evt.description,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }

    function getEffectiveCoordinates(evt) {
        return {
            contactName: evt.contact_name || evt.partner?.name || evt.organizer_name || 'Responsable Amicale',
            whatsapp: evt.contact_whatsapp || evt.partner?.whatsapp_phone || '',
            wave: evt.payment_wave_phone || evt.partner?.wave_phone || '',
            om: evt.payment_om_phone || evt.partner?.om_phone || '',
            instructions: evt.payment_instructions || '',
        };
    }

    function renderEventCard(evt) {
        const catCfg = EVENT_CATEGORIES[evt.category] || EVENT_CATEGORIES.autre;
        const orgName = evt.partner?.name || evt.organizer_name || 'Vie de Campus UIDT';
        const isVerified = Boolean(evt.partner?.is_verified);
        const isPaid = Number(evt.price_fcfa) > 0;
        const maxCap = Number(evt.max_capacity) || 0;
        const regCount = Number(evt.registered_count) || 0;
        const isFull = maxCap > 0 && regCount >= maxCap;
        const relBadge = getRelativeTimeBadge(evt.starts_at);

        return `
            <article class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col justify-between hover:border-violet-300 transition-colors">
                <div>
                    ${
                        evt.banner_url
                            ? `<div class="w-full bg-slate-100 overflow-hidden relative">
                                    <img src="${escapeHTML(evt.banner_url)}" alt="${escapeHTML(evt.title)}" class="w-full h-auto max-h-[520px] object-contain mx-auto block">
                                    ${
                                        isPaid
                                            ? `<span class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold shadow-xs bg-slate-900/85 text-white">
                                                    ${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA
                                                </span>`
                                            : ''
                                    }
                                </div>`
                            : `<div class="px-4 pt-4 flex items-center justify-between gap-2">
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${escapeHTML(catCfg.badgeClass)}">
                                        <i class="fa-solid ${escapeHTML(catCfg.icon)}"></i>
                                        <span>${escapeHTML(catCfg.label)}</span>
                                    </span>
                                    ${
                                        isPaid
                                            ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-900 text-white">
                                                    ${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA
                                                </span>`
                                            : ''
                                    }
                                </div>`
                    }

                    <div class="p-4 flex flex-col gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                            ${
                                evt.banner_url
                                    ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${escapeHTML(catCfg.badgeClass)}">
                                            <i class="fa-solid ${escapeHTML(catCfg.icon)}"></i>
                                            <span>${escapeHTML(catCfg.label)}</span>
                                        </span>`
                                    : ''
                            }
                            ${
                                relBadge
                                    ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${escapeHTML(relBadge.cls)}">${escapeHTML(relBadge.label)}</span>`
                                    : ''
                            }
                        </div>
                        <h3 class="font-heading font-extrabold text-base text-slate-900 leading-snug">
                            ${escapeHTML(evt.title)}
                        </h3>
                        <p class="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
                            ${
                                evt.partner?.logo_url
                                    ? `<img src="${escapeHTML(evt.partner.logo_url)}" alt="${escapeHTML(orgName)}" class="w-5 h-5 rounded-full object-cover border border-slate-200 shrink-0">`
                                    : `<i class="fa-solid fa-graduation-cap text-violet-600"></i>`
                            }
                            <span>${escapeHTML(orgName)}</span>
                            ${isVerified ? '<i class="fa-solid fa-circle-check text-blue-600" title="Amicale vérifiée"></i>' : ''}
                        </p>

                        <div class="flex flex-col gap-1 text-xs text-slate-600 mt-1">
                            <div class="flex items-center gap-2">
                                <i class="fa-regular fa-clock text-violet-600 w-4 text-center"></i>
                                <span class="font-semibold">${escapeHTML(formatEventDate(evt.starts_at))}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-location-dot text-rose-500 w-4 text-center"></i>
                                <span>${escapeHTML(evt.location)}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <i class="fa-solid fa-users text-slate-400 w-4 text-center"></i>
                                <span>${regCount} inscrit${regCount > 1 ? 's' : ''}${maxCap > 0 ? ` / ${maxCap} places` : ''}</span>
                            </div>
                        </div>

                        ${evt.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-2 mt-1">${escapeHTML(evt.description)}</p>` : ''}
                    </div>
                </div>

                <div class="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center gap-2">
                    <button
                        type="button"
                        data-event-id="${escapeHTML(evt.id)}"
                        ${isFull ? 'disabled' : ''}
                        class="open-event-modal-btn flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs transition-colors cursor-pointer min-h-[40px] ${
                            isFull
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : 'bg-violet-600 hover:bg-violet-700 text-white'
                        }"
                    >
                        ${isFull ? 'Complet' : isPaid ? 'Réserver & voir coordonnées' : 'Je participe'}
                    </button>
                    <button
                        type="button"
                        data-share-id="${escapeHTML(evt.id)}"
                        class="share-event-btn w-10 h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                        title="Copier ou partager le lien"
                    >
                        <i class="fa-solid fa-share-nodes text-xs"></i>
                    </button>
                    <a
                        href="${escapeHTML(getEventWhatsAppShareUrl(evt))}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="w-10 h-10 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 transition-colors"
                        title="Partager sur WhatsApp"
                    >
                        <i class="fa-brands fa-whatsapp text-sm"></i>
                    </a>
                </div>
            </article>
        `;
    }

    function renderEventModal() {
        if (!activeModalEvent && !registrationReceipt) return '';
        const evt = registrationReceipt ? registrationReceipt.event : activeModalEvent;
        const coords = getEffectiveCoordinates(evt);
        const isPaid = Number(evt.price_fcfa) > 0;
        const waDigits = normalizeSenegalPhone(coords.whatsapp);

        if (registrationReceipt) {
            const proofMsg = `Bonjour ${coords.contactName}, je viens de réserver ma place pour "${evt.title}" (Réf: ${registrationReceipt.reference}) au nom de ${registrationReceipt.studentName}.`;
            const waProofUrl = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(proofMsg)}` : '';
            return `
                <div id="event-modal-overlay" class="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                    <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 flex flex-col gap-4 text-center">
                        <div class="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl">
                            <i class="fa-solid fa-circle-check"></i>
                        </div>
                        <div>
                            <span class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-violet-100 text-violet-800">
                                Référence : ${escapeHTML(registrationReceipt.reference)}
                            </span>
                            <h3 class="font-heading font-extrabold text-lg text-slate-900 mt-2">
                                ${isPaid ? 'Place pré-réservée !' : 'Inscription confirmée !'}
                            </h3>
                            <p class="text-xs text-slate-600 mt-1">
                                ${
                                    isPaid
                                        ? `Effectuez votre règlement de <strong>${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA</strong> directement auprès de l'amicale puis envoyez la preuve.`
                                        : `Votre place est enregistrée pour <strong>${escapeHTML(evt.title)}</strong>.`
                                }
                            </p>
                        </div>

                        ${renderCoordinatesBox(coords, isPaid)}

                        <div class="flex flex-col gap-2">
                            ${
                                waProofUrl
                                    ? `<a href="${escapeHTML(waProofUrl)}" target="_blank" rel="noopener noreferrer" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors">
                                            <i class="fa-brands fa-whatsapp text-base"></i>
                                            <span>${isPaid ? 'Envoyer ma preuve sur WhatsApp' : "Contacter l'organisateur sur WhatsApp"}</span>
                                        </a>`
                                    : ''
                            }
                            <div class="grid grid-cols-2 gap-2">
                                <button type="button" id="receipt-share-event-btn" class="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                                    <i class="fa-solid fa-link"></i>
                                    <span>Copier le lien</span>
                                </button>
                                <a href="${escapeHTML(getEventWhatsAppShareUrl(evt))}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors">
                                    <i class="fa-brands fa-whatsapp text-sm"></i>
                                    <span>Inviter sur WhatsApp</span>
                                </a>
                            </div>
                            <button type="button" id="close-event-modal-btn" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer">
                                Fermer
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        return `
            <div id="event-modal-overlay" class="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                <div class="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <h3 class="font-heading font-extrabold text-base text-slate-900 truncate">${escapeHTML(evt.title)}</h3>
                            <p class="text-[11px] text-slate-500">${escapeHTML(formatEventDate(evt.starts_at))} · ${escapeHTML(evt.location)}</p>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" id="modal-share-event-btn" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer" title="Copier ou partager le lien">
                                <i class="fa-solid fa-share-nodes text-xs"></i>
                            </button>
                            <a href="${escapeHTML(getEventWhatsAppShareUrl(evt))}" target="_blank" rel="noopener noreferrer" class="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors" title="Partager sur WhatsApp">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                            </a>
                            <button type="button" id="close-event-modal-btn" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <div class="p-5 overflow-y-auto flex flex-col gap-4">
                        ${renderCoordinatesBox(coords, isPaid)}

                        <form id="event-registration-form" class="flex flex-col gap-3">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Nom complet *</label>
                                <input type="text" name="student_name" required placeholder="Ex: Fatou Ndiaye" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label class="block text-xs font-bold text-slate-700 mb-1">Téléphone / WhatsApp *</label>
                                    <input type="tel" name="student_phone" required placeholder="77 000 00 00" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-slate-700 mb-1">Pavillon ou Quartier</label>
                                    <input type="text" name="pavilion_or_address" placeholder="Ex: Pavillon B / VCN" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                </div>
                            </div>
                            <button type="submit" id="submit-event-reg-btn" class="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold text-xs sm:text-sm transition-colors cursor-pointer">
                                ${isPaid ? `Pré-réserver (${Number(evt.price_fcfa).toLocaleString('fr-FR')} FCFA)` : 'Confirmer ma participation'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        `;
    }

    function renderCoordinatesBox(coords, isPaid) {
        const hasAny = coords.whatsapp || coords.wave || coords.om || coords.instructions;
        if (!hasAny) return '';
        return `
            <div class="bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 text-left flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Coordonnées de l'Amicale
                    </span>
                    ${isPaid ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">Paiement direct</span>' : ''}
                </div>
                <p class="text-xs font-bold text-slate-800">
                    <i class="fa-solid fa-user-tie text-violet-600 mr-1.5"></i>
                    ${escapeHTML(coords.contactName)}
                </p>
                ${
                    coords.wave
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-sky-200">
                                <span class="text-xs font-bold text-sky-900">Wave : ${escapeHTML(coords.wave)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.wave)}" class="copy-coord-btn px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-bold cursor-pointer">Copier</button>
                            </div>`
                        : ''
                }
                ${
                    coords.om
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-orange-200">
                                <span class="text-xs font-bold text-orange-900">Orange Money : ${escapeHTML(coords.om)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.om)}" class="copy-coord-btn px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-[11px] font-bold cursor-pointer">Copier</button>
                            </div>`
                        : ''
                }
                ${
                    coords.whatsapp
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200">
                                <span class="text-xs font-bold text-emerald-900">WhatsApp : ${escapeHTML(coords.whatsapp)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.whatsapp)}" class="copy-coord-btn px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold cursor-pointer">Copier</button>
                            </div>`
                        : ''
                }
                ${
                    coords.instructions
                        ? `<p class="text-[11px] text-slate-600 leading-relaxed"><i class="fa-solid fa-circle-info text-violet-600 mr-1"></i>${escapeHTML(coords.instructions)}</p>`
                        : ''
                }
                ${
                    isPaid
                        ? `<p class="text-[10px] text-slate-500 italic">Paiement direct entre l'étudiant et l'amicale organisatrice. Campus Market ne prélève aucune commission.</p>`
                        : ''
                }
            </div>
        `;
    }

    function render() {
        const filtered = getFilteredEvents();
        const isAmicaleUser = currentUser?.role === 'amicale';

        container.innerHTML = `
            <div class="bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-700 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col gap-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" id="events-back-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Retour accueil</span>
                    </button>
                    <button type="button" id="events-amicale-btn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-violet-800 hover:bg-violet-50 text-xs font-extrabold shadow-xs transition-colors cursor-pointer">
                        <i class="fa-solid fa-graduation-cap"></i>
                        <span>${isAmicaleUser ? 'Publier via Mon Dashboard' : 'Espace Amicale'}</span>
                    </button>
                </div>
                <div>
                    <h1 class="font-heading font-extrabold text-xl sm:text-2xl tracking-tight">
                        Événements Campus UIDT
                    </h1>
                    <p class="text-xs sm:text-sm text-violet-100/90 mt-1 max-w-2xl">
                        Tournois, conférences, sorties et soirées organisés par les amicales de Thiès. Réservez votre place en 1 clic.
                    </p>
                </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    <button type="button" data-cat="all" class="evt-cat-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                        selectedCategory === 'all' ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                    }">Tous (${events.length})</button>
                    ${Object.values(EVENT_CATEGORIES)
                        .map((c) => {
                            const count = events.filter((e) => e.category === c.id).length;
                            return `
                                <button type="button" data-cat="${escapeHTML(c.id)}" class="evt-cat-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                                    selectedCategory === c.id ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
                                }">${escapeHTML(c.label)} (${count})</button>
                            `;
                        })
                        .join('')}
                </div>
                <div class="relative sm:w-64 shrink-0">
                    <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input
                        type="search"
                        id="events-search-input"
                        value="${escapeHTML(searchQuery)}"
                        placeholder="Rechercher un événement..."
                        class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-violet-500"
                    >
                </div>
            </div>

            ${
                isLoading
                    ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${[1, 2, 3].map(() => `<div class="h-56 rounded-2xl bg-slate-200/70 animate-pulse"></div>`).join('')}</div>`
                    : filtered.length > 0
                        ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${filtered.map(renderEventCard).join('')}</div>`
                        : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-3">
                                <i class="fa-solid fa-calendar-days text-3xl text-violet-500"></i>
                                <p class="text-sm font-bold text-slate-800">Aucun événement à venir pour le moment</p>
                                <p class="text-xs text-slate-500 max-w-md">Les amicales peuvent publier leurs prochains tournois, journées culturelles ou conférences directement depuis leur Espace Amicale.</p>
                            </div>`
            }

            ${renderEventModal()}
        `;

        bindEvents();
    }

    function bindEvents() {
        container.querySelector('#events-back-btn')?.addEventListener('click', () => onBackToCatalog?.());
        container.querySelector('#events-amicale-btn')?.addEventListener('click', () => onOpenAmicaleSpace?.());

        container.querySelectorAll('.evt-cat-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedCategory = btn.getAttribute('data-cat') || 'all';
                render();
            });
        });

        const searchEl = container.querySelector('#events-search-input');
        searchEl?.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            render();
            const nextInput = container.querySelector('#events-search-input');
            if (nextInput) {
                nextInput.focus();
                nextInput.setSelectionRange(searchQuery.length, searchQuery.length);
            }
        });

        container.querySelectorAll('.open-event-modal-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-event-id');
                activeModalEvent = events.find((e) => e.id === id) || null;
                registrationReceipt = null;
                setEventSEO(activeModalEvent);
                render();
            });
        });

        container.querySelectorAll('.share-event-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-share-id');
                const evt = events.find((e) => e.id === id);
                if (evt) shareEvent(evt, onShowToast);
            });
        });

        const handleModalShare = () => {
            const targetEvt = registrationReceipt ? registrationReceipt.event : activeModalEvent;
            if (targetEvt) shareEvent(targetEvt, onShowToast);
        };
        container.querySelector('#modal-share-event-btn')?.addEventListener('click', handleModalShare);
        container.querySelector('#receipt-share-event-btn')?.addEventListener('click', handleModalShare);

        const closeModal = () => {
            activeModalEvent = null;
            registrationReceipt = null;
            setEventSEO(null);
            render();
        };
        container.querySelector('#close-event-modal-btn')?.addEventListener('click', closeModal);
        container.querySelector('#event-modal-overlay')?.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'event-modal-overlay') {
                closeModal();
            }
        });

        container.querySelectorAll('.copy-coord-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const val = btn.getAttribute('data-copy');
                if (!val) return;
                try {
                    await navigator.clipboard.writeText(val);
                    onShowToast?.(`Numéro ${val} copié !`, 'success');
                } catch {}
            });
        });

        const form = container.querySelector('#event-registration-form');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!activeModalEvent) return;
            const submitBtn = container.querySelector('#submit-event-reg-btn');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Enregistrement...';
            }
            try {
                const fd = new FormData(form);
                const isPaid = Number(activeModalEvent.price_fcfa) > 0;
                const created = await registerForCampusEvent({
                    eventId: activeModalEvent.id,
                    studentName: fd.get('student_name'),
                    studentPhone: fd.get('student_phone'),
                    pavilionOrAddress: fd.get('pavilion_or_address'),
                    isPaid,
                });

                activeModalEvent.registered_count = (Number(activeModalEvent.registered_count) || 0) + 1;
                registrationReceipt = {
                    reference: created.reference,
                    studentName: created.student_name,
                    event: activeModalEvent,
                    isPaid,
                };
                onShowToast?.(isPaid ? 'Place pré-réservée !' : 'Participation confirmée !', 'success');
                render();
            } catch (err) {
                onShowToast?.(err.message || 'Erreur lors de la réservation.', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Réessayer';
                }
            }
        });
    }

    loadEvents();
    return container;
}

export default createCampusEventsView;
