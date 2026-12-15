/**
 * Composant AmicalesHousingView
 * Page unifiée « Logements & Amicales » (#amicales / #logements).
 * - Annuaire des amicales officielles (UFR / Régions, contacts WhatsApp, badge vérifié, filtre vers leurs maisons)
 * - Maisons d'amicales officielles, chambres et colocations avec statut en direct
 * - Formulaire étudiant restreint aux chambres / colocations (validation Admin requise, jamais `maison_amicale`)
 * - Accès rapide vers l'Espace Amicale (connexion dédiée)
 */

import { escapeHTML } from '../utils/security.js';
import { shareLink } from '../utils/share.js';
import {
    HOUSING_TYPES,
    STUDENT_HOUSING_TYPES,
    fetchPublishedAmicales,
    fetchPublishedHousings,
    normalizeSenegalPhone,
    submitStudentHousing,
} from '../services/campus-life-service.js';

export function createAmicalesHousingView({
    currentUser = null,
    onBackToCatalog,
    onOpenAmicaleSpace,
    onShowToast,
} = {}) {
    const container = document.createElement('section');
    container.id = 'amicales-housing-view';
    container.className = 'w-full max-w-5xl mx-auto flex flex-col gap-5 animate-fade-in';

    let activeSubTab = 'housings'; // 'housings' | 'amicales'
    let selectedType = 'all';
    let selectedPartnerId = null;
    let searchQuery = '';
    let housings = [];
    let amicales = [];
    let isLoading = true;
    let isSubmitModalOpen = false;

    async function loadData() {
        isLoading = true;
        render();
        try {
            const [hData, aData] = await Promise.all([
                fetchPublishedHousings(),
                fetchPublishedAmicales(),
            ]);
            housings = hData;
            amicales = aData;
        } catch (err) {
            console.warn('[AmicalesHousingView] Erreur chargement:', err);
        } finally {
            isLoading = false;
            render();
        }
    }

    function getFilteredHousings() {
        const q = searchQuery.trim().toLowerCase();
        return housings.filter((h) => {
            if (selectedPartnerId && h.partner_id !== selectedPartnerId) return false;
            if (selectedType !== 'all' && h.housing_type !== selectedType) return false;
            if (!q) return true;
            const hay = [
                h.title,
                h.neighborhood,
                h.amicale_name,
                h.partner?.name,
                h.description,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }

    function getFilteredAmicales() {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return amicales;
        return amicales.filter((a) => {
            const hay = [a.name, a.region_or_ufr, a.description, a.bureau_location]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }

    function buildWhatsappUrl(phone, text) {
        const normalized = normalizeSenegalPhone(phone);
        if (!normalized) return '';
        return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
    }

    function renderHousingCard(h) {
        const typeCfg = HOUSING_TYPES[h.housing_type] || HOUSING_TYPES.chambre;
        const isAvailable = h.status === 'available';
        const isOfficialAmicale = Boolean(h.partner_id) && h.housing_type === 'maison_amicale';
        const orgName = h.partner?.name || 'Annonce étudiante vérifiée';
        const isVerified = Boolean(h.partner?.is_verified);
        const waUrl = buildWhatsappUrl(
            h.contact_phone || h.partner?.whatsapp_phone,
            `Bonjour, je vous contacte depuis Campus Market (UIDT) au sujet du logement "${h.title}" à ${h.neighborhood}.`
        );

        return `
            <article class="bg-white rounded-2xl border shadow-2xs p-4 flex flex-col justify-between gap-3 transition-all ${
                isOfficialAmicale
                    ? 'border-teal-200/90 hover:border-teal-400 ring-1 ring-teal-50'
                    : 'border-slate-200/80 hover:border-slate-300'
            }">
                <div class="flex flex-col gap-2.5">
                    <div class="flex items-start justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                isOfficialAmicale
                                    ? 'bg-teal-50 text-teal-800 border-teal-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                            }">
                                <i class="fa-solid ${escapeHTML(typeCfg.icon)}"></i>
                                <span>${escapeHTML(typeCfg.label)}</span>
                            </span>
                            ${
                                isOfficialAmicale
                                    ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">Officiel Amicale</span>'
                                    : ''
                            }
                        </div>
                        <span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 ${
                            isAvailable
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                        }">
                            ${
                                isAvailable
                                    ? `${Number(h.available_spots) || 1} place${Number(h.available_spots) > 1 ? 's' : ''} dispo`
                                    : 'Complet'
                            }
                        </span>
                    </div>

                    <div>
                        <h3 class="font-heading font-extrabold text-base text-slate-900 leading-snug">
                            ${escapeHTML(h.title)}
                        </h3>
                        <p class="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-1.5">
                            ${
                                h.partner?.logo_url
                                    ? `<img src="${escapeHTML(h.partner.logo_url)}" alt="${escapeHTML(orgName)}" class="w-5 h-5 rounded-full object-cover border border-slate-200 shrink-0">`
                                    : `<i class="fa-solid ${h.partner_id ? 'fa-graduation-cap text-teal-600' : 'fa-user-check text-slate-400'}"></i>`
                            }
                            <span>${escapeHTML(orgName)}</span>
                            ${isVerified ? '<i class="fa-solid fa-circle-check text-blue-600" title="Amicale vérifiée"></i>' : ''}
                        </p>
                    </div>

                    <div class="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span class="inline-flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/70">
                            <i class="fa-solid fa-location-dot text-rose-500"></i>
                            ${escapeHTML(h.neighborhood)}
                        </span>
                        <span class="inline-flex items-center gap-1 bg-amber-50 text-amber-900 font-extrabold px-2.5 py-1 rounded-lg border border-amber-200/70">
                            <i class="fa-solid fa-coins text-amber-600"></i>
                            ${Number(h.price_fcfa) > 0 ? `${Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA / mois` : 'Tarif à convenir'}
                        </span>
                    </div>

                    ${h.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${escapeHTML(h.description)}</p>` : ''}
                </div>

                <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div class="text-[11px] text-slate-500 truncate">
                        ${h.contact_name ? `Resp. : <strong class="text-slate-700">${escapeHTML(h.contact_name)}</strong>` : 'Contact direct'}
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-share-housing="${escapeHTML(h.id)}" class="share-housing-btn w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer shrink-0" title="Partager ce logement">
                            <i class="fa-solid fa-share-nodes text-xs"></i>
                        </button>
                        ${
                            waUrl
                                ? `<a href="${escapeHTML(waUrl)}" target="_blank" rel="noopener noreferrer"
                                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors min-h-[38px] shrink-0">
                                    <i class="fa-brands fa-whatsapp text-sm"></i>
                                    <span>Contacter</span>
                                </a>`
                                : `<span class="text-xs font-bold text-slate-700">${escapeHTML(h.contact_phone)}</span>`
                        }
                    </div>
                </div>
            </article>
        `;
    }

    function renderAmicaleCard(a) {
        const waUrl = buildWhatsappUrl(
            a.whatsapp_phone,
            `Bonjour ${a.name}, je vous contacte depuis Campus Market (UIDT) pour obtenir des informations sur votre amicale.`
        );
        const amicaleHouses = housings.filter((h) => h.partner_id === a.id);
        const availableCount = amicaleHouses.filter((h) => h.status === 'available').length;

        return `
            <article class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 flex flex-col justify-between gap-3 hover:border-blue-300 transition-colors">
                <div class="flex items-start gap-3">
                    <div class="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                        ${
                            a.logo_url
                                ? `<img src="${escapeHTML(a.logo_url)}" alt="${escapeHTML(a.name)}" class="w-full h-full object-cover">`
                                : `<i class="fa-solid fa-graduation-cap text-xl text-blue-600"></i>`
                        }
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5">
                            <h3 class="font-heading font-extrabold text-sm sm:text-base text-slate-900 truncate">
                                ${escapeHTML(a.name)}
                            </h3>
                            ${a.is_verified ? '<i class="fa-solid fa-circle-check text-blue-600 text-xs shrink-0" title="Amicale officielle"></i>' : ''}
                        </div>
                        ${a.region_or_ufr ? `<p class="text-xs font-semibold text-blue-700">${escapeHTML(a.region_or_ufr)}</p>` : ''}
                        ${a.bureau_location ? `<p class="text-[11px] text-slate-500 mt-0.5"><i class="fa-solid fa-location-dot mr-1"></i>${escapeHTML(a.bureau_location)}</p>` : ''}
                    </div>
                </div>

                ${a.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${escapeHTML(a.description)}</p>` : ''}

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    ${
                        amicaleHouses.length > 0
                            ? `<button type="button" data-filter-partner="${escapeHTML(a.id)}" class="filter-partner-houses-btn px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer transition-colors ${
                                availableCount > 0 ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200' : 'bg-slate-100 text-slate-600'
                            }">
                                ${availableCount > 0 ? `${availableCount} maison(s) dispo` : 'Voir logements'} →
                            </button>`
                            : `<span class="text-[11px] font-semibold text-slate-400">Annuaire officiel</span>`
                    }
                    ${
                        waUrl
                            ? `<a href="${escapeHTML(waUrl)}" target="_blank" rel="noopener noreferrer"
                                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors min-h-[38px]">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                                <span>Contacter</span>
                            </a>`
                            : ''
                    }
                </div>
            </article>
        `;
    }

    function renderSubmitModal() {
        if (!isSubmitModalOpen) return '';
        return `
            <div id="student-housing-modal" class="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                <div class="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 class="font-heading font-extrabold text-base text-slate-900">Proposer une chambre ou colocation</h3>
                            <p class="text-[11px] text-slate-500">Vérifiée par l'administration avant publication.</p>
                        </div>
                        <button type="button" id="close-housing-modal" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    </div>
                    <form id="student-housing-form" class="p-5 overflow-y-auto flex flex-col gap-3">
                        <div class="bg-blue-50 border border-blue-200/80 rounded-xl p-3 text-[11px] text-blue-900 leading-relaxed flex items-start gap-2">
                            <i class="fa-solid fa-circle-info text-blue-600 mt-0.5"></i>
                            <span>Les <strong>Maisons d'Amicales</strong> officielles sont publiées exclusivement par les bureaux d'amicales connectés. Ici, vous pouvez proposer une chambre, une colocation ou un logement étudiant.</span>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Type de logement *</label>
                            <select name="housing_type" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
                                ${Object.values(STUDENT_HOUSING_TYPES).map((t) => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.label)}</option>`).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Titre de l'annonce *</label>
                            <input type="text" name="title" required placeholder="Ex: Chambre meublée à 5 min de l'UIDT" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Quartier (Thiès) *</label>
                                <input type="text" name="neighborhood" required placeholder="Ex: Hersent, VCN..." class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Loyer / mois (FCFA)</label>
                                <input type="number" name="price_fcfa" min="0" placeholder="20000" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Places dispo</label>
                                <input type="number" name="available_spots" min="1" value="1" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Votre nom</label>
                                <input type="text" name="contact_name" placeholder="Ex: Abdoulaye Diop" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Téléphone / WhatsApp *</label>
                                <input type="tel" name="contact_phone" required placeholder="77 000 00 00" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Détails utiles</label>
                            <textarea name="description" rows="2" placeholder="Distance du campus, conditions, Wi-Fi, eau..." class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"></textarea>
                        </div>
                        <button type="submit" id="submit-housing-btn" class="mt-1 w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm transition-colors cursor-pointer">
                            Envoyer pour validation Admin
                        </button>
                    </form>
                </div>
            </div>
        `;
    }

    function render() {
        const filteredHousings = getFilteredHousings();
        const filteredAmicales = getFilteredAmicales();
        const isAmicaleUser = currentUser?.role === 'amicale';
        const selectedPartnerObj = selectedPartnerId ? amicales.find((a) => a.id === selectedPartnerId) : null;

        container.innerHTML = `
            <div class="bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col gap-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" id="housing-back-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Accueil</span>
                    </button>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" id="open-submit-housing-btn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-extrabold shadow-xs transition-colors cursor-pointer">
                            <i class="fa-solid fa-plus"></i>
                            <span>Proposer un logement</span>
                        </button>
                        <button type="button" id="open-amicale-space-btn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/35 hover:bg-slate-900/50 border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer">
                            <i class="fa-solid fa-graduation-cap"></i>
                            <span>${isAmicaleUser ? 'Mon Dashboard Amicale' : 'Espace Amicale'}</span>
                        </button>
                    </div>
                </div>
                <div>
                    <h1 class="font-heading font-extrabold text-xl sm:text-2xl tracking-tight">
                        Logements & Amicales UIDT
                    </h1>
                    <p class="text-xs sm:text-sm text-teal-50/90 mt-1 max-w-2xl">
                        Consultez les maisons officielles des amicales, les chambres étudiantes à Thiès et contactez les responsables en 1 tap.
                    </p>
                </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    <button type="button" data-subtab="housings" class="subtab-btn flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        activeSubTab === 'housings' ? 'bg-white text-teal-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }">
                        Logements (${housings.length})
                    </button>
                    <button type="button" data-subtab="amicales" class="subtab-btn flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        activeSubTab === 'amicales' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }">
                        Amicales (${amicales.length})
                    </button>
                </div>

                <div class="relative flex-1 sm:max-w-xs">
                    <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input
                        type="search"
                        id="housing-search-input"
                        value="${escapeHTML(searchQuery)}"
                        placeholder="Quartier, amicale, UFR..."
                        class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-teal-500"
                    >
                </div>
            </div>

            ${
                activeSubTab === 'housings'
                    ? `
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" data-type="all" class="type-filter-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                                selectedType === 'all' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                            }">Tous (${housings.length})</button>
                            ${Object.values(HOUSING_TYPES)
                                .map((t) => {
                                    const count = housings.filter((h) => h.housing_type === t.id).length;
                                    return `
                                        <button type="button" data-type="${escapeHTML(t.id)}" class="type-filter-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                                            selectedType === t.id ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                                        }">${escapeHTML(t.label)} (${count})</button>
                                    `;
                                })
                                .join('')}
                            ${
                                selectedPartnerObj
                                    ? `<button type="button" id="clear-partner-filter-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 cursor-pointer">
                                            <span>${escapeHTML(selectedPartnerObj.name)}</span>
                                            <i class="fa-solid fa-xmark"></i>
                                        </button>`
                                    : ''
                            }
                        </div>
                    `
                    : ''
            }

            ${
                isLoading
                    ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${[1, 2, 3, 4].map(() => `<div class="h-40 rounded-2xl bg-slate-200/70 animate-pulse"></div>`).join('')}</div>`
                    : activeSubTab === 'housings'
                        ? filteredHousings.length > 0
                            ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${filteredHousings.map(renderHousingCard).join('')}</div>`
                            : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-3">
                                    <i class="fa-solid fa-house-chimney text-3xl text-teal-500"></i>
                                    <p class="text-sm font-bold text-slate-800">Aucun logement disponible pour ces critères</p>
                                    <p class="text-xs text-slate-500 max-w-md">Vous avez une chambre ou colocation libre près du campus ? Proposez-la en 30 secondes.</p>
                                </div>`
                        : filteredAmicales.length > 0
                            ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${filteredAmicales.map(renderAmicaleCard).join('')}</div>`
                            : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">Aucune amicale référencée pour cette recherche.</div>`
            }

            ${renderSubmitModal()}
        `;

        bindEvents();
    }

    function bindEvents() {
        container.querySelector('#housing-back-btn')?.addEventListener('click', () => {
            onBackToCatalog?.();
        });

        container.querySelector('#open-amicale-space-btn')?.addEventListener('click', () => {
            onOpenAmicaleSpace?.();
        });

        container.querySelector('#open-submit-housing-btn')?.addEventListener('click', () => {
            isSubmitModalOpen = true;
            render();
        });

        container.querySelector('#close-housing-modal')?.addEventListener('click', () => {
            isSubmitModalOpen = false;
            render();
        });

        container.querySelectorAll('.subtab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeSubTab = btn.getAttribute('data-subtab') || 'housings';
                render();
            });
        });

        container.querySelectorAll('.type-filter-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedType = btn.getAttribute('data-type') || 'all';
                render();
            });
        });

        container.querySelectorAll('.filter-partner-houses-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedPartnerId = btn.getAttribute('data-filter-partner') || null;
                activeSubTab = 'housings';
                selectedType = 'all';
                render();
            });
        });

        container.querySelector('#clear-partner-filter-btn')?.addEventListener('click', () => {
            selectedPartnerId = null;
            render();
        });

        container.querySelectorAll('.share-housing-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const hId = btn.getAttribute('data-share-housing');
                const h = housings.find((item) => item.id === hId);
                if (!h) return;
                const priceText = Number(h.price_fcfa) > 0 ? `${Number(h.price_fcfa).toLocaleString('fr-FR')} FCFA/mois` : 'Tarif à convenir';
                shareLink({
                    title: `${h.title} — Logements UIDT`,
                    text: `🏠 ${h.title} (${h.neighborhood} · ${priceText}) sur Campus Market UIDT :`,
                    url: `${window.location.origin}/#logements`,
                    onShowToast,
                });
            });
        });

        const searchEl = container.querySelector('#housing-search-input');
        searchEl?.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            render();
            const nextInput = container.querySelector('#housing-search-input');
            if (nextInput) {
                nextInput.focus();
                nextInput.setSelectionRange(searchQuery.length, searchQuery.length);
            }
        });

        const form = container.querySelector('#student-housing-form');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = container.querySelector('#submit-housing-btn');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Envoi en cours...';
            }
            try {
                const fd = new FormData(form);
                await submitStudentHousing(Object.fromEntries(fd.entries()));
                isSubmitModalOpen = false;
                onShowToast?.('Logement envoyé ! Il sera visible après validation par l’Admin.', 'success');
                render();
            } catch (err) {
                onShowToast?.(err.message || 'Erreur lors de l’envoi.', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Envoyer pour validation Admin';
                }
            }
        });
    }

    loadData();
    return container;
}

export default createAmicalesHousingView;
