/**
 * Composant CheckoutModal
 * Tunnel de commande ultra-rapide en 3 étapes sans obligation de création de compte.
 */

import { createOrder } from '../services/order-service.js';
import { cartStore } from '../services/cart-store.js';
import { fetchDeliveryLocations, DEFAULT_DELIVERY_LOCATIONS } from '../services/admin-service.js';
import { escapeHTML, isValidSenegalPhone } from '../utils/security.js';
import waveLogo from '../assets/wave.jpg';
import omLogo from '../assets/orange-money.jpg';

const LOCAL_BUYER_KEY = 'campus_market_last_buyer';

/**
 * Crée le formulaire modal de commande.
 * @param {Object} props
 * @param {Function} props.onOrderSuccess - Callback appelé lors d'une commande passée ({ reference, isOffline, ... })
 * @returns {Object} Contrôleur du modal ({ element, open, close })
 */
export function createCheckoutModal({ onOrderSuccess } = {}) {
    const modalEl = document.createElement('div');
    modalEl.id = 'checkout-modal-overlay';
    modalEl.className = 'fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';

    // Récupération des dernières coordonnées enregistrées pour commodité
    let savedBuyer = {};
    try {
        const raw = localStorage.getItem(LOCAL_BUYER_KEY);
        if (raw) savedBuyer = JSON.parse(raw);
    } catch {
        savedBuyer = {};
    }

    modalEl.innerHTML = `
        <div class="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto">
            <!-- Modal Header -->
            <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div class="flex items-center gap-2">
                    <div class="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                        <i class="fa-solid fa-truck-fast"></i>
                    </div>
                    <h2 class="font-heading font-bold text-slate-900 text-lg">Finaliser ma commande</h2>
                </div>
                <button id="btn-close-checkout" class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors min-h-[44px] min-w-[44px]">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <!-- Corps du formulaire scrollable -->
            <form id="checkout-form" class="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
                <div id="checkout-auth-banner" class="bg-blue-50/70 border border-blue-100 rounded-xl p-3 flex items-start gap-2.5 text-xs text-blue-900">
                    <i class="fa-solid fa-circle-check text-primary text-sm mt-0.5"></i>
                    <span id="checkout-auth-banner-text"><strong>Compte étudiant requis :</strong> connectez-vous ou créez votre compte (@univ-thies.sn) pour confirmer votre commande et suivre votre livraison.</span>
                </div>

                <!-- Récapitulatif compact montant & délai -->
                <div id="checkout-order-summary" class="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div class="flex flex-col min-w-0">
                        <span class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Récapitulatif</span>
                        <span id="checkout-summary-meta" class="text-xs text-slate-700 font-medium mt-0.5">0 article • Livraison campus gratuite</span>
                        <span class="text-[11px] text-emerald-700 font-semibold flex items-center gap-1 mt-0.5">
                            <i class="fa-regular fa-clock text-[10px]"></i> Estimation : aujourd'hui selon disponibilité vendeur
                        </span>
                    </div>
                    <div class="text-right shrink-0">
                        <span class="text-[10px] text-slate-500 block">Total à payer</span>
                        <span id="checkout-summary-total" class="font-heading font-extrabold text-lg text-primary leading-none">0 FCFA</span>
                    </div>
                </div>

                <!-- SECTION 1 : Coordonnées -->
                <div class="flex flex-col gap-3">
                    <h3 class="font-heading font-bold text-sm text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <span class="w-5 h-5 rounded-full bg-primary text-white text-[11px] flex items-center justify-center">1</span>
                        Vos coordonnées
                    </h3>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-prenom">Prénom *</label>
                            <input 
                                type="text" 
                                id="buyer-prenom" 
                                required 
                                value="${escapeHTML(savedBuyer.prenom || '')}"
                                placeholder="Ex: Moussa" 
                                class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                            >
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-nom">Nom *</label>
                            <input 
                                type="text" 
                                id="buyer-nom" 
                                required 
                                value="${escapeHTML(savedBuyer.nom || '')}"
                                placeholder="Ex: Diallo" 
                                class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                            >
                        </div>
                    </div>

                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <label class="block text-xs font-semibold text-slate-600" for="buyer-phone">Numéro de téléphone *</label>
                            <span class="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded-full text-[10px] text-slate-600 font-medium">
                                <img src="${waveLogo}" alt="Wave" class="w-3.5 h-3.5 rounded-full object-cover" onerror="this.onerror=null; this.src='/assets/wave.jpg';">
                                <img src="${omLogo}" alt="OM" class="w-3.5 h-3.5 rounded-[3px] object-contain bg-white" onerror="this.onerror=null; this.src='/assets/orange-money.jpg';">
                                <span>Wave / OM / Appel</span>
                            </span>
                        </div>
                        <div class="relative">
                            <input 
                                type="tel" 
                                id="buyer-phone" 
                                required 
                                value="${escapeHTML(savedBuyer.telephone || '')}"
                                placeholder="Ex: 77 123 45 67" 
                                class="w-full pl-3 pr-16 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                            >
                            <div class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
                                <img src="${waveLogo}" alt="Wave" class="w-5 h-5 rounded-full object-cover shadow-xs border border-sky-200">
                                <img src="${omLogo}" alt="OM" class="w-5 h-5 rounded object-contain bg-white shadow-xs border border-slate-200">
                            </div>
                        </div>
                        <p class="text-[11px] text-slate-400 mt-1">Numéro sénégalais à 9 chiffres (77, 78, 76, 70 ou 75)</p>
                    </div>
                </div>

                <!-- SECTION 2 : Livraison Pavillon-à-Pavillon -->
                <div class="flex flex-col gap-3 pt-2 border-t border-slate-100">
                    <h3 class="font-heading font-bold text-sm text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <span class="w-5 h-5 rounded-full bg-primary text-white text-[11px] flex items-center justify-center font-extrabold">2</span>
                        Lieu de livraison (Campus UIDT)
                    </h3>

                    <!-- Puces de sélection rapide des pavillons fréquents -->
                    <div class="flex flex-col gap-1.5">
                        <span class="text-[11px] text-slate-500 font-medium">Accès rapide aux résidences :</span>
                        <div class="flex items-center gap-1.5 flex-wrap" id="quick-pavillon-chips">
                            ${['Pavillon A', 'Pavillon B', '1000 lits', 'Jardin Social'].map((pavName) => `
                                <button 
                                    type="button" 
                                    data-pav="${pavName}" 
                                    class="quick-pav-chip px-2.5 py-1 text-xs rounded-xl border border-slate-200 bg-white hover:border-primary hover:text-primary text-slate-700 font-medium transition-all active:scale-95 cursor-pointer"
                                >
                                    ${pavName}
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="delivery-pavillon">Pavillon ou Site sélectionné *</label>
                            <select 
                                id="delivery-pavillon" 
                                required 
                                class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                            >
                                <option value="" disabled ${!savedBuyer.pavillon ? 'selected' : ''}>Sélectionnez...</option>
                                ${DEFAULT_DELIVERY_LOCATIONS.map((p) => `
                                    <option value="${escapeHTML(p.name)}" ${savedBuyer.pavillon === p.name ? 'selected' : ''}>${escapeHTML(p.name)}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="delivery-chambre">Numéro de chambre / Précision *</label>
                            <input 
                                type="text" 
                                id="delivery-chambre" 
                                required 
                                value="${escapeHTML(savedBuyer.chambre || '')}"
                                placeholder="Ex: Chambre 14, 2e étage" 
                                class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                            >
                        </div>
                    </div>
                </div>

                <!-- SECTION 3 : Mode de paiement -->
                <div class="flex flex-col gap-3 pt-2 border-t border-slate-100">
                    <h3 class="font-heading font-bold text-sm text-slate-800 uppercase tracking-wider flex items-center gap-2">
                        <span class="w-5 h-5 rounded-full bg-primary text-white text-[11px] flex items-center justify-center font-extrabold">3</span>
                        Mode de règlement
                    </h3>

                    <div class="grid grid-cols-3 gap-2.5 sm:gap-3">
                        <!-- Wave -->
                        <label class="cursor-pointer group">
                            <input type="radio" name="payment-method" value="wave" checked class="peer sr-only">
                            <div class="p-3 sm:p-4 border-2 border-slate-200 rounded-2xl text-center flex flex-col items-center justify-between gap-2 transition-all peer-checked:border-[#1DA1F2] peer-checked:bg-sky-50/80 peer-checked:shadow-md peer-checked:ring-2 peer-checked:ring-[#1DA1F2]/20 hover:border-slate-300 min-h-[96px]">
                                <div class="h-12 sm:h-14 w-full flex items-center justify-center">
                                    <img src="${waveLogo}" alt="Wave" class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shadow-sm transition-transform group-hover:scale-105" onerror="this.onerror=null; this.src='/assets/wave.jpg';">
                                </div>
                                <span class="text-xs font-bold text-slate-800">Wave</span>
                            </div>
                        </label>

                        <!-- Orange Money -->
                        <label class="cursor-pointer group">
                            <input type="radio" name="payment-method" value="om" class="peer sr-only">
                            <div class="p-3 sm:p-4 border-2 border-slate-200 rounded-2xl text-center flex flex-col items-center justify-between gap-2 transition-all peer-checked:border-[#FF7900] peer-checked:bg-orange-50/80 peer-checked:shadow-md peer-checked:ring-2 peer-checked:ring-[#FF7900]/20 hover:border-slate-300 min-h-[96px]">
                                <div class="h-12 sm:h-14 w-full flex items-center justify-center">
                                    <img src="${omLogo}" alt="Orange Money" class="h-11 sm:h-12 w-auto max-w-[95%] rounded-xl object-contain bg-white border border-slate-200/90 shadow-sm p-1 transition-transform group-hover:scale-105" onerror="this.onerror=null; this.src='/assets/orange-money.jpg';">
                                </div>
                                <span class="text-xs font-bold text-slate-800">Orange Money</span>
                            </div>
                        </label>

                        <!-- Espèces -->
                        <label class="cursor-pointer group">
                            <input type="radio" name="payment-method" value="cash" class="peer sr-only">
                            <div class="p-3 sm:p-4 border-2 border-slate-200 rounded-2xl text-center flex flex-col items-center justify-between gap-2 transition-all peer-checked:border-emerald-500 peer-checked:bg-emerald-50/80 peer-checked:shadow-md peer-checked:ring-2 peer-checked:ring-emerald-500/20 hover:border-slate-300 min-h-[96px]">
                                <div class="h-12 sm:h-14 w-full flex items-center justify-center">
                                    <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl shadow-sm transition-transform group-hover:scale-105">
                                        <i class="fa-solid fa-money-bill-wave"></i>
                                    </div>
                                </div>
                                <span class="text-xs font-bold text-slate-800">Espèces</span>
                            </div>
                        </label>
                    </div>

                    <div id="payment-notice" class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-[11px] text-slate-600 flex items-center gap-2">
                        <i class="fa-solid fa-info-circle text-primary text-xs"></i>
                        <span id="payment-notice-text">Règlement Wave direct au vendeur ou lors de la remise en main propre en chambre.</span>
                    </div>

                    <div class="bg-emerald-50/80 border border-emerald-200/70 rounded-xl p-2.5 text-[11px] text-emerald-900 flex items-start gap-2">
                        <i class="fa-solid fa-shield-halved text-emerald-600 text-xs mt-0.5"></i>
                        <span><strong>Conseil sécurité :</strong> vérifiez votre article lors de la remise en chambre avant tout règlement direct (espèces, Wave ou Orange Money).</span>
                    </div>

                    <!-- Origine et localisation du vendeur -->
                    <div id="checkout-seller-origin" class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-700 flex items-start gap-2.5">
                        <i class="fa-solid fa-store text-primary text-sm mt-0.5"></i>
                        <div class="flex flex-col min-w-0">
                            <span class="font-bold text-slate-900">Origine des articles</span>
                            <span id="checkout-seller-location-text" class="text-slate-600 mt-0.5">Campus UIDT</span>
                        </div>
                    </div>

                    <div id="multi-vendor-notice" class="hidden bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
                        <i class="fa-solid fa-triangle-exclamation text-amber-600 text-sm mt-0.5"></i>
                        <span><strong>Panier multi-vendeurs :</strong> Vos articles proviennent de plusieurs marchands étudiants. Ils vous contacteront individuellement.</span>
                    </div>
                </div>

                <!-- Message d'erreur -->
                <div id="checkout-error" class="hidden p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium"></div>

                <!-- Bouton de confirmation -->
                <div class="pt-3">
                    <button 
                        type="submit" 
                        id="btn-submit-order" 
                        class="w-full py-4 px-5 bg-gradient-to-r from-primary to-blue-600 hover:from-primary-dark hover:to-primary active:scale-[0.98] text-white font-heading font-extrabold text-base rounded-2xl shadow-lg shadow-primary/30 flex items-center justify-center gap-2 transition-all min-h-[52px]"
                    >
                        <span>Confirmer ma commande</span>
                        <i class="fa-solid fa-check text-sm"></i>
                    </button>
                    <p class="text-[11px] text-slate-400 text-center mt-2.5 leading-snug">
                        En confirmant, vous acceptez les 
                        <a href="#terms" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-semibold">Conditions d'utilisation</a> 
                        et la 
                        <a href="#privacy" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-semibold">Politique de confidentialité</a>.
                    </p>
                </div>
            </form>
        </div>
    `;

    const formEl = modalEl.querySelector('#checkout-form');
    const submitBtn = modalEl.querySelector('#btn-submit-order');
    const errorEl = modalEl.querySelector('#checkout-error');

    async function refreshLocations() {
        const selectEl = modalEl.querySelector('#delivery-pavillon');
        if (!selectEl) return;
        const currentVal = selectEl.value || savedBuyer.pavillon || '';
        try {
            const locations = await fetchDeliveryLocations(false);
            if (locations && locations.length > 0) {
                selectEl.innerHTML = `
                    <option value="" disabled ${!currentVal ? 'selected' : ''}>Sélectionnez...</option>
                    ${locations.map((loc) => `
                        <option value="${escapeHTML(loc.name)}" ${currentVal === loc.name ? 'selected' : ''}>${escapeHTML(loc.name)}</option>
                    `).join('')}
                `;
            }
        } catch {
            // Repli sur la liste par défaut déjà présente
        }
    }

    function open(buyerProfile = null) {
        const bannerText = modalEl.querySelector('#checkout-auth-banner-text');
        if (buyerProfile) {
            const prenomInput = modalEl.querySelector('#buyer-prenom');
            const nomInput = modalEl.querySelector('#buyer-nom');
            const phoneInput = modalEl.querySelector('#buyer-phone');
            const chambreInput = modalEl.querySelector('#delivery-chambre');

            if (prenomInput && !prenomInput.value && buyerProfile.prenom) {
                prenomInput.value = buyerProfile.prenom;
            }
            if (nomInput && !nomInput.value && buyerProfile.nom) {
                nomInput.value = buyerProfile.nom;
            }
            if (phoneInput && !phoneInput.value && buyerProfile.telephone) {
                phoneInput.value = buyerProfile.telephone;
            }
            if (chambreInput && !chambreInput.value && buyerProfile.chambre) {
                chambreInput.value = buyerProfile.chambre;
            }
            if (buyerProfile.pavillon && !savedBuyer.pavillon) {
                savedBuyer.pavillon = buyerProfile.pavillon;
            }
            if (bannerText) {
                const fullName = `${buyerProfile.prenom || ''} ${buyerProfile.nom || ''}`.trim();
                const email = buyerProfile.email ? ` (${escapeHTML(buyerProfile.email)})` : '';
                bannerText.innerHTML = `<strong>Connecté en tant que ${escapeHTML(fullName || 'Étudiant UIDT')}${email} :</strong> confirmez votre lieu de livraison pavillon-à-pavillon.`;
            }
        } else if (bannerText) {
            bannerText.innerHTML = `<strong>Compte étudiant requis :</strong> connectez-vous ou créez votre compte (@univ-thies.sn) pour confirmer votre commande.`;
        }
        refreshLocations();
        const currentItems = cartStore.getCart();
        const summaryTotalEl = modalEl.querySelector('#checkout-summary-total');
        const summaryMetaEl = modalEl.querySelector('#checkout-summary-meta');
        const cartTotal = cartStore.getCartTotal();
        const cartCount = cartStore.getCartCount();
        if (summaryTotalEl) {
            summaryTotalEl.textContent = `${Number(cartTotal).toLocaleString('fr-FR')} FCFA`;
        }
        if (summaryMetaEl) {
            summaryMetaEl.textContent = `${cartCount} article${cartCount > 1 ? 's' : ''} • Livraison campus gratuite`;
        }
        const uniqueSellers = new Set(currentItems.map((i) => i.seller_id).filter(Boolean));
        const multiVendorEl = modalEl.querySelector('#multi-vendor-notice');
        if (multiVendorEl) {
            multiVendorEl.classList.toggle('hidden', uniqueSellers.size <= 1);
        }

        const originEl = modalEl.querySelector('#checkout-seller-location-text');
        if (originEl) {
            const locations = currentItems.map((i) => {
                const name = i.seller_shop_name || i.seller_name || 'Vendeur';
                const loc = [i.seller_pavillon, i.seller_chambre ? `Chambre ${i.seller_chambre}` : ''].filter(Boolean).join(' • ');
                return loc ? `${name} (${loc})` : `${name} (Campus UIDT)`;
            });
            const uniqueLocs = [...new Set(locations)];
            originEl.textContent = uniqueLocs.join(', ') || 'Campus UIDT';
        }

        modalEl.classList.remove('opacity-0', 'pointer-events-none');
        modalEl.classList.add('opacity-100');
        document.body.style.overflow = 'hidden';
    }

    function close() {
        modalEl.classList.remove('opacity-100');
        modalEl.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
        if (errorEl) errorEl.classList.add('hidden');
    }

    modalEl.querySelector('#btn-close-checkout')?.addEventListener('click', close);
    modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) close();
    });

    const noticeText = modalEl.querySelector('#payment-notice-text');
    modalEl.querySelectorAll('input[name="payment-method"]').forEach((radio) => {
        radio.addEventListener('change', (e) => {
            if (!noticeText) return;
            if (e.target.value === 'wave') {
                noticeText.textContent = 'Règlement Wave direct au vendeur ou lors de la remise en main propre en chambre.';
            } else if (e.target.value === 'om') {
                noticeText.textContent = 'Règlement Orange Money direct au vendeur ou lors de la remise en main propre en chambre.';
            } else {
                noticeText.textContent = 'Paiement en espèces lors de la livraison en main propre.';
            }
        });
    });

    // Écouteurs puces de sélection rapide de pavillon
    modalEl.querySelectorAll('.quick-pav-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
            const pav = chip.getAttribute('data-pav');
            const selectEl = modalEl.querySelector('#delivery-pavillon');
            if (selectEl && pav) {
                const exists = Array.from(selectEl.options).some((o) => o.value === pav);
                if (!exists) {
                    const opt = document.createElement('option');
                    opt.value = pav;
                    opt.textContent = pav;
                    selectEl.appendChild(opt);
                }
                selectEl.value = pav;
            }
            modalEl.querySelectorAll('.quick-pav-chip').forEach((c) => {
                c.classList.remove('bg-primary', 'text-white', 'border-primary', 'shadow-sm');
                c.classList.add('bg-white', 'text-slate-700', 'border-slate-200');
            });
            chip.classList.remove('bg-white', 'text-slate-700', 'border-slate-200');
            chip.classList.add('bg-primary', 'text-white', 'border-primary', 'shadow-sm');
        });
    });

    formEl?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const items = cartStore.getCart();

        if (items.length === 0) {
            if (errorEl) {
                errorEl.textContent = 'Votre panier est vide.';
                errorEl.classList.remove('hidden');
            }
            return;
        }

        const prenom = modalEl.querySelector('#buyer-prenom').value.trim();
        const nom = modalEl.querySelector('#buyer-nom').value.trim();
        const telephone = modalEl.querySelector('#buyer-phone').value.trim();
        const pavillon = modalEl.querySelector('#delivery-pavillon').value;
        const chambre = modalEl.querySelector('#delivery-chambre').value.trim();
        const paymentMethod = modalEl.querySelector('input[name="payment-method"]:checked')?.value || 'cash';

        if (!isValidSenegalPhone(telephone)) {
            if (errorEl) {
                errorEl.textContent = 'Veuillez saisir un numéro de téléphone sénégalais valide à 9 chiffres (ex: 77 123 45 67).';
                errorEl.classList.remove('hidden');
            }
            modalEl.querySelector('#buyer-phone')?.focus();
            return;
        }

        // Sauvegarde locale pour pré-remplir les prochaines commandes
        try {
            localStorage.setItem(
                LOCAL_BUYER_KEY,
                JSON.stringify({ prenom, nom, telephone, pavillon, chambre })
            );
        } catch {
            // Ignorer si storage désactivé
        }

        // État de chargement
        const originalBtnHtml = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Traitement de la commande...`;
        if (errorEl) errorEl.classList.add('hidden');

        try {
            const result = await createOrder({
                clientPrenom: prenom,
                clientNom: nom,
                clientTelephone: telephone,
                pavillon,
                chambre,
                paymentMethod,
                items,
            });

            close();

            if (typeof onOrderSuccess === 'function') {
                onOrderSuccess({
                    reference: result.reference,
                    orderId: result.orderId,
                    seller_name: result.sellerName,
                    seller_phone: result.sellerPhone,
                    isOffline: result.isOffline,
                    prenom,
                    nom,
                    telephone,
                    pavillon,
                    chambre,
                    items,
                    paymentMethod,
                });
            }
        } catch (err) {
            console.error('[CheckoutModal] Erreur soumission commande:', err);
            if (errorEl) {
                errorEl.textContent = err.message || 'Une erreur est survenue lors de la validation.';
                errorEl.classList.remove('hidden');
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
        }
    });

    return {
        element: modalEl,
        open,
        close,
    };
}

export default createCheckoutModal;
