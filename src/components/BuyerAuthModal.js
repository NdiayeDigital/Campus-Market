/**
 * Composant BuyerAuthModal
 * Modal d'inscription et de connexion obligatoire pour les étudiants acheteurs (@univ-thies.sn)
 * avant de finaliser une commande.
 */

import {
    registerBuyer,
    verifyBuyerOtp,
    resendBuyerOtp,
    loginBuyer,
    requestBuyerPasswordReset,
} from '../services/buyer-service.js';
import { escapeHTML } from '../utils/security.js';
import { SUPPORT_CONFIG } from '../config/support.js';
import logoUrl from '../assets/logo.webp';

/**
 * Crée le modal d'authentification acheteur.
 * @param {Object} props
 * @param {Function} props.onAuthenticated - Callback appelé après authentification réussie ({ user, profile })
 * @returns {Object} Contrôleur ({ element, open, close })
 */
export function createBuyerAuthModal({ onAuthenticated } = {}) {
    const modalEl = document.createElement('div');
    modalEl.id = 'buyer-auth-modal-overlay';
    modalEl.className = 'fixed inset-0 z-[75] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 pointer-events-none transition-opacity duration-300';

    let activeTab = 'register'; // 'register' | 'login' | 'otp' | 'forgot-password'
    let pendingOtpEmail = '';
    let pendingRegistration = null;
    let pendingContextMessage = '';
    let otpCooldown = 0;
    let otpTimer = null;
    let afterAuthCallback = null;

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
        const resendBtn = modalEl.querySelector('#btn-buyer-otp-resend');
        if (!resendBtn) return;
        if (otpCooldown > 0) {
            resendBtn.disabled = true;
            resendBtn.classList.add('opacity-50', 'cursor-not-allowed', 'text-slate-400');
            resendBtn.classList.remove('hover:underline', 'text-primary');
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
                            <h2 class="font-heading font-bold text-slate-900 text-base leading-tight">Compte Étudiant</h2>
                            <span class="text-[10px] text-slate-400 font-medium">UIDT Thiès (@univ-thies.sn)</span>
                        </div>
                    </div>
                    <button id="btn-close-buyer-auth" type="button" aria-label="Fermer" class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors min-h-[44px] min-w-[44px] cursor-pointer">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>

                ${activeTab === 'otp'
                    ? renderOtpScreen()
                    : activeTab === 'forgot-password'
                        ? renderForgotPasswordScreen()
                        : renderTabsAndForm()}
            </div>
        `;

        bindEvents();
    }

    function renderTabsAndForm() {
        const infoBanner = pendingContextMessage
            ? `<div class="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
                    <i class="fa-solid fa-shield-halved text-primary text-sm mt-0.5"></i>
                    <span>${escapeHTML(pendingContextMessage)}</span>
               </div>`
            : `<div class="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
                    <i class="fa-solid fa-graduation-cap text-primary text-sm mt-0.5"></i>
                    <span><strong>Inscription étudiante requise :</strong> créez votre compte avec votre email <strong>@univ-thies.sn</strong> pour sécuriser vos commandes et leur suivi.</span>
               </div>`;

        return `
            <!-- Onglets -->
            <div class="flex border-b border-slate-200 px-6 bg-white shrink-0">
                <button id="tab-buyer-register" type="button" class="flex-1 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'register'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-400 hover:text-slate-700'
                }">
                    Créer un compte
                </button>
                <button id="tab-buyer-login" type="button" class="flex-1 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'login'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-400 hover:text-slate-700'
                }">
                    Se connecter
                </button>
            </div>

            <div class="p-6 overflow-y-auto flex-1">
                ${infoBanner}
                <div id="buyer-auth-error" class="hidden mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium"></div>
                ${activeTab === 'register' ? renderRegisterForm() : renderLoginForm()}
            </div>
        `;
    }

    function getPrefilledAmbassadorCode() {
        try {
            if (typeof window !== 'undefined') {
                const fromUrl = new URLSearchParams(window.location.search).get('amb');
                if (fromUrl && fromUrl.trim()) return fromUrl.trim().toUpperCase();
            }
            if (typeof sessionStorage !== 'undefined') {
                const stored = sessionStorage.getItem('campus_market_amb_ref');
                if (stored && stored.trim()) return stored.trim().toUpperCase();
            }
        } catch {}
        return '';
    }

    function renderRegisterForm() {
        const prefilledAmbCode = getPrefilledAmbassadorCode();
        return `
            <form id="buyer-register-form" class="flex flex-col gap-3.5">
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-prenom">Prénom *</label>
                        <input type="text" id="buyer-reg-prenom" required placeholder="Ex: Moussa" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-nom">Nom *</label>
                        <input type="text" id="buyer-reg-nom" required placeholder="Ex: Diallo" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-phone">Téléphone (Wave / OM / Appel) *</label>
                    <input type="tel" id="buyer-reg-phone" required placeholder="Ex: 77 123 45 67" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-email">Email universitaire *</label>
                    <input type="email" id="buyer-reg-email" required placeholder="prenom.nom@univ-thies.sn" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    <p class="text-[11px] text-slate-400 mt-1">Doit obligatoirement se terminer par <strong>@univ-thies.sn</strong></p>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-password">Mot de passe *</label>
                    <div class="relative">
                        <input type="password" id="buyer-reg-password" required minlength="8" placeholder="Min. 8 car. (Maj, min, chiffre)" class="w-full pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                        <button type="button" data-toggle-pwd="buyer-reg-password" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1">
                            <i class="fa-regular fa-eye text-sm"></i>
                        </button>
                    </div>
                    <ul id="buyer-pwd-rules" class="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-slate-400">
                        <li data-rule="length" class="flex items-center gap-1"><i class="fa-regular fa-circle text-[9px]"></i>8 caractères min.</li>
                        <li data-rule="upper" class="flex items-center gap-1"><i class="fa-regular fa-circle text-[9px]"></i>1 majuscule</li>
                        <li data-rule="lower" class="flex items-center gap-1"><i class="fa-regular fa-circle text-[9px]"></i>1 minuscule</li>
                        <li data-rule="digit" class="flex items-center gap-1"><i class="fa-regular fa-circle text-[9px]"></i>1 chiffre</li>
                    </ul>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-reg-ambassador-code">Code ambassadeur <span class="text-slate-400 font-normal">(facultatif)</span></label>
                    <input type="text" id="buyer-reg-ambassador-code" value="${escapeHTML(prefilledAmbCode)}" placeholder="Ex: AMB-KADIA27" autocomplete="off" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm uppercase focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <button type="submit" id="btn-buyer-register-submit" class="w-full mt-2 py-3.5 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-primary/20 transition-all min-h-[48px] cursor-pointer flex items-center justify-center gap-2">
                    <span>Recevoir mon code de confirmation</span>
                    <i class="fa-solid fa-paper-plane text-xs"></i>
                </button>
            </form>
        `;
    }

    function renderLoginForm() {
        return `
            <form id="buyer-login-form" class="flex flex-col gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-login-email">Email universitaire *</label>
                    <input type="email" id="buyer-login-email" required placeholder="prenom.nom@univ-thies.sn" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                </div>

                <div>
                    <div class="flex items-center justify-between mb-1">
                        <label class="block text-xs font-semibold text-slate-600" for="buyer-login-password">Mot de passe *</label>
                        <button type="button" id="btn-buyer-forgot-pwd" class="text-[11px] font-semibold text-primary hover:underline cursor-pointer">
                            Mot de passe oublié ?
                        </button>
                    </div>
                    <div class="relative">
                        <input type="password" id="buyer-login-password" required placeholder="••••••••" class="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                        <button type="button" data-toggle-pwd="buyer-login-password" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1">
                            <i class="fa-regular fa-eye text-sm"></i>
                        </button>
                    </div>
                </div>

                <button type="submit" id="btn-buyer-login-submit" class="w-full py-3.5 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-primary/20 transition-all min-h-[48px] cursor-pointer flex items-center justify-center gap-2">
                    <span>Se connecter et commander</span>
                    <i class="fa-solid fa-arrow-right text-xs"></i>
                </button>
            </form>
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
                    <span class="truncate">${escapeHTML(pendingOtpEmail || 'votre email institutionnel')}</span>
                </div>
                <div class="flex items-center gap-1.5 text-[11px] text-slate-500 mb-4 font-medium">
                    <i class="fa-regular fa-clock text-emerald-600"></i>
                    <span>Code valable pendant <strong>15 minutes</strong></span>
                </div>

                <div id="buyer-otp-error" class="hidden w-full mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium text-left"></div>
                <div id="buyer-otp-success" class="hidden w-full mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium text-left"></div>

                <form id="buyer-otp-form" class="w-full flex flex-col gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider" for="buyer-otp-input">
                            Code de confirmation (6 chiffres)
                        </label>
                        <input
                            type="text"
                            id="buyer-otp-input"
                            inputmode="numeric"
                            pattern="[0-9]{6}"
                            maxlength="6"
                            required
                            autocomplete="one-time-code"
                            placeholder="••••••"
                            class="w-full px-4 py-3.5 text-center text-2xl font-mono font-extrabold tracking-[0.45em] bg-slate-50 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
                        >
                    </div>

                    <button type="submit" id="btn-buyer-otp-verify" class="w-full py-3.5 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-primary/20 transition-all min-h-[48px] cursor-pointer">
                        Valider mon compte
                    </button>
                </form>

                <div class="w-full flex items-center justify-between mt-4 pt-3 border-t border-slate-100 text-xs">
                    <button type="button" id="btn-buyer-otp-resend" class="font-semibold text-primary hover:underline cursor-pointer">
                        Renvoyer un nouveau code
                    </button>
                    <button type="button" id="btn-buyer-otp-back" class="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer">
                        Modifier l'email
                    </button>
                </div>

                <p class="text-[11px] text-slate-400 mt-4 leading-relaxed">
                    Code non reçu ? Vérifiez vos spams ou contactez le support WhatsApp au <strong>${SUPPORT_CONFIG.phoneDisplay}</strong>.
                </p>
            </div>
        `;
    }

    function renderForgotPasswordScreen() {
        return `
            <div class="p-6 overflow-y-auto">
                <h3 class="font-heading font-bold text-lg text-slate-900 mb-1">Réinitialiser le mot de passe</h3>
                <p class="text-xs text-slate-500 mb-4">Saisissez votre email institutionnel pour recevoir un lien de réinitialisation.</p>

                <div id="buyer-forgot-error" class="hidden mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium"></div>
                <div id="buyer-forgot-success" class="hidden mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium"></div>

                <form id="buyer-forgot-form" class="flex flex-col gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-600 mb-1" for="buyer-forgot-email">Email universitaire *</label>
                        <input type="email" id="buyer-forgot-email" required placeholder="prenom.nom@univ-thies.sn" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                    </div>
                    <button type="submit" id="btn-buyer-forgot-submit" class="w-full py-3 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-sm rounded-xl min-h-[44px] cursor-pointer">
                        Envoyer le lien
                    </button>
                    <button type="button" id="btn-buyer-forgot-back" class="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl min-h-[40px] cursor-pointer">
                        Retour à la connexion
                    </button>
                </form>

                <div class="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-2 text-center">
                    <p class="text-[11px] text-slate-500">Email non reçu ? Contactez l'assistance en secours :</p>
                    <a
                        href="${SUPPORT_CONFIG.whatsappResetUrl}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 min-h-[40px] cursor-pointer"
                    >
                        <i class="fa-brands fa-whatsapp text-sm"></i>
                        <span>Assistance WhatsApp (${SUPPORT_CONFIG.phoneDisplay})</span>
                    </a>
                </div>
            </div>
        `;
    }

    function showError(selector, msg) {
        const el = modalEl.querySelector(selector);
        if (!el) return;
        el.textContent = msg;
        el.classList.remove('hidden');
    }

    function completeAuth(res) {
        close();
        const cb = afterAuthCallback;
        afterAuthCallback = null;
        if (typeof onAuthenticated === 'function') {
            onAuthenticated(res);
        }
        if (typeof cb === 'function') {
            cb(res);
        }
    }

    function bindEvents() {
        modalEl.querySelector('#btn-close-buyer-auth')?.addEventListener('click', close);

        modalEl.querySelector('#tab-buyer-register')?.addEventListener('click', () => {
            activeTab = 'register';
            render();
        });

        modalEl.querySelector('#tab-buyer-login')?.addEventListener('click', () => {
            activeTab = 'login';
            render();
        });

        modalEl.querySelector('#btn-buyer-forgot-pwd')?.addEventListener('click', () => {
            activeTab = 'forgot-password';
            render();
        });

        modalEl.querySelector('#btn-buyer-forgot-back')?.addEventListener('click', () => {
            activeTab = 'login';
            render();
        });

        modalEl.querySelector('#btn-buyer-otp-back')?.addEventListener('click', () => {
            activeTab = 'register';
            render();
        });

        // Toggle visibilité mot de passe
        modalEl.querySelectorAll('[data-toggle-pwd]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-toggle-pwd');
                const input = modalEl.querySelector(`#${targetId}`);
                if (!input) return;
                const isPwd = input.type === 'password';
                input.type = isPwd ? 'text' : 'password';
                btn.innerHTML = `<i class="fa-regular ${isPwd ? 'fa-eye-slash' : 'fa-eye'} text-sm"></i>`;
            });
        });

        const ambInput = modalEl.querySelector('#buyer-reg-ambassador-code');
        ambInput?.addEventListener('blur', () => {
            ambInput.value = ambInput.value.trim().toUpperCase();
        });

        // Indicateur visuel temps réel des règles de mot de passe
        const regPwdInput = modalEl.querySelector('#buyer-reg-password');
        const rulesEl = modalEl.querySelector('#buyer-pwd-rules');
        regPwdInput?.addEventListener('input', () => {
            if (!rulesEl) return;
            const val = regPwdInput.value || '';
            const checks = {
                length: val.length >= 8,
                upper: /[A-Z]/.test(val),
                lower: /[a-z]/.test(val),
                digit: /\d/.test(val),
            };
            Object.entries(checks).forEach(([rule, ok]) => {
                const li = rulesEl.querySelector(`[data-rule="${rule}"]`);
                if (!li) return;
                li.className = `flex items-center gap-1 ${ok ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`;
                const icon = li.querySelector('i');
                if (icon) {
                    icon.className = ok ? 'fa-solid fa-circle-check text-[9px]' : 'fa-regular fa-circle text-[9px]';
                }
            });
        });

        // Filtrage numérique strict + focus automatique sur le champ OTP
        const otpInputEl = modalEl.querySelector('#buyer-otp-input');
        if (otpInputEl) {
            otpInputEl.addEventListener('input', (e) => {
                e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
            });
            setTimeout(() => otpInputEl.focus(), 100);
        }

        // Formulaire d'inscription
        modalEl.querySelector('#buyer-register-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = modalEl.querySelector('#btn-buyer-register-submit');
            const errEl = modalEl.querySelector('#buyer-auth-error');
            if (errEl) errEl.classList.add('hidden');

            const prenom = modalEl.querySelector('#buyer-reg-prenom')?.value?.trim() || '';
            const nom = modalEl.querySelector('#buyer-reg-nom')?.value?.trim() || '';
            const telephone = modalEl.querySelector('#buyer-reg-phone')?.value?.trim() || '';
            const email = modalEl.querySelector('#buyer-reg-email')?.value?.trim() || '';
            const password = modalEl.querySelector('#buyer-reg-password')?.value || '';
            const referredByCode = (modalEl.querySelector('#buyer-reg-ambassador-code')?.value || '').trim().toUpperCase();

            const origText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Envoi du code...';

            try {
                const res = await registerBuyer({ email, password, prenom, nom, telephone, referredByCode });
                pendingOtpEmail = res.email;
                pendingRegistration = { email: res.email, password, prenom, nom, telephone, referredByCode };
                activeTab = 'otp';
                render();
                startOtpCooldown(60);
            } catch (err) {
                showError('#buyer-auth-error', err.message || "Erreur lors de l'inscription.");
                submitBtn.disabled = false;
                submitBtn.innerHTML = origText;
            }
        });

        // Formulaire de connexion
        modalEl.querySelector('#buyer-login-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = modalEl.querySelector('#btn-buyer-login-submit');
            const errEl = modalEl.querySelector('#buyer-auth-error');
            if (errEl) errEl.classList.add('hidden');

            const email = modalEl.querySelector('#buyer-login-email')?.value?.trim() || '';
            const password = modalEl.querySelector('#buyer-login-password')?.value || '';

            const origText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Connexion...';

            try {
                const res = await loginBuyer({ email, password });
                if (res.status === 'needs_confirmation') {
                    pendingOtpEmail = res.email;
                    pendingRegistration = { email: res.email, password };
                    activeTab = 'otp';
                    render();
                    startOtpCooldown(60);
                    return;
                }
                completeAuth({ user: res.user, profile: res.profile });
            } catch (err) {
                showError('#buyer-auth-error', err.message || 'Identifiants incorrects.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = origText;
            }
        });

        // Formulaire OTP
        modalEl.querySelector('#buyer-otp-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = modalEl.querySelector('#btn-buyer-otp-verify');
            const errEl = modalEl.querySelector('#buyer-otp-error');
            if (errEl) errEl.classList.add('hidden');

            const token = modalEl.querySelector('#buyer-otp-input')?.value?.trim() || '';
            const origText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Vérification...';

            try {
                const res = await verifyBuyerOtp({
                    email: pendingOtpEmail,
                    token,
                    password: pendingRegistration?.password || null,
                    registrationData: pendingRegistration,
                });
                completeAuth({ user: res.user, profile: res.profile });
            } catch (err) {
                showError('#buyer-otp-error', err.message || 'Code incorrect ou expiré.');
                submitBtn.disabled = false;
                submitBtn.innerHTML = origText;
            }
        });

        // Renvoi OTP
        modalEl.querySelector('#btn-buyer-otp-resend')?.addEventListener('click', async () => {
            if (otpCooldown > 0 || !pendingOtpEmail) return;
            const errEl = modalEl.querySelector('#buyer-otp-error');
            const okEl = modalEl.querySelector('#buyer-otp-success');
            if (errEl) errEl.classList.add('hidden');
            if (okEl) okEl.classList.add('hidden');

            try {
                await resendBuyerOtp(pendingOtpEmail);
                if (okEl) {
                    okEl.textContent = 'Un nouveau code à 6 chiffres vient d’être envoyé.';
                    okEl.classList.remove('hidden');
                }
                startOtpCooldown(60);
            } catch (err) {
                showError('#buyer-otp-error', err.message || "Impossible de renvoyer le code.");
            }
        });

        // Mot de passe oublié
        modalEl.querySelector('#buyer-forgot-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = modalEl.querySelector('#btn-buyer-forgot-submit');
            const errEl = modalEl.querySelector('#buyer-forgot-error');
            const okEl = modalEl.querySelector('#buyer-forgot-success');
            if (errEl) errEl.classList.add('hidden');
            if (okEl) okEl.classList.add('hidden');

            const email = modalEl.querySelector('#buyer-forgot-email')?.value?.trim() || '';
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Envoi...';

            try {
                await requestBuyerPasswordReset(email);
                if (okEl) {
                    okEl.textContent = 'Lien envoyé ! Vérifiez votre boîte mail @univ-thies.sn.';
                    okEl.classList.remove('hidden');
                }
            } catch (err) {
                showError('#buyer-forgot-error', err.message || "Erreur lors de l'envoi.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Envoyer le lien';
            }
        });

        updateOtpResendButton();
    }

    function open({ tab = 'register', message = '', onSuccess = null } = {}) {
        activeTab = tab;
        pendingContextMessage = message;
        afterAuthCallback = typeof onSuccess === 'function' ? onSuccess : null;
        render();
        modalEl.classList.remove('opacity-0', 'pointer-events-none');
        modalEl.classList.add('opacity-100');
        document.body.style.overflow = 'hidden';
    }

    function close() {
        modalEl.classList.remove('opacity-100');
        modalEl.classList.add('opacity-0', 'pointer-events-none');
        document.body.style.overflow = '';
    }

    modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) close();
    });

    return {
        element: modalEl,
        open,
        close,
    };
}
