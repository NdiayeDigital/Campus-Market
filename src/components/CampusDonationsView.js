/**
 * Composant CampusDonationsView
 * Page « Dons & Solidarité Amicales » (#dons / #solidarite).
 * - Campagnes portées par les amicales vérifiées (caisse sociale, maison d'amicale, projets)
 * - Paiement direct Amicale <-> Donateur (Wave / Orange Money, 0% commission)
 * - Barre de progression basée sur les dons confirmés par l'amicale + liste des donateurs (option anonyme)
 * - Partage direct (Web Share / Copier le lien + WhatsApp)
 */

import { escapeHTML } from '../utils/security.js';
import { shareDonation, getDonationWhatsAppShareUrl } from '../utils/share.js';
import { setDonationSEO } from '../utils/seo.js';
import {
    DONATION_CATEGORIES,
    fetchActiveDonations,
    fetchPublicDonationDonors,
    normalizeSenegalPhone,
    submitDonationPledge,
} from '../services/campus-life-service.js';

export function createCampusDonationsView({
    initialDonationId = null,
    currentUser = null,
    onBackToCatalog,
    onOpenAmicaleSpace,
    onShowToast,
} = {}) {
    const container = document.createElement('section');
    container.id = 'campus-donations-view';
    container.className = 'w-full max-w-5xl mx-auto flex flex-col gap-5 animate-fade-in';

    let donations = [];
    let isLoading = true;
    let selectedCategory = 'all';
    let searchQuery = '';
    let activeModalCampaign = null;
    let modalDonors = [];
    let isLoadingDonors = false;
    let pledgeReceipt = null; // { reference, campaign, donorName, amountFcfa }

    function getEffectiveCoordinates(campaign) {
        return {
            contactName: campaign.contact_name || campaign.partner?.name || 'Trésorerie Amicale',
            whatsapp: campaign.contact_whatsapp || campaign.partner?.whatsapp_phone || '',
            wave: campaign.payment_wave_phone || campaign.partner?.wave_phone || '',
            om: campaign.payment_om_phone || campaign.partner?.om_phone || '',
            instructions: campaign.payment_instructions || '',
        };
    }

    async function openCampaignModal(campaign) {
        activeModalCampaign = campaign;
        pledgeReceipt = null;
        modalDonors = [];
        isLoadingDonors = Boolean(campaign);
        setDonationSEO(campaign);
        render();

        if (campaign) {
            modalDonors = await fetchPublicDonationDonors(campaign.id);
            isLoadingDonors = false;
            render();
        }
    }

    async function loadDonations() {
        isLoading = true;
        render();
        try {
            donations = await fetchActiveDonations();
            if (initialDonationId) {
                const target = donations.find((d) => d.id === initialDonationId);
                if (target) {
                    await openCampaignModal(target);
                    return;
                }
                onShowToast?.('Campagne de don introuvable ou clôturée.', 'info');
            }
        } catch (err) {
            console.warn('[CampusDonationsView] Erreur chargement:', err);
        } finally {
            isLoading = false;
            render();
        }
    }

    function getFilteredDonations() {
        const q = searchQuery.trim().toLowerCase();
        return donations.filter((d) => {
            if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;
            if (!q) return true;
            const hay = [d.title, d.description, d.partner?.name, d.partner?.region_or_ufr]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
    }

    function renderProgressBlock(campaign) {
        const collected = Number(campaign.confirmed_amount_fcfa) || 0;
        const goal = Number(campaign.goal_amount_fcfa) || 0;
        const donorsCount = Number(campaign.confirmed_count) || 0;
        const pct = goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;

        return `
            <div class="flex flex-col gap-1.5 bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <div class="flex items-baseline justify-between gap-2 text-xs">
                    <span class="font-extrabold text-rose-700">${collected.toLocaleString('fr-FR')} FCFA collectés</span>
                    ${
                        goal > 0
                            ? `<span class="text-[11px] font-bold text-slate-500">sur ${goal.toLocaleString('fr-FR')} F (${pct}%)</span>`
                            : `<span class="text-[11px] font-semibold text-slate-500">${donorsCount} donateur${donorsCount > 1 ? 's' : ''}</span>`
                    }
                </div>
                ${
                    goal > 0
                        ? `<div class="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div class="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-600 transition-all duration-300" style="width: ${pct}%"></div>
                           </div>
                           <div class="flex items-center justify-between text-[10px] text-slate-500 font-semibold">
                               <span>${donorsCount} donateur${donorsCount > 1 ? 's' : ''} confirmé${donorsCount > 1 ? 's' : ''}</span>
                               ${campaign.pending_count > 0 ? `<span>${campaign.pending_count} en vérification</span>` : ''}
                           </div>`
                        : ''
                }
            </div>
        `;
    }

    function renderCampaignCard(d) {
        const catCfg = DONATION_CATEGORIES[d.category] || DONATION_CATEGORIES.social;
        const orgName = d.partner?.name || 'Amicale UIDT';
        const isVerified = Boolean(d.partner?.is_verified);
        const isCompleted = d.status === 'completed';

        return `
            <article class="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col justify-between hover:border-rose-300 transition-colors">
                <div>
                    ${
                        d.banner_url
                            ? `<div class="aspect-video w-full bg-slate-100 overflow-hidden relative">
                                    <img src="${escapeHTML(d.banner_url)}" alt="${escapeHTML(d.title)}" class="w-full h-full object-cover">
                                    ${isCompleted ? '<span class="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-blue-600 text-white shadow-xs">Objectif atteint</span>' : ''}
                               </div>`
                            : `<div class="px-4 pt-4 flex items-center justify-between gap-2">
                                    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${escapeHTML(catCfg.badgeClass)}">
                                        <i class="fa-solid ${escapeHTML(catCfg.icon)}"></i>
                                        <span>${escapeHTML(catCfg.label)}</span>
                                    </span>
                                    ${isCompleted ? '<span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800">Objectif atteint</span>' : ''}
                               </div>`
                    }

                    <div class="p-4 flex flex-col gap-2.5">
                        <h3 class="font-heading font-extrabold text-base text-slate-900 leading-snug">
                            ${escapeHTML(d.title)}
                        </h3>
                        <p class="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
                            ${
                                d.partner?.logo_url
                                    ? `<img src="${escapeHTML(d.partner.logo_url)}" alt="${escapeHTML(orgName)}" class="w-5 h-5 rounded-full object-cover border border-slate-200 shrink-0">`
                                    : `<i class="fa-solid fa-graduation-cap text-rose-600"></i>`
                            }
                            <span>${escapeHTML(orgName)}</span>
                            ${isVerified ? '<i class="fa-solid fa-circle-check text-blue-600" title="Amicale vérifiée"></i>' : ''}
                        </p>
                        ${d.description ? `<p class="text-xs text-slate-600 leading-relaxed line-clamp-2">${escapeHTML(d.description)}</p>` : ''}
                        ${renderProgressBlock(d)}
                    </div>
                </div>

                <div class="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center gap-2">
                    <button
                        type="button"
                        data-donation-id="${escapeHTML(d.id)}"
                        class="open-donation-modal-btn flex-1 py-2.5 px-3 rounded-xl font-extrabold text-xs transition-colors cursor-pointer min-h-[40px] ${
                            isCompleted
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                : 'bg-rose-600 hover:bg-rose-700 text-white'
                        }"
                    >
                        ${isCompleted ? 'Voir les détails' : 'Faire un don'}
                    </button>
                    <button
                        type="button"
                        data-share-don-id="${escapeHTML(d.id)}"
                        class="share-donation-btn w-10 h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
                        title="Copier ou partager le lien"
                    >
                        <i class="fa-solid fa-share-nodes text-xs"></i>
                    </button>
                    <a
                        href="${escapeHTML(getDonationWhatsAppShareUrl(d))}"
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

    function renderCoordinatesBox(coords) {
        const hasAny = coords.whatsapp || coords.wave || coords.om || coords.instructions;
        if (!hasAny) return '';
        return `
            <div class="bg-slate-50 rounded-2xl border border-slate-200/80 p-3.5 text-left flex flex-col gap-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                        Paiement direct à l'Amicale
                    </span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">0% commission</span>
                </div>
                <p class="text-xs font-bold text-slate-800">
                    <i class="fa-solid fa-user-tie text-rose-600 mr-1.5"></i>
                    ${escapeHTML(coords.contactName)}
                </p>
                ${
                    coords.wave
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-sky-200">
                                <span class="text-xs font-bold text-sky-900">Wave : ${escapeHTML(coords.wave)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.wave)}" class="copy-don-coord-btn px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-bold cursor-pointer">Copier</button>
                           </div>`
                        : ''
                }
                ${
                    coords.om
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-orange-200">
                                <span class="text-xs font-bold text-orange-900">Orange Money : ${escapeHTML(coords.om)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.om)}" class="copy-don-coord-btn px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-[11px] font-bold cursor-pointer">Copier</button>
                           </div>`
                        : ''
                }
                ${
                    coords.whatsapp
                        ? `<div class="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200">
                                <span class="text-xs font-bold text-emerald-900">WhatsApp : ${escapeHTML(coords.whatsapp)}</span>
                                <button type="button" data-copy="${escapeHTML(coords.whatsapp)}" class="copy-don-coord-btn px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold cursor-pointer">Copier</button>
                           </div>`
                        : ''
                }
                ${
                    coords.instructions
                        ? `<p class="text-[11px] text-slate-600 leading-relaxed"><i class="fa-solid fa-circle-info text-rose-600 mr-1"></i>${escapeHTML(coords.instructions)}</p>`
                        : ''
                }
            </div>
        `;
    }

    function renderDonationModal() {
        if (!activeModalCampaign && !pledgeReceipt) return '';
        const campaign = pledgeReceipt ? pledgeReceipt.campaign : activeModalCampaign;
        const coords = getEffectiveCoordinates(campaign);
        const waDigits = normalizeSenegalPhone(coords.whatsapp);

        if (pledgeReceipt) {
            const proofMsg = `Bonjour ${coords.contactName}, je viens d'envoyer un don de ${Number(pledgeReceipt.amountFcfa).toLocaleString('fr-FR')} FCFA pour "${campaign.title}" (Réf: ${pledgeReceipt.reference}).`;
            const waProofUrl = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(proofMsg)}` : '';
            return `
                <div id="donation-modal-overlay" class="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                    <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 flex flex-col gap-4 text-center">
                        <div class="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-2xl">
                            <i class="fa-solid fa-heart"></i>
                        </div>
                        <div>
                            <span class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800">
                                Référence : ${escapeHTML(pledgeReceipt.reference)}
                            </span>
                            <h3 class="font-heading font-extrabold text-lg text-slate-900 mt-2">
                                Merci pour votre solidarité !
                            </h3>
                            <p class="text-xs text-slate-600 mt-1">
                                Effectuez votre transfert de <strong>${Number(pledgeReceipt.amountFcfa).toLocaleString('fr-FR')} FCFA</strong> vers l'amicale puis envoyez la capture sur WhatsApp pour validation dans la jauge publique.
                            </p>
                        </div>

                        ${renderCoordinatesBox(coords)}

                        <div class="flex flex-col gap-2">
                            ${
                                waProofUrl
                                    ? `<a href="${escapeHTML(waProofUrl)}" target="_blank" rel="noopener noreferrer" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 transition-colors">
                                            <i class="fa-brands fa-whatsapp text-base"></i>
                                            <span>Envoyer ma preuve sur WhatsApp</span>
                                       </a>`
                                    : ''
                            }
                            <div class="grid grid-cols-2 gap-2">
                                <button type="button" id="receipt-share-don-btn" class="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                                    <i class="fa-solid fa-link"></i>
                                    <span>Copier le lien</span>
                                </button>
                                <a href="${escapeHTML(getDonationWhatsAppShareUrl(campaign))}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors">
                                    <i class="fa-brands fa-whatsapp text-sm"></i>
                                    <span>Partager la collecte</span>
                                </a>
                            </div>
                            <button type="button" id="close-donation-modal-btn" class="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer">
                                Fermer
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        const isCompleted = campaign.status === 'completed';
        return `
            <div id="donation-modal-overlay" class="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
                <div class="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <h3 class="font-heading font-extrabold text-base text-slate-900 truncate">${escapeHTML(campaign.title)}</h3>
                            <p class="text-[11px] text-slate-500">${escapeHTML(campaign.partner?.name || 'Amicale UIDT')}</p>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" id="modal-share-don-btn" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer" title="Copier ou partager le lien">
                                <i class="fa-solid fa-share-nodes text-xs"></i>
                            </button>
                            <a href="${escapeHTML(getDonationWhatsAppShareUrl(campaign))}" target="_blank" rel="noopener noreferrer" class="w-8 h-8 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors" title="Partager sur WhatsApp">
                                <i class="fa-brands fa-whatsapp text-sm"></i>
                            </a>
                            <button type="button" id="close-donation-modal-btn" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <div class="p-5 overflow-y-auto flex flex-col gap-4">
                        ${campaign.description ? `<p class="text-xs text-slate-600 leading-relaxed">${escapeHTML(campaign.description)}</p>` : ''}
                        ${renderProgressBlock(campaign)}
                        ${renderCoordinatesBox(coords)}

                        ${
                            !isCompleted
                                ? `<form id="donation-pledge-form" class="flex flex-col gap-3">
                                        <div>
                                            <label class="block text-xs font-bold text-slate-700 mb-1.5">Montant du don (FCFA) *</label>
                                            <div class="grid grid-cols-4 gap-2 mb-2">
                                                ${[500, 1000, 2000, 5000]
                                                    .map((amt) => `<button type="button" data-quick-amt="${amt}" class="quick-don-amt-btn py-1.5 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-700 text-xs font-extrabold cursor-pointer">${amt.toLocaleString('fr-FR')} F</button>`)
                                                    .join('')}
                                            </div>
                                            <input type="number" id="don-amount-input" name="amount_fcfa" min="100" step="50" required placeholder="Ex: 1000" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold">
                                        </div>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label class="block text-xs font-bold text-slate-700 mb-1">Nom complet *</label>
                                                <input type="text" name="donor_name" required placeholder="Ex: Moussa Diop" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                            </div>
                                            <div>
                                                <label class="block text-xs font-bold text-slate-700 mb-1">Téléphone / WhatsApp *</label>
                                                <input type="tel" name="donor_phone" required placeholder="77 000 00 00" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                                            <div>
                                                <label class="block text-xs font-bold text-slate-700 mb-1">Moyen de transfert</label>
                                                <select name="payment_method" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white">
                                                    <option value="wave">Wave</option>
                                                    <option value="om">Orange Money</option>
                                                    <option value="cash">Espèces au bureau</option>
                                                </select>
                                            </div>
                                            <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-4 cursor-pointer">
                                                <input type="checkbox" name="is_anonymous" class="rounded border-slate-300 text-rose-600">
                                                <span>Rester anonyme publiquement</span>
                                            </label>
                                        </div>
                                        <div>
                                            <label class="block text-xs font-bold text-slate-700 mb-1">Mot d'encouragement (optionnel)</label>
                                            <input type="text" name="message" maxlength="140" placeholder="Bon courage à toute l'amicale !" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs">
                                        </div>
                                        <button type="submit" id="submit-donation-btn" class="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs sm:text-sm transition-colors cursor-pointer">
                                            Déclarer mon don
                                        </button>
                                   </form>`
                                : ''
                        }

                        <div class="border-t border-slate-100 pt-3 flex flex-col gap-2">
                            <h4 class="text-xs font-extrabold text-slate-700">Derniers donateurs confirmés</h4>
                            ${
                                isLoadingDonors
                                    ? `<p class="text-[11px] text-slate-400">Chargement...</p>`
                                    : modalDonors.length === 0
                                        ? `<p class="text-[11px] text-slate-500">Soyez le premier à soutenir cette initiative !</p>`
                                        : `<div class="flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                                                ${modalDonors
                                                    .map(
                                                        (donor) => `
                                                        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs">
                                                            <div class="min-w-0">
                                                                <p class="font-bold text-slate-800 truncate">${escapeHTML(donor.display_name)}</p>
                                                                ${donor.message ? `<p class="text-[11px] text-slate-500 truncate">« ${escapeHTML(donor.message)} »</p>` : ''}
                                                            </div>
                                                            <span class="font-extrabold text-rose-700 shrink-0">${Number(donor.amount_fcfa).toLocaleString('fr-FR')} F</span>
                                                        </div>
                                                    `
                                                    )
                                                    .join('')}
                                           </div>`
                            }
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    function render() {
        const filtered = getFilteredDonations();
        const isAmicaleUser = currentUser?.role === 'amicale';

        container.innerHTML = `
            <div class="bg-gradient-to-br from-rose-600 via-pink-600 to-rose-700 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col gap-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <button type="button" id="donations-back-btn" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer">
                        <i class="fa-solid fa-arrow-left"></i>
                        <span>Retour accueil</span>
                    </button>
                    <button type="button" id="donations-amicale-btn" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-extrabold shadow-xs transition-colors cursor-pointer">
                        <i class="fa-solid fa-graduation-cap"></i>
                        <span>${isAmicaleUser ? 'Gérer mes collectes' : 'Espace Amicale'}</span>
                    </button>
                </div>
                <div>
                    <h1 class="font-heading font-extrabold text-xl sm:text-2xl tracking-tight">
                        Dons & Solidarité Campus
                    </h1>
                    <p class="text-xs sm:text-sm text-rose-100/95 mt-1 max-w-2xl">
                        Soutenez les caisses sociales, maisons d'amicales et projets étudiants portés par les amicales vérifiées de l'UIDT. Transferts directs 0% commission.
                    </p>
                </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    <button type="button" data-don-cat="all" class="don-cat-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                        selectedCategory === 'all' ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-600 border-slate-200 hover:border-rose-300'
                    }">Toutes (${donations.length})</button>
                    ${Object.values(DONATION_CATEGORIES)
                        .map((c) => {
                            const count = donations.filter((d) => d.category === c.id).length;
                            return `
                                <button type="button" data-don-cat="${escapeHTML(c.id)}" class="don-cat-btn px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
                                    selectedCategory === c.id ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-600 border-slate-200 hover:border-rose-300'
                                }">${escapeHTML(c.label)} (${count})</button>
                            `;
                        })
                        .join('')}
                </div>
                <div class="relative sm:w-64 shrink-0">
                    <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                    <input
                        type="search"
                        id="donations-search-input"
                        value="${escapeHTML(searchQuery)}"
                        placeholder="Rechercher une collecte..."
                        class="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-rose-500"
                    >
                </div>
            </div>

            ${
                isLoading
                    ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${[1, 2, 3].map(() => `<div class="h-56 rounded-2xl bg-slate-200/70 animate-pulse"></div>`).join('')}</div>`
                    : filtered.length > 0
                        ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${filtered.map(renderCampaignCard).join('')}</div>`
                        : `<div class="bg-white rounded-2xl border border-slate-200/80 p-8 text-center flex flex-col items-center gap-3">
                                <i class="fa-solid fa-hand-holding-heart text-3xl text-rose-500"></i>
                                <p class="text-sm font-bold text-slate-800">Aucune campagne de solidarité active</p>
                                <p class="text-xs text-slate-500 max-w-md">Les amicales vérifiées peuvent lancer des collectes solidaires directement depuis leur Espace Amicale.</p>
                           </div>`
            }

            ${renderDonationModal()}
        `;

        bindEvents();
    }

    function bindEvents() {
        container.querySelector('#donations-back-btn')?.addEventListener('click', () => onBackToCatalog?.());
        container.querySelector('#donations-amicale-btn')?.addEventListener('click', () => onOpenAmicaleSpace?.());

        container.querySelectorAll('.don-cat-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                selectedCategory = btn.getAttribute('data-don-cat') || 'all';
                render();
            });
        });

        const searchEl = container.querySelector('#donations-search-input');
        searchEl?.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            render();
            const nextInput = container.querySelector('#donations-search-input');
            if (nextInput) {
                nextInput.focus();
                nextInput.setSelectionRange(searchQuery.length, searchQuery.length);
            }
        });

        container.querySelectorAll('.open-donation-modal-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-donation-id');
                const target = donations.find((d) => d.id === id) || null;
                openCampaignModal(target);
            });
        });

        container.querySelectorAll('.share-donation-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-share-don-id');
                const target = donations.find((d) => d.id === id);
                if (target) shareDonation(target, onShowToast);
            });
        });

        const handleModalShare = () => {
            const target = pledgeReceipt ? pledgeReceipt.campaign : activeModalCampaign;
            if (target) shareDonation(target, onShowToast);
        };
        container.querySelector('#modal-share-don-btn')?.addEventListener('click', handleModalShare);
        container.querySelector('#receipt-share-don-btn')?.addEventListener('click', handleModalShare);

        const closeModal = () => {
            activeModalCampaign = null;
            pledgeReceipt = null;
            modalDonors = [];
            setDonationSEO(null);
            render();
        };
        container.querySelector('#close-donation-modal-btn')?.addEventListener('click', closeModal);
        container.querySelector('#donation-modal-overlay')?.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'donation-modal-overlay') closeModal();
        });

        container.querySelectorAll('.copy-don-coord-btn').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const val = btn.getAttribute('data-copy');
                if (!val) return;
                try {
                    await navigator.clipboard.writeText(val);
                    onShowToast?.(`Numéro ${val} copié !`, 'success');
                } catch {}
            });
        });

        container.querySelectorAll('.quick-don-amt-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const amt = btn.getAttribute('data-quick-amt');
                const input = container.querySelector('#don-amount-input');
                if (input && amt) input.value = amt;
            });
        });

        const form = container.querySelector('#donation-pledge-form');
        form?.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!activeModalCampaign) return;
            const submitBtn = container.querySelector('#submit-donation-btn');
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Enregistrement...';
            }
            try {
                const fd = new FormData(form);
                const amountFcfa = parseInt(fd.get('amount_fcfa'), 10) || 0;
                const created = await submitDonationPledge({
                    donationId: activeModalCampaign.id,
                    donorName: fd.get('donor_name'),
                    donorPhone: fd.get('donor_phone'),
                    amountFcfa,
                    isAnonymous: fd.get('is_anonymous') === 'on',
                    paymentMethod: fd.get('payment_method'),
                    message: fd.get('message'),
                });
                activeModalCampaign.pending_count = (Number(activeModalCampaign.pending_count) || 0) + 1;
                pledgeReceipt = {
                    reference: created.reference,
                    donorName: created.donor_name,
                    amountFcfa,
                    campaign: activeModalCampaign,
                };
                onShowToast?.('Don déclaré ! Envoyez votre capture sur WhatsApp.', 'success');
                render();
            } catch (err) {
                onShowToast?.(err.message || 'Erreur lors de la déclaration.', 'error');
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Déclarer mon don';
                }
            }
        });
    }

    loadDonations();
    return container;
}

export default createCampusDonationsView;
