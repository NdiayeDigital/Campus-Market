/**
 * Composant AmicalesHousingView
 * Page unifiée « Logements & Amicales » (#amicales / #logements).
 * - Annuaire des amicales officielles (UFR / Régions, contacts WhatsApp, badge vérifié, filtre vers leurs maisons)
 * - Maisons d'amicales officielles, chambres et colocations avec statut en direct
 * - Formulaire étudiant restreint aux chambres / colocations (validation Admin requise, jamais `maison_amicale`)
 * - Accès rapide vers l'Espace Amicale (connexion dédiée)
 */

import { escapeHTML, isValidSenegalPhone } from '../utils/security.js';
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
    openSubmitModal = false,
    onBackToCatalog,
    onOpenAmicaleSpace,
    onShowToast,
} = {}) {
    const container = document.createElement('section');
    container.id = 'amicales-housing-view';
    container.className = 'w-full max-w-7xl mx-auto min-w-0 flex flex-col gap-5 animate-fade-in';

    let activeSubTab = 'housings'; // 'housings' | 'amicales'
    let selectedType = 'all';
    let selectedPartnerId = null;
    let searchQuery = '';
    let housings = [];
    let amicales = [];
    let isLoading = true;
    let isSubmitModalOpen = Boolean(openSubmitModal);
    let submitModalOverlay = null;
    let savedBodyOverflow = '';

    function handleModalEscape(e) {
        if (e.key === 'Escape' && isSubmitModalOpen) {
            closeSubmitModal();
        }
    }

    function closeSubmitModal() {
        isSubmitModalOpen = false;
        if (submitModalOverlay) {
            submitModalOverlay.remove();
            submitModalOverlay = null;
        }
        if (typeof document !== 'undefined') {
            document.removeEventListener?.('keydown', handleModalEscape);
            if (document.body?.style) {
                document.body.style.overflow = savedBodyOverflow;
            }
        }
    }

    function openSubmitModalPortal() {
        if (typeof document === 'undefined' || !document.body) return;
        const stale = document.getElementById('student-housing-modal');
        if (stale && stale !== submitModalOverlay) {
            stale.remove();
        }
        if (submitModalOverlay) {
            isSubmitModalOpen = true;
            return;
        }

        isSubmitModalOpen = true;
        savedBodyOverflow = document.body.style?.overflow || '';
        if (document.body.style) {
            document.body.style.overflow = 'hidden';
        }

        submitModalOverlay = document.createElement('div');
        submitModalOverlay.id = 'student-housing-modal';
        submitModalOverlay.className = 'fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pt-safe animate-fade-in';
        submitModalOverlay.setAttribute('role', 'dialog');
        submitModalOverlay.setAttribute('aria-modal', 'true');
        submitModalOverlay.setAttribute('aria-labelledby', 'student-housing-modal-title');
        submitModalOverlay.innerHTML = `
            <div class="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden max-h-[calc(100dvh-1rem)] sm:max-h-[88dvh]">
                <!-- En-tête fixe : croix toujours visible sur mobile -->
                <div class="px-4 sm:px-5 pt-2.5 sm:pt-4 pb-3 border-b border-slate-100 bg-white shrink-0">
                    <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-2.5 sm:hidden"></div>
                    <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            <h3 id="student-housing-modal-title" class="font-heading font-extrabold text-base text-slate-900 leading-tight">
                                Publier un logement
                            </h3>
                            <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                Chambre, appartement, studio ou colocation — vérifié avant publication.
                            </p>
                        </div>
                        <button
                            type="button"
                            id="close-housing-modal"
                            aria-label="Fermer le formulaire"
                            class="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 flex items-center justify-center cursor-pointer transition-all shrink-0"
                        >
                            <i class="fa-solid fa-xmark text-base"></i>
                        </button>
                    </div>
                </div>

                <!-- Corps scrollable : les champs ne masquent jamais le bouton du bas -->
                <form id="student-housing-form" class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 flex flex-col gap-3">
                    <div class="bg-blue-50 border border-blue-200/80 rounded-xl p-3 text-[11px] text-blue-900 leading-relaxed flex items-start gap-2">
                        <i class="fa-solid fa-circle-info text-blue-600 mt-0.5 shrink-0"></i>
                        <span>Les <strong>Maisons d'Amicales</strong> officielles sont publiées exclusivement par les bureaux d'amicales connectés. Ici, vous pouvez proposer une chambre, un appartement, un studio ou une colocation.</span>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Type de logement *</label>
                        <select name="housing_type" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs font-semibold bg-white min-h-[42px]">
                            ${Object.values(STUDENT_HOUSING_TYPES).map((t) => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.label)}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Titre de l'annonce *</label>
                        <input type="text" name="title" required placeholder="Ex: Chambre meublée à 5 min de l'UIDT" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]">
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Quartier (Thiès) *</label>
                            <input type="text" name="neighborhood" required placeholder="Ex: Hersent, VCN..." class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]">
                        </div>
                        <div class="grid grid-cols-2 sm:contents gap-3">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Loyer / mois (FCFA)</label>
                                <input type="number" name="price_fcfa" min="0" inputmode="numeric" placeholder="20000" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]">
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Places dispo</label>
                                <input type="number" name="available_spots" min="1" inputmode="numeric" value="1" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]">
                            </div>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Votre nom</label>
                            <input type="text" name="contact_name" placeholder="Ex: Abdoulaye Diop" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Téléphone / WhatsApp *</label>
                            <input
                                type="tel"
                                name="contact_phone"
                                id="housing-contact-phone"
                                required
                                inputmode="tel"
                                autocomplete="tel"
                                pattern="[0-9+\\s().-]+"
                                title="Saisissez uniquement des chiffres, sans lettres (ex : 77 123 45 67)."
                                placeholder="77 000 00 00"
                                class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm sm:text-xs min-h-[42px]"
                            >
                            <p id="housing-phone-error" class="hidden text-[11px] font-semibold text-rose-600 mt-1">
                                Numéro invalide : chiffres uniquement, sans lettres (ex : 77 123 45 67).
                            </p>
                        </div>
                    </div>
                </form>

                <!-- Pied fixe : bouton de soumission toujours visible en bas -->
                <div class="px-4 sm:px-5 pt-3 pb-safe border-t border-slate-100 bg-white shrink-0">
                    <button
                        type="submit"
                        form="student-housing-form"
                        id="submit-housing-btn"
                        class="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white font-extrabold text-sm transition-all cursor-pointer min-h-[46px]"
                    >
                        Envoyer pour validation Admin
                    </button>
                </div>
            </div>
        `;

        submitModalOverlay.addEventListener('click', (e) => {
            if (e.target === submitModalOverlay) {
                closeSubmitModal();
            }
        });

        submitModalOverlay.querySelector('#close-housing-modal')?.addEventListener('click', () => {
            closeSubmitModal();
        });

        const form = submitModalOverlay.querySelector('#student-housing-form');
        const phoneInput = submitModalOverlay.querySelector('#housing-contact-phone');
        const phoneError = submitModalOverlay.querySelector('#housing-phone-error');

        phoneInput?.addEventListener('input', (e) => {
            const raw = e.target.value;
            const cleaned = raw.replace(/[^0-9+\s\-().]/g, '');
            if (raw !== cleaned) {
                e.target.value = cleaned;
                if (phoneError) {
                    phoneError.textContent = 'Le numéro de téléphone ne doit pas contenir de lettres.';
                    phoneError.classList.remove('hidden');
                }
            } else if (phoneError && (!cleaned || isValidSenegalPhone(cleaned))) {
                phoneError.classList.add('hidden');
            }
        });

        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const phoneValue = phoneInput?.value?.trim() || '';
            if (!isValidSenegalPhone(phoneValue)) {
                if (phoneError) {
                    phoneError.textContent = 'Numéro invalide : utilisez uniquement des chiffres, sans lettres (ex : 77 123 45 67).';
                    phoneError.classList.remove('hidden');
                }
                phoneInput?.focus();
                onShowToast?.('Numéro de téléphone invalide : chiffres uniquement, sans lettres.', 'error');
                return;
            }
            if (phoneError) phoneError.classList.add('hidden');
            const submitBtn = submitModalOverlay?.querySelector('#submit-housing-btn');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Envoi en cours...';
            }
            try {
                const fd = new FormData(form);
                await submitStudentHousing(Object.fromEntries(fd.entries()));
                closeSubmitModal();
                onShowToast?.('Logement envoyé ! Il sera visible après validation par l’Admin.', 'success');
            } catch (err) {
                onShowToast?.(err.message || 'Erreur lors de l’envoi.', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Envoyer pour validation Admin';
                }
            }
        });

        document.body.appendChild(submitModalOverlay);
        document.addEventListener?.('keydown', handleModalEscape);
    }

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
        const priceValue = Number(h.price_fcfa) || 0;
        const spotsCount = Number(h.available_spots) || 1;
        const photoUrl = h.image_url || h.banner_url || '';
        const waUrl = buildWhatsappUrl(
            h.contact_phone || h.partner?.whatsapp_phone,
            `Bonjour, je vous contacte depuis Campus Market (UIDT) au sujet du logement "${h.title}" à ${h.neighborhood}.`
        );

        return `
            <article class="bg-white rounded-2xl border shadow-card hover:shadow-card-hover overflow-hidden flex flex-col h-full min-w-0 transition-all duration-200 ${
                isOfficialAmicale
                    ? 'border-teal-200/90 hover:border-teal-400'
                    : 'border-slate-200/80 hover:border-primary/35'
            }">
                <!-- En-tête visuel uniforme et compact -->
                <div class="relative h-28 w-full shrink-0 overflow-hidden flex items-center justify-center ${
                    isOfficialAmicale
                        ? 'bg-gradient-to-br from-teal-50 via-emerald-50/80 to-cyan-50/60'
                        : 'bg-gradient-to-br from-slate-100 via-blue-50/50 to-slate-50'
                }">
                    ${
                        photoUrl
                            ? `<img src="${escapeHTML(photoUrl)}" alt="${escapeHTML(h.title)}" loading="lazy" class="w-full h-full object-cover object-center">`
                            : h.partner?.logo_url
                                ? `<img src="${escapeHTML(h.partner.logo_url)}" alt="${escapeHTML(orgName)}" loading="lazy" class="w-14 h-14 rounded-2xl object-cover bg-white border-2 border-white shadow-sm ring-1 ring-teal-200/70">`
                                : `<div class="w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-xs border ${
                                    isOfficialAmicale
                                        ? 'bg-white text-teal-600 border-teal-200/80'
                                        : 'bg-white text-primary border-slate-200/80'
                                }">
                                    <i class="fa-solid ${escapeHTML(typeCfg.icon)}"></i>
                                </div>`
                    }
                    ${photoUrl ? '<div class="absolute inset-0 bg-gradient-to-t from-slate-900/35 via-transparent to-slate-900/20 pointer-events-none"></div>' : ''}

                    <!-- Badges superposés (type & disponibilité) -->
                    <div class="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 min-w-0">
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shadow-2xs backdrop-blur-xs truncate max-w-[60%] ${
                            isOfficialAmicale
                                ? 'bg-white/95 text-teal-800 border-teal-200/90'
                                : 'bg-white/95 text-slate-700 border-slate-200/90'
                        }">
                            <i class="fa-solid ${escapeHTML(typeCfg.icon)} shrink-0 text-[9px]"></i>
                            <span class="truncate">${escapeHTML(typeCfg.label)}</span>
                        </span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 whitespace-nowrap shadow-2xs ${
                            isAvailable
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-700 text-white'
                        }">
                            ${isAvailable ? `${spotsCount} place${spotsCount > 1 ? 's' : ''}` : 'Complet'}
                        </span>
                    </div>
                </div>

                <!-- Corps de la carte -->
                <div class="p-3.5 sm:p-4 flex-1 flex flex-col gap-2.5 min-w-0">
                    <!-- Organisation / Badge vérifié -->
                    <div class="flex items-center gap-1.5 min-w-0 text-[11px] text-slate-500 font-semibold">
                        <i class="fa-solid ${h.partner_id ? 'fa-graduation-cap text-teal-600' : 'fa-user-check text-slate-400'} shrink-0 text-[10px]"></i>
                        <span class="truncate">${escapeHTML(orgName)}</span>
                        ${isVerified ? '<i class="fa-solid fa-circle-check text-primary shrink-0 text-[10px]" title="Amicale vérifiée"></i>' : ''}
                        ${isOfficialAmicale ? '<span class="ml-auto shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200/80">Officiel</span>' : ''}
                    </div>

                    <!-- Titre uniforme sur 2 lignes max -->
                    <h3 class="font-heading font-extrabold text-[15px] text-slate-900 leading-snug line-clamp-2 min-h-[2.6rem] break-words">
                        ${escapeHTML(h.title)}
                    </h3>

                    <!-- Prix & Quartier -->
                    <div class="flex flex-col gap-1.5 min-w-0">
                        <div class="flex items-baseline gap-1 flex-wrap">
                            ${
                                priceValue > 0
                                    ? `<span class="font-heading font-extrabold text-base text-slate-900">${priceValue.toLocaleString('fr-FR')} FCFA</span>
                                       <span class="text-[11px] font-semibold text-slate-400">/ mois</span>`
                                    : `<span class="font-heading font-bold text-sm text-amber-800">Tarif à convenir</span>`
                            }
                        </div>
                        <div class="inline-flex items-center gap-1.5 text-xs text-slate-600 min-w-0">
                            <i class="fa-solid fa-location-dot text-rose-500 shrink-0 text-[11px]"></i>
                            <span class="truncate font-medium">${escapeHTML(h.neighborhood)}</span>
                        </div>
                    </div>

                    ${h.description ? `<p class="text-xs text-slate-500 leading-relaxed line-clamp-2 break-words">${escapeHTML(h.description)}</p>` : ''}

                    <!-- Pied de carte aligné en bas -->
                    <div class="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                        <div class="text-[11px] text-slate-500 min-w-0 flex-1 truncate">
                            ${h.contact_name ? `Resp. : <strong class="text-slate-700 font-semibold">${escapeHTML(h.contact_name)}</strong>` : 'Contact direct'}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" data-share-housing="${escapeHTML(h.id)}" class="share-housing-btn w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors" title="Partager ce logement" aria-label="Partager ce logement">
                                <i class="fa-solid fa-share-nodes text-xs"></i>
                            </button>
                            ${
                                waUrl
                                    ? `<a href="${escapeHTML(waUrl)}" target="_blank" rel="noopener noreferrer"
                                        class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors min-h-[36px] shrink-0 whitespace-nowrap">
                                        <i class="fa-brands fa-whatsapp text-sm"></i>
                                        <span>Contacter</span>
                                    </a>`
                                    : `<span class="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">${escapeHTML(h.contact_phone)}</span>`
                            }
                        </div>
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
            <article class="bg-white rounded-2xl border border-slate-200/80 shadow-card p-4 flex flex-col h-full min-w-0 gap-3 hover:border-blue-300 transition-colors">
                <div class="flex items-start gap-3 min-w-0">
                    <div class="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                        ${
                            a.logo_url
                                ? `<img src="${escapeHTML(a.logo_url)}" alt="${escapeHTML(a.name)}" loading="lazy" class="w-full h-full object-cover">`
                                : `<i class="fa-solid fa-graduation-cap text-xl text-blue-600"></i>`
                        }
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5 min-w-0">
                            <h3 class="font-heading font-extrabold text-sm sm:text-base text-slate-900 truncate">
                                ${escapeHTML(a.name)}
                            </h3>
                            ${a.is_verified ? '<i class="fa-solid fa-circle-check text-blue-600 text-xs shrink-0" title="Amicale officielle"></i>' : ''}
                        </div>
                        ${a.region_or_ufr ? `<p class="text-xs font-semibold text-blue-700 truncate">${escapeHTML(a.region_or_ufr)}</p>` : ''}
                        ${a.bureau_location ? `<p class="text-[11px] text-slate-500 mt-0.5 truncate"><i class="fa-solid fa-location-dot mr-1"></i>${escapeHTML(a.bureau_location)}</p>` : ''}
                    </div>
                </div>

                ${a.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-2 break-words">${escapeHTML(a.description)}</p>` : ''}

                <div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    ${
                        amicaleHouses.length > 0
                            ? `<button type="button" data-filter-partner="${escapeHTML(a.id)}" class="filter-partner-houses-btn px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                                availableCount > 0 ? 'bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200' : 'bg-slate-100 text-slate-600'
                            }">
                                ${availableCount > 0 ? `${availableCount} maison(s) dispo` : 'Voir logements'} →
                            </button>`
                            : `<span class="text-[11px] font-semibold text-slate-400">Annuaire officiel</span>`
                    }
                    ${
                        waUrl
                            ? `<a href="${escapeHTML(waUrl)}" target="_blank" rel="noopener noreferrer"
                                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors min-h-[38px] whitespace-nowrap shrink-0">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                                <span>Contacter</span>
                            </a>`
                            : ''
                    }
                </div>
            </article>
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
                        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
                            <button type="button" data-type="all" class="type-filter-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                selectedType === 'all' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                            }">Tous (${housings.length})</button>
                            ${Object.values(HOUSING_TYPES)
                                .map((t) => {
                                    const count = housings.filter((h) => h.housing_type === t.id).length;
                                    return `
                                        <button type="button" data-type="${escapeHTML(t.id)}" class="type-filter-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                                            selectedType === t.id ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                                        }">${escapeHTML(t.label)} (${count})</button>
                                    `;
                                })
                                .join('')}
                            ${
                                selectedPartnerObj
                                    ? `<button type="button" id="clear-partner-filter-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 cursor-pointer shrink-0 whitespace-nowrap">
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
                    ? `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">${[1, 2, 3, 4, 5, 6]
                          .map(() => `<div class="rounded-2xl bg-white border border-slate-200/70 overflow-hidden h-[296px] flex flex-col">
                                  <div class="h-28 shimmer-placeholder shrink-0"></div>
                                  <div class="p-4 flex flex-col gap-3 flex-1">
                                      <div class="h-3 w-1/2 rounded-md shimmer-placeholder"></div>
                                      <div class="h-4 w-4/5 rounded-md shimmer-placeholder"></div>
                                      <div class="h-5 w-1/3 rounded-md shimmer-placeholder"></div>
                                      <div class="h-9 w-full rounded-xl shimmer-placeholder mt-auto"></div>
                                  </div>
                              </div>`)
                          .join('')}</div>`
                    : activeSubTab === 'housings'
                        ? filteredHousings.length > 0
                            ? `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">${filteredHousings.map(renderHousingCard).join('')}</div>`
                            : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-3">
                                    <i class="fa-solid fa-house-chimney text-3xl text-teal-500"></i>
                                    <p class="text-sm font-bold text-slate-800">Aucun logement disponible pour ces critères</p>
                                    <p class="text-xs text-slate-500 max-w-md">Vous avez une chambre ou colocation libre près du campus ? Proposez-la en 30 secondes.</p>
                                </div>`
                        : filteredAmicales.length > 0
                            ? `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 items-stretch">${filteredAmicales.map(renderAmicaleCard).join('')}</div>`
                            : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">Aucune amicale référencée pour cette recherche.</div>`
            }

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
            openSubmitModalPortal();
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

    }

    container.cleanup = () => {
        closeSubmitModal();
    };

    if (openSubmitModal) {
        openSubmitModalPortal();
    }
    loadData();
    return container;
}

export default createAmicalesHousingView;
