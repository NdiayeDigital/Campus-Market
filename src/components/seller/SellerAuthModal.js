/**
 * Composant SellerAuthModal
 * Modal d'authentification pour les étudiants marchands (Connexion & Demande Vendeur).
 * Affiche un écran de révision si le compte est au statut 'vendeur_pending'.
 */

import { loginSeller, registerSeller, verifySellerOtp, resendSellerOtp } from '../../services/seller-service.js';
import { requestBuyerPasswordReset } from '../../services/buyer-service.js';
import { CATEGORIES } from '../../services/catalog-service.js';
import { SUPPORT_CONFIG } from '../../config/support.js';
import { SUBSCRIPTION_PLANS } from '../../config/subscription.js';
import { PAVILLONS_UIDT } from './SellerProfileView.js';
import logoUrl from '../../assets/logo.webp';

/**
 * Crée le modal d'authentification marchand.
 * @param {Object} props
 * @param {Function} props.onAuthenticated - Callback lors d'une connexion réussie avec compte validé ({ user, profile })
 * @returns {Object} Contrôleur ({ element, open, close })
 */
export function createSellerAuthModal({ onAuthenticated } = {}) {
    const modalEl = document.createElement('div');
    modalEl.id = 'seller-auth-modal-overlay';
    modalEl.className = 'fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';

    let activeTab = 'login'; // 'login' | 'register' | 'otp' | 'pending' | 'forgot-password'
    let pendingOtpEmail = '';
    let pendingRegistration = null;
    let otpCooldown = 0;
    let otpTimer = null;

    function startOtpCooldown(seconds = 60) {
        if (otpTimer) clearInterval(otpTimer);
        otpCooldown = seconds;
        updateOtpResendButton();
        otpTimer = setInterval(() => {
            otpCooldown--;
            if (otpCooldown <= 0) {
                clearInterval(otpTimer);
                otpTimer = null;
            }
            updateOtpResendButton();
        }, 1000);
    }

    function updateOtpResendButton() {
        const resendBtn = modalEl.querySelector('#btn-seller-otp-resend');
        if (!resendBtn) return;
        if (otpCooldown > 0) {
            resendBtn.disabled = true;
            resendBtn.classList.add('opacity-50', 'cursor-not-allowed');
            resendBtn.classList.remove('hover:underline', 'text-primary');
            resendBtn.classList.add('text-slate-400');
            resendBtn.innerHTML = `<i class="fa-regular fa-clock mr-1"></i>Nouveau code possible dans ${otpCooldown}s`;
        } else {
            resendBtn.disabled = false;
            resendBtn.classList.remove('opacity-50', 'cursor-not-allowed', 'text-slate-400');
            resendBtn.classList.add('hover:underline', 'text-primary');
            resendBtn.innerHTML = `<i class="fa-solid fa-rotate-right mr-1"></i>Renvoyer un nouveau code`;
        }
    }

    function render() {
        modalEl.innerHTML = `
            <div class="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
                <!-- En-tête -->
                <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
                    <div class="flex items-center gap-2.5">
                        <img src="${logoUrl}" alt="Campus Market" class="h-9 w-auto max-w-[140px] object-contain">
                        <div>
                            <h2 class="font-heading font-bold text-slate-900 text-base leading-tight">Espace Vendeur</h2>
                            <span class="text-[10px] text-slate-400 font-medium">UIDT Thiès</span>
                        </div>
                    </div>
                    <button id="btn-close-seller-auth" class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors min-h-[44px] min-w-[44px] cursor-pointer">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>

                ${activeTab === 'pending' 
                    ? renderPendingScreen() 
                    : (activeTab === 'otp' 
                        ? renderOtpScreen() 
                        : (activeTab === 'forgot-password' 
                            ? renderForgotPasswordScreen() 
                            : renderTabsAndForm()))}
            </div>
        `;

        bindEvents();
    }

    function renderPendingScreen() {
        return `
            <div class="p-6 flex flex-col items-center text-center my-auto overflow-y-auto">
                <div class="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-3xl mb-4 animate-pulse">
                    <i class="fa-solid fa-hourglass-half"></i>
                </div>
                <h3 class="font-heading font-extrabold text-xl text-slate-900 mb-2">Demande en cours d'examen</h3>
                <div class="mb-4 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <span class="text-emerald-700 text-[10px] uppercase font-bold block">Formule d'accueil</span>
                    <strong class="text-emerald-950 font-heading">Pack Découverte (0 FCFA • Gratuit)</strong>
                </div>
                <p class="text-xs text-slate-600 mb-4 leading-relaxed">
                    Votre candidature pour ouvrir une boutique sur Campus Market a bien été transmise à l'administration de l'UIDT.
                    <br><br>
                    Dès validation sous <strong>24h à 48h</strong>, votre boutique s'activera automatiquement sous le <strong>Pack Découverte permanent</strong> (1 article en vente, jusqu'à 5 ventes/mois sans frais).
                </p>

                <div class="w-full mb-5 p-3 rounded-xl bg-blue-50/70 border border-blue-100 flex flex-col gap-2 text-left">
                    <span class="text-[10px] font-bold text-blue-900 uppercase flex items-center gap-1.5">
                        <i class="fa-solid fa-headset text-blue-600"></i> Support & Assistance
                    </span>
                    <p class="text-[11px] text-slate-600">
                        Une question sur votre dossier ? Contactez directement notre équipe au <strong>${SUPPORT_CONFIG.phoneDisplay}</strong>.
                    </p>
                    <a 
                        href="${SUPPORT_CONFIG.whatsappUrl}" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        class="inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer min-h-[38px]"
                    >
                        <i class="fa-brands fa-whatsapp text-sm"></i>
                        <span>Assistance WhatsApp (${SUPPORT_CONFIG.phoneDisplay})</span>
                    </a>
                </div>

                <button id="btn-back-to-login" class="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors min-h-[44px] cursor-pointer">
                    Retour à la connexion
                </button>
            </div>
        `;
    }

    function renderOtpScreen() {
        return `
            <div class="p-6 flex flex-col items-center text-center my-auto overflow-y-auto">
                <div class="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-3xl mb-3 shadow-xs">
                    <i class="fa-solid fa-envelope-circle-check"></i>
                </div>
                <h3 class="font-heading font-extrabold text-xl text-slate-900 mb-1">Vérification de votre compte</h3>
                <p class="text-xs text-slate-600 mb-2 leading-relaxed">
                    Un code de confirmation à <strong>6 chiffres</strong> vous a été envoyé par email à l'adresse :
                </p>
                <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-slate-800 mb-2 max-w-full truncate">
                    <i class="fa-solid fa-at text-primary text-xs"></i>
                    <span class="truncate">${pendingOtpEmail || 'votre email institutionnel'}</span>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] text-slate-500 mb-4 font-medium">
                    <i class="fa-regular fa-clock text-emerald-600"></i>
                    <span>Code valable pendant <strong>15 minutes</strong></span>
                </div>

                <div id="seller-otp-error" class="hidden w-full mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium text-left"></div>
                <div id="seller-otp-success" class="hidden w-full mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium text-left"></div>

                <form id="seller-otp-form" class="w-full flex flex-col gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider" for="seller-otp-input">
                            Code de confirmation (6 chiffres)
                        </label>
                        <input 
                            type="text" 
                            id="seller-otp-input" 
                            name="token"
                            required 
                            maxlength="6"
                            inputmode="numeric"
                            pattern="[0-9]*"
                            autocomplete="one-time-code"
                            placeholder="••••••" 
                            class="w-full text-center text-2xl font-mono font-extrabold tracking-[0.5em] px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/10 focus:outline-none transition-all placeholder:text-slate-300"
                            autofocus
                        >
                    </div>

                    <button 
                        type="submit" 
                        id="btn-seller-otp-submit"
                        class="w-full py-3.5 bg-primary hover:bg-primary-dark active:scale-[0.99] text-white font-heading font-bold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 min-h-[48px] cursor-pointer"
                    >
                        <i class="fa-solid fa-circle-check"></i>
                        <span>Confirmer et ouvrir ma boutique</span>
                    </button>
                </form>

                <div class="w-full mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2.5">
                    <div class="flex items-center justify-between text-xs">
                        <span class="text-slate-500">Vous n'avez rien reçu ?</span>
                        <button 
                            type="button" 
                            id="btn-seller-otp-resend" 
                            class="font-bold text-primary hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            ${otpCooldown > 0 ? 'disabled' : ''}
                        >
                            ${otpCooldown > 0 
                                ? `<i class="fa-regular fa-clock mr-1"></i>Renvoyer (${otpCooldown}s)` 
                                : `<i class="fa-solid fa-rotate-right mr-1"></i>Renvoyer un nouveau code`}
                        </button>
                    </div>

                    <p class="text-[11px] text-slate-400 text-left leading-relaxed">
                        <i class="fa-solid fa-lightbulb text-amber-500 mr-1"></i>
                        Pensez à vérifier vos courriers indésirables (Spam) si le code tarde à arriver.
                    </p>

                    <button 
                        type="button" 
                        id="btn-seller-otp-back" 
                        class="mt-1 py-2 text-xs text-slate-500 hover:text-slate-800 font-semibold cursor-pointer text-center hover:underline"
                    >
                        ← Modifier mon adresse email ou retourner
                    </button>
                </div>
            </div>
        `;
    }

    function renderForgotPasswordScreen() {
        return `
            <div class="p-6 flex flex-col items-center text-center my-auto overflow-y-auto">
                <div class="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl mb-3 shadow-xs animate-bounce-subtle">
                    <i class="fa-solid fa-key"></i>
                </div>
                <h3 class="font-heading font-extrabold text-lg text-slate-900 mb-1.5">Récupération de mot de passe</h3>
                <p class="text-xs text-slate-600 mb-4 leading-relaxed max-w-sm">
                    Recevez instantanément un lien de réinitialisation sur votre email institutionnel <strong>@univ-thies.sn</strong>, ou contactez notre assistance en secours.
                </p>

                <div id="seller-forgot-error" class="hidden w-full mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium text-left"></div>
                <div id="seller-forgot-success" class="hidden w-full mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium text-left"></div>

                <form id="seller-forgot-form" class="w-full flex flex-col gap-3 mb-4 text-left">
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="seller-forgot-email">Email universitaire *</label>
                        <input
                            type="email"
                            id="seller-forgot-email"
                            required
                            placeholder="prenom.nom@univ-thies.sn"
                            class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none"
                        >
                    </div>
                    <button
                        type="submit"
                        id="btn-seller-forgot-submit"
                        class="w-full py-3 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-xs rounded-xl transition-all min-h-[44px] cursor-pointer"
                    >
                        Envoyer le lien par email
                    </button>
                </form>

                <!-- Secours Assistance WhatsApp et Email -->
                <div class="w-full pt-3 border-t border-slate-100 flex flex-col gap-2 mb-4">
                    <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">En secours (email non reçu) :</span>
                    <a 
                        href="${SUPPORT_CONFIG.whatsappResetUrl}" 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        class="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 min-h-[42px] cursor-pointer"
                    >
                        <i class="fa-brands fa-whatsapp text-base"></i>
                        <span>Assistance WhatsApp (${SUPPORT_CONFIG.phoneDisplay})</span>
                    </a>

                    <a 
                        href="${SUPPORT_CONFIG.mailResetUrl}" 
                        class="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 min-h-[42px] cursor-pointer"
                    >
                        <i class="fa-solid fa-envelope text-sm"></i>
                        <span>Assistance Email (${SUPPORT_CONFIG.email})</span>
                    </a>
                </div>

                <button id="btn-forgot-back-to-login" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors min-h-[40px] cursor-pointer">
                    Retour à la connexion
                </button>
            </div>
        `;
    }

    function renderTabsAndForm() {
        return `
            <!-- Onglets Connexion / Inscription -->
            <div class="flex border-b border-slate-200 bg-slate-50/50 shrink-0">
                <button id="tab-login" class="flex-1 py-3 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                    activeTab === 'login'
                        ? 'border-primary text-primary bg-white'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                }">
                    Se connecter
                </button>
                <button id="tab-register" class="flex-1 py-3 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                    activeTab === 'register'
                        ? 'border-primary text-primary bg-white'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                }">
                    Devenir Vendeur
                </button>
            </div>

            <!-- Formulaires -->
            <div class="p-5 sm:p-6 overflow-y-auto">
                <div id="seller-auth-error" class="hidden mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium"></div>

                ${activeTab === 'login' ? renderLoginForm() : renderRegisterForm()}
            </div>
        `;
    }

    function renderLoginForm() {
        return `
            <form id="seller-login-form" class="flex flex-col gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1" for="seller-email">Email institutionnel (@univ-thies.sn)</label>
                    <input 
                        type="email" 
                        id="seller-login-email" 
                        required 
                        placeholder="prenom.nom@univ-thies.sn" 
                        class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    >
                </div>
                <div>
                    <div class="flex items-center justify-between mb-1">
                        <label class="block text-xs font-semibold text-slate-700" for="seller-login-password">Mot de passe</label>
                        <button type="button" id="btn-to-forgot-password" class="text-[11px] text-primary hover:underline font-semibold cursor-pointer">
                            Mot de passe oublié ?
                        </button>
                    </div>
                    <input 
                        type="password" 
                        id="seller-login-password" 
                        required 
                        placeholder="••••••••" 
                        class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    >
                </div>

                <button 
                    type="submit" 
                    id="btn-seller-login-submit"
                    class="w-full mt-2 py-3.5 bg-primary hover:bg-primary-dark active:scale-[0.99] text-white font-heading font-bold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 min-h-[48px]"
                >
                    <span>Accéder à mon tableau de bord</span>
                    <i class="fa-solid fa-arrow-right text-xs"></i>
                </button>
            </form>
        `;
    }

    function renderRegisterForm() {
        return `
            <form id="seller-register-form" class="flex flex-col gap-3.5">
                <!-- Formule Découverte 0 FCFA -->
                <div class="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center gap-3 text-xs">
                    <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-sm shrink-0">
                        <i class="fa-solid fa-store"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-1">
                            <span class="text-emerald-950 font-extrabold text-xs">Pack Découverte — Gratuit (0 FCFA)</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">1 produit inclus</span>
                        </div>
                        <p class="text-[11px] text-emerald-800 mt-0.5 leading-snug">
                            Ouvrez votre boutique gratuitement avec 1 article actif et jusqu'à 5 ventes/mois. Vous pourrez passer aux Packs Pro ou Business plus tard.
                        </p>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-prenom">Prénom *</label>
                        <input type="text" id="reg-prenom" required placeholder="Awa" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-nom">Nom *</label>
                        <input type="text" id="reg-nom" required placeholder="Diop" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-email">Email étudiant (@univ-thies.sn) *</label>
                    <input type="email" id="reg-email" required placeholder="etudiant@univ-thies.sn" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-phone">Téléphone portable (Wave/OM) *</label>
                    <input type="tel" id="reg-phone" required placeholder="77 000 00 00" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-shop-name">Nom de boutique *</label>
                        <input type="text" id="reg-shop-name" required placeholder="Ex: Délices UIDT" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-category">Catégorie *</label>
                        <select id="reg-category" required class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer">
                            ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `
                                <option value="${c.id}">${c.label}</option>
                            `).join('')}
                        </select>
                    </div>
                </div>

                <!-- Localisation sur le campus (Pavillon & Chambre) -->
                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-pavillon">Pavillon de résidence *</label>
                        <select id="reg-pavillon" required class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer">
                            <option value="" disabled selected>Choisir pavillon...</option>
                            ${PAVILLONS_UIDT.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-chambre">Numéro de chambre *</label>
                        <input type="text" id="reg-chambre" required placeholder="Ex: Ch. 12, B-204" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1" for="reg-password">Mot de passe (min. 8 car. : Maj, min, chiffre) *</label>
                    <input type="password" id="reg-password" required minlength="8" placeholder="Min. 8 caractères" class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <!-- Acceptation des conditions -->
                <label class="flex items-start gap-2.5 cursor-pointer pt-1 group">
                    <input 
                        type="checkbox" 
                        id="reg-terms-checkbox" 
                        required
                        class="mt-0.5 w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20 cursor-pointer"
                    >
                    <span class="text-[11px] text-slate-600 leading-tight group-hover:text-slate-900 select-none">
                        J'ai lu et j'accepte les <a href="#terms" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline font-bold">conditions d'utilisation</a> et je confirme être étudiant inscrit à l'UIDT.
                    </span>
                </label>

                <button 
                    type="submit" 
                    id="btn-seller-reg-submit"
                    class="w-full mt-2 py-3 bg-accent text-slate-900 hover:bg-amber-500 font-heading font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 min-h-[44px] cursor-pointer active:scale-95"
                >
                    <i class="fa-solid fa-paper-plane"></i>
                    <span>Soumettre ma demande de vendeur</span>
                </button>
            </form>
        `;
    }

    function bindEvents() {
        modalEl.querySelector('#btn-close-seller-auth')?.addEventListener('click', close);
        modalEl.addEventListener('click', (e) => {
            if (e.target === modalEl) close();
        });

        // 1. Bascule d'onglets
        modalEl.querySelector('#tab-login')?.addEventListener('click', () => {
            activeTab = 'login';
            render();
        });

        modalEl.querySelector('#tab-register')?.addEventListener('click', () => {
            activeTab = 'register';
            render();
        });

        modalEl.querySelector('#btn-back-to-login')?.addEventListener('click', () => {
            activeTab = 'login';
            render();
        });

        modalEl.querySelector('#btn-to-forgot-password')?.addEventListener('click', () => {
            activeTab = 'forgot-password';
            render();
        });

        modalEl.querySelector('#btn-forgot-back-to-login')?.addEventListener('click', () => {
            activeTab = 'login';
            render();
        });

        modalEl.querySelector('#seller-forgot-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = modalEl.querySelector('#btn-seller-forgot-submit');
            const errEl = modalEl.querySelector('#seller-forgot-error');
            const okEl = modalEl.querySelector('#seller-forgot-success');
            if (errEl) errEl.classList.add('hidden');
            if (okEl) okEl.classList.add('hidden');

            const email = modalEl.querySelector('#seller-forgot-email')?.value?.trim() || '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Envoi...';
            }

            try {
                await requestBuyerPasswordReset(email);
                if (okEl) {
                    okEl.textContent = 'Lien envoyé ! Vérifiez votre boîte mail @univ-thies.sn.';
                    okEl.classList.remove('hidden');
                }
            } catch (err) {
                if (errEl) {
                    errEl.textContent = err.message || "Erreur lors de l'envoi du lien.";
                    errEl.classList.remove('hidden');
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Envoyer le lien par email';
                }
            }
        });

        // 3. Événements de l'écran OTP (Vérification email Brevo)
        if (activeTab === 'otp') {
            const otpForm = modalEl.querySelector('#seller-otp-form');
            const otpInput = modalEl.querySelector('#seller-otp-input');
            const otpSubmitBtn = modalEl.querySelector('#btn-seller-otp-submit');
            const otpResendBtn = modalEl.querySelector('#btn-seller-otp-resend');
            const otpBackBtn = modalEl.querySelector('#btn-seller-otp-back');
            const otpErrorEl = modalEl.querySelector('#seller-otp-error');
            const otpSuccessEl = modalEl.querySelector('#seller-otp-success');

            // Focus automatique sur le champ OTP
            setTimeout(() => {
                otpInput?.focus();
            }, 100);

            // Filtrer les entrées pour n'accepter que les chiffres
            otpInput?.addEventListener('input', (e) => {
                const clean = e.target.value.replace(/\D/g, '').slice(0, 6);
                e.target.value = clean;
            });

            // Soumission OTP
            otpForm?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const token = otpInput?.value.trim();
                if (!token || token.length !== 6) {
                    if (otpErrorEl) {
                        otpErrorEl.textContent = 'Veuillez saisir le code complet à 6 chiffres.';
                        otpErrorEl.classList.remove('hidden');
                    }
                    return;
                }

                otpSubmitBtn.disabled = true;
                otpSubmitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Validation du code...`;
                if (otpErrorEl) otpErrorEl.classList.add('hidden');
                if (otpSuccessEl) otpSuccessEl.classList.add('hidden');

                try {
                    const res = await verifySellerOtp({
                        email: pendingOtpEmail,
                        token,
                        password: pendingRegistration?.password || null,
                        registrationData: pendingRegistration || null,
                    });

                    if (otpTimer) {
                        clearInterval(otpTimer);
                        otpTimer = null;
                    }

                    close();
                    if (typeof onAuthenticated === 'function') {
                        onAuthenticated({
                            user: res.user,
                            profile: res.profile,
                            mustChangePassword: false,
                        });
                    }
                } catch (err) {
                    if (otpErrorEl) {
                        otpErrorEl.textContent = err.message || 'Code de confirmation incorrect.';
                        otpErrorEl.classList.remove('hidden');
                    }
                } finally {
                    otpSubmitBtn.disabled = false;
                    otpSubmitBtn.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>Confirmer et ouvrir ma boutique</span>`;
                }
            });

            // Renvoi du code OTP
            otpResendBtn?.addEventListener('click', async () => {
                if (otpCooldown > 0) return;
                otpResendBtn.disabled = true;
                if (otpErrorEl) otpErrorEl.classList.add('hidden');
                if (otpSuccessEl) otpSuccessEl.classList.add('hidden');

                try {
                    await resendSellerOtp(pendingOtpEmail);
                    if (otpInput) {
                        otpInput.value = '';
                        otpInput.focus();
                    }
                    if (otpSuccessEl) {
                        otpSuccessEl.textContent = 'Un nouveau code à 6 chiffres a été envoyé par email. (L\'ancien code est maintenant annulé).';
                        otpSuccessEl.classList.remove('hidden');
                    }
                    startOtpCooldown(60);
                } catch (err) {
                    if (otpErrorEl) {
                        otpErrorEl.textContent = err.message || 'Erreur lors du renvoi du code.';
                        otpErrorEl.classList.remove('hidden');
                    }
                    otpResendBtn.disabled = false;
                }
            });

            // Retour à l'inscription
            otpBackBtn?.addEventListener('click', () => {
                if (otpTimer) {
                    clearInterval(otpTimer);
                    otpTimer = null;
                }
                activeTab = 'register';
                render();
            });
        }

        const errorEl = modalEl.querySelector('#seller-auth-error');

        // 4. Soumission Connexion
        modalEl.querySelector('#seller-login-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = modalEl.querySelector('#seller-login-email').value;
            const password = modalEl.querySelector('#seller-login-password').value;
            const btn = modalEl.querySelector('#btn-seller-login-submit');

            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Connexion...`;
            if (errorEl) errorEl.classList.add('hidden');

            try {
                const res = await loginSeller({ email, password });
                if (res.status === 'pending') {
                    activeTab = 'pending';
                    render();
                } else if (res.status === 'needs_confirmation') {
                    pendingOtpEmail = res.email || email;
                    activeTab = 'otp';
                    render();
                    startOtpCooldown(60);
                } else if (res.status === 'suspended') {
                    close();
                    if (typeof onAuthenticated === 'function') {
                        onAuthenticated({ user: res.user, profile: res.profile, isSuspended: true });
                    }
                } else if (res.status === 'approved') {
                    close();
                    if (typeof onAuthenticated === 'function') {
                        onAuthenticated({
                            user: res.user,
                            profile: res.profile,
                            mustChangePassword: res.mustChangePassword === true || res.profile?.must_change_password === true,
                        });
                    }
                } else if (res.status === 'unauthorized') {
                    if (errorEl) {
                        errorEl.textContent = "Ce compte est un profil étudiant acheteur. Pour ouvrir votre boutique, veuillez soumettre votre candidature via l'onglet 'Créer ma boutique'.";
                        errorEl.classList.remove('hidden');
                    }
                }
            } catch (err) {
                if (errorEl) {
                    errorEl.textContent = err.message || 'Identifiants invalides.';
                    errorEl.classList.remove('hidden');
                }
            } finally {
                btn.disabled = false;
                btn.innerHTML = `<span>Accéder à mon tableau de bord</span><i class="fa-solid fa-arrow-right text-xs"></i>`;
            }
        });

        // 5. Soumission Inscription
        modalEl.querySelector('#seller-register-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const termsCheckbox = modalEl.querySelector('#reg-terms-checkbox');
            if (termsCheckbox && !termsCheckbox.checked) {
                if (errorEl) {
                    errorEl.textContent = "Veuillez accepter les conditions d'utilisation pour continuer.";
                    errorEl.classList.remove('hidden');
                }
                return;
            }

            const prenom = modalEl.querySelector('#reg-prenom').value;
            const nom = modalEl.querySelector('#reg-nom').value;
            const email = modalEl.querySelector('#reg-email').value;
            const telephone = modalEl.querySelector('#reg-phone').value;
            const shopName = modalEl.querySelector('#reg-shop-name').value;
            const category = modalEl.querySelector('#reg-category').value;
            const pavillon = modalEl.querySelector('#reg-pavillon')?.value || '';
            const chambre = modalEl.querySelector('#reg-chambre')?.value?.trim() || '';
            const password = modalEl.querySelector('#reg-password').value;
            const btn = modalEl.querySelector('#btn-seller-reg-submit');

            btn.disabled = true;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Envoi en cours...`;
            if (errorEl) errorEl.classList.add('hidden');

            try {
                pendingRegistration = {
                    prenom,
                    nom,
                    email,
                    telephone,
                    shopName,
                    category,
                    pavillon,
                    chambre,
                    password,
                    plan: 'decouverte',
                };
                const regRes = await registerSeller(pendingRegistration);
                if (regRes?.status === 'approved') {
                    close();
                    if (typeof onAuthenticated === 'function') {
                        onAuthenticated({ user: regRes.user, profile: regRes.profile });
                    }
                } else {
                    pendingOtpEmail = email;
                    activeTab = 'otp';
                    render();
                    startOtpCooldown(60);
                }
            } catch (err) {
                if (errorEl) {
                    errorEl.textContent = err.message || "Erreur lors de l'enregistrement.";
                    errorEl.classList.remove('hidden');
                }
            } finally {
                btn.disabled = false;
                btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i><span>Soumettre ma demande de vendeur</span>`;
            }
        });
    }

    function open(defaultTab = 'login') {
        activeTab = defaultTab;
        render();
        modalEl.classList.remove('opacity-0', 'pointer-events-none');
        modalEl.classList.add('opacity-100');
        document.body.style.overflow = 'hidden';
    }

    function close() {
        if (otpTimer) {
            clearInterval(otpTimer);
            otpTimer = null;
        }
        modalEl.classList.remove('opacity-100');
        modalEl.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
    }

    render();

    return {
        element: modalEl,
        open,
        close,
    };
}

export default createSellerAuthModal;
