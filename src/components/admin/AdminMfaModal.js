/**
 * Modal de gestion et vérification 2FA (TOTP) pour les SuperAdmin Campus Market.
 * Permet :
 * - d'activer la 2FA via QR code (Google Authenticator, Authy, etc.)
 * - de saisir le code à 6 chiffres lors d'une connexion si la 2FA est déjà active
 * - d'afficher le statut de sécurité actuel pour audit / preuve pentest
 */

import {
    getMfaStatus,
    startTotpEnrollment,
    verifyTotpCode,
    unenrollTotpFactor,
} from '../../services/mfa-service.js';
import { escapeHTML } from '../../utils/security.js';
import { showToast } from '../../utils/notifications.js';

/**
 * Ouvre le modal 2FA SuperAdmin.
 * @param {Object} options
 * @param {boolean} [options.requireChallenge=false] - Force la saisie du code (bloquant, sans bouton Fermer)
 * @param {Function} [options.onStatusChange] - Callback appelé quand le statut 2FA change
 */
export function openAdminMfaModal({ requireChallenge = false, onStatusChange } = {}) {
    document.getElementById('admin-mfa-modal-overlay')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'admin-mfa-modal-overlay';
    overlay.className = 'fixed inset-0 z-[90] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4';

    let status = null;
    let enrollment = null;
    let isLoading = true;
    let isBusy = false;
    let errorMsg = '';

    function close() {
        overlay.remove();
    }

    async function loadStatus() {
        isLoading = true;
        errorMsg = '';
        render();
        try {
            status = await getMfaStatus();
            if (onStatusChange) onStatusChange(status);
        } catch (err) {
            errorMsg = err?.message || 'Impossible de charger le statut 2FA.';
        } finally {
            isLoading = false;
            render();
        }
    }

    function renderBody() {
        if (isLoading) {
            return `
                <div class="py-10 flex flex-col items-center gap-3 text-slate-500">
                    <i class="fa-solid fa-spinner fa-spin text-2xl text-primary"></i>
                    <p class="text-xs font-semibold">Vérification du statut 2FA...</p>
                </div>
            `;
        }

        // Mode 1 : Défi obligatoire après connexion (compte déjà enrôlé)
        if (status?.needsChallenge && status?.factorId) {
            return `
                <div class="flex flex-col gap-4">
                    <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                        <i class="fa-solid fa-shield-halved text-amber-600 mt-0.5"></i>
                        <p>Saisissez le code à 6 chiffres généré par votre application d’authentification pour accéder à l’espace SuperAdmin.</p>
                    </div>
                    <form id="mfa-verify-form" class="flex flex-col gap-3">
                        <label class="block text-xs font-bold text-slate-700" for="mfa-code-input">Code de vérification (6 chiffres)</label>
                        <input
                            id="mfa-code-input"
                            type="text"
                            inputmode="numeric"
                            autocomplete="one-time-code"
                            maxlength="6"
                            pattern="[0-9]{6}"
                            required
                            placeholder="123456"
                            class="w-full px-4 py-3 text-center tracking-[0.4em] font-mono text-lg font-bold bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none"
                        >
                        <button
                            type="submit"
                            ${isBusy ? 'disabled' : ''}
                            class="w-full py-3 bg-primary hover:bg-primary-hover text-white font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-60"
                        >
                            ${isBusy ? 'Vérification...' : 'Valider le code et continuer'}
                        </button>
                    </form>
                </div>
            `;
        }

        // Mode 2 : Enrôlement en cours (QR code + secret + confirmation)
        if (enrollment) {
            return `
                <div class="flex flex-col gap-4">
                    <div class="text-xs text-slate-600 leading-relaxed">
                        <strong>Étape 1 :</strong> scannez ce QR code avec <strong>Google Authenticator</strong>, <strong>Authy</strong> ou votre gestionnaire de mots de passe.
                    </div>
                    <div class="flex flex-col items-center gap-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                        ${
                            enrollment.qrCode
                                ? `<img src="${escapeHTML(enrollment.qrCode)}" alt="QR Code 2FA TOTP" class="w-44 h-44 rounded-lg bg-white p-2 border border-slate-200">`
                                : '<div class="text-xs text-rose-600">QR code indisponible</div>'
                        }
                        <p class="text-[10px] text-slate-500 font-semibold mt-1">Clé manuelle (si vous ne pouvez pas scanner) :</p>
                        <code class="text-[11px] font-mono bg-white px-2.5 py-1 rounded-lg border border-slate-200 select-all break-all text-slate-800">${escapeHTML(enrollment.secret)}</code>
                    </div>
                    <form id="mfa-enroll-verify-form" class="flex flex-col gap-3">
                        <label class="block text-xs font-bold text-slate-700" for="mfa-enroll-code-input">
                            <strong>Étape 2 :</strong> saisissez le code à 6 chiffres affiché
                        </label>
                        <input
                            id="mfa-enroll-code-input"
                            type="text"
                            inputmode="numeric"
                            autocomplete="one-time-code"
                            maxlength="6"
                            pattern="[0-9]{6}"
                            required
                            placeholder="123456"
                            class="w-full px-4 py-3 text-center tracking-[0.4em] font-mono text-lg font-bold bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-primary focus:border-primary focus:outline-none"
                        >
                        <div class="flex items-center gap-2">
                            <button type="button" id="btn-mfa-cancel-enroll" class="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer">
                                Annuler
                            </button>
                            <button
                                type="submit"
                                ${isBusy ? 'disabled' : ''}
                                class="flex-[2] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm cursor-pointer disabled:opacity-60"
                            >
                                ${isBusy ? 'Activation...' : 'Activer la 2FA'}
                            </button>
                        </div>
                    </form>
                </div>
            `;
        }

        // Mode 3 : 2FA déjà active
        if (status?.hasVerifiedTotp) {
            return `
                <div class="flex flex-col gap-4">
                    <div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                        <div class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <i class="fa-solid fa-shield-check text-sm"></i>
                        </div>
                        <div class="text-xs text-emerald-950">
                            <p class="font-bold text-sm">Double authentification active</p>
                            <p class="text-emerald-800 mt-0.5 leading-snug">
                                Votre compte SuperAdmin est protégé par TOTP (niveau session : <strong>${escapeHTML(String(status.currentLevel || 'aal1').toUpperCase())}</strong>).
                            </p>
                        </div>
                    </div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                        <button
                            type="button"
                            id="btn-mfa-disable"
                            ${isBusy ? 'disabled' : ''}
                            class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs cursor-pointer disabled:opacity-60"
                        >
                            Désactiver la 2FA
                        </button>
                        <button
                            type="button"
                            id="btn-mfa-done"
                            class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
                        >
                            Fermer
                        </button>
                    </div>
                </div>
            `;
        }

        // Mode 4 : 2FA inactive (proposition d'activation)
        return `
            <div class="flex flex-col gap-4">
                <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                    <div class="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                        <i class="fa-solid fa-triangle-exclamation text-sm"></i>
                    </div>
                    <div class="text-xs text-amber-950">
                        <p class="font-bold text-sm">Double authentification non activée</p>
                        <p class="text-amber-800 mt-0.5 leading-snug">
                            Protégez ce compte administrateur en demandant un code à 6 chiffres à chaque connexion (recommandé par l’audit de sécurité).
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    id="btn-mfa-start-enroll"
                    ${isBusy ? 'disabled' : ''}
                    class="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-sm transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                    <i class="fa-solid fa-qrcode"></i>
                    <span>${isBusy ? 'Préparation...' : 'Configurer la 2FA maintenant'}</span>
                </button>
            </div>
        `;
    }

    function render() {
        const allowClose = !(requireChallenge && status?.needsChallenge);
        overlay.innerHTML = `
            <div class="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
                <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <i class="fa-solid fa-shield-halved text-sm"></i>
                        </div>
                        <div>
                            <h3 class="font-heading font-bold text-sm text-slate-900">Sécurité SuperAdmin (2FA)</h3>
                            <p class="text-[10px] text-slate-500 font-semibold">Double authentification TOTP</p>
                        </div>
                    </div>
                    ${
                        allowClose
                            ? `<button type="button" id="btn-mfa-close" class="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer" title="Fermer">
                                <i class="fa-solid fa-xmark"></i>
                               </button>`
                            : ''
                    }
                </div>
                <div class="p-5 flex flex-col gap-3">
                    ${
                        errorMsg
                            ? `<div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">${escapeHTML(errorMsg)}</div>`
                            : ''
                    }
                    ${renderBody()}
                </div>
            </div>
        `;

        overlay.querySelector('#btn-mfa-close')?.addEventListener('click', close);
        overlay.querySelector('#btn-mfa-done')?.addEventListener('click', close);
        overlay.querySelector('#btn-mfa-cancel-enroll')?.addEventListener('click', () => {
            enrollment = null;
            errorMsg = '';
            render();
        });

        overlay.querySelector('#btn-mfa-start-enroll')?.addEventListener('click', async () => {
            isBusy = true;
            errorMsg = '';
            render();
            try {
                enrollment = await startTotpEnrollment();
            } catch (err) {
                errorMsg = err?.message || "Impossible de démarrer l'enrôlement 2FA.";
            } finally {
                isBusy = false;
                render();
            }
        });

        overlay.querySelector('#mfa-enroll-verify-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const code = overlay.querySelector('#mfa-enroll-code-input')?.value || '';
            isBusy = true;
            errorMsg = '';
            render();
            try {
                await verifyTotpCode({ factorId: enrollment.factorId, code });
                enrollment = null;
                showToast('Double authentification (2FA) activée avec succès !', 'success');
                await loadStatus();
            } catch (err) {
                errorMsg = err?.message || 'Code 2FA invalide.';
                isBusy = false;
                render();
            }
        });

        overlay.querySelector('#mfa-verify-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const code = overlay.querySelector('#mfa-code-input')?.value || '';
            isBusy = true;
            errorMsg = '';
            render();
            try {
                await verifyTotpCode({ factorId: status.factorId, code });
                showToast('Vérification 2FA réussie.', 'success');
                await loadStatus();
                close();
            } catch (err) {
                errorMsg = err?.message || 'Code 2FA invalide.';
                isBusy = false;
                render();
            }
        });

        overlay.querySelector('#btn-mfa-disable')?.addEventListener('click', async () => {
            if (!status?.factorId) return;
            isBusy = true;
            errorMsg = '';
            render();
            try {
                await unenrollTotpFactor(status.factorId);
                showToast('Double authentification désactivée.', 'warning');
                await loadStatus();
            } catch (err) {
                errorMsg = err?.message || 'Impossible de désactiver la 2FA (reconnexion 2FA requise).';
                isBusy = false;
                render();
            }
        });
    }

    document.body.appendChild(overlay);
    loadStatus();
    return { close };
}
