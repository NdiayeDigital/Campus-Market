/**
 * Composant ServicesDrawer (Hub complet inspiré de MyExpresso).
 * Affiche toutes les pages importantes (actuelles et à venir) regroupées par catégorie,
 * ainsi que le support WhatsApp et la modale « Bientôt disponible » pour les modules en cours.
 */

import { CAMPUS_SERVICES, NAV_GROUP_LABELS } from '../config/navigation.js';
import { SUPPORT_CONFIG } from '../config/support.js';
import { escapeHTML } from '../utils/security.js';

/**
 * Crée et contrôle le tiroir « Services Campus » + la modale « Bientôt disponible ».
 * @param {Object} props
 * @param {Function} props.onSelectService - Callback appelé quand l'utilisateur choisit un service actif
 * @returns {{ open: Function, close: Function, showComingSoon: Function }}
 */
export function createServicesDrawer({ onSelectService } = {}) {
    let overlayEl = null;

    function close() {
        if (overlayEl) {
            overlayEl.remove();
            overlayEl = null;
        }
    }

    function open() {
        close();

        overlayEl = document.createElement('div');
        overlayEl.id = 'services-drawer-overlay';
        overlayEl.className = 'fixed inset-0 z-[70] bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in';

        const groupsOrder = ['marketplace', 'campus', 'community'];

        overlayEl.innerHTML = `
            <div
                id="services-drawer-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="services-drawer-title"
                class="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 max-h-[88vh] flex flex-col overflow-hidden"
            >
                <!-- Poignée mobile & En-tête -->
                <div class="px-5 pt-3 pb-4 border-b border-slate-100 flex flex-col gap-2">
                    <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto sm:hidden"></div>
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-2.5">
                            <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <i class="fa-solid fa-grip text-base"></i>
                            </div>
                            <div>
                                <h2 id="services-drawer-title" class="font-heading font-extrabold text-base text-slate-900">
                                    Tous les Services Campus
                                </h2>
                                <p class="text-[11px] text-slate-500">
                                    Accès direct à toutes les fonctionnalités UIDT
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            id="services-drawer-close"
                            aria-label="Fermer le menu des services"
                            class="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                        >
                            <i class="fa-solid fa-xmark text-sm"></i>
                        </button>
                    </div>
                </div>

                <!-- Liste des services par groupe -->
                <div class="p-4 sm:p-5 overflow-y-auto flex flex-col gap-5">
                    ${groupsOrder.map((groupKey) => {
                        const items = CAMPUS_SERVICES.filter((s) => s.group === groupKey);
                        if (items.length === 0) return '';
                        return `
                            <div class="flex flex-col gap-2">
                                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-1">
                                    ${escapeHTML(NAV_GROUP_LABELS[groupKey] || groupKey)}
                                </h3>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    ${items.map((service) => `
                                        <button
                                            type="button"
                                            data-drawer-service-id="${escapeHTML(service.id)}"
                                            class="drawer-service-btn flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80 hover:border-primary/40 hover:bg-slate-50/80 text-left transition-all active:scale-[0.99] cursor-pointer"
                                        >
                                            <div class="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${escapeHTML(service.colorClass)}">
                                                <i class="fa-solid ${escapeHTML(service.icon)} text-sm"></i>
                                            </div>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex items-center gap-1.5">
                                                    <span class="text-xs font-bold text-slate-900 truncate">
                                                        ${escapeHTML(service.label)}
                                                    </span>
                                                    ${service.badge ? `
                                                        <span class="shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none ${escapeHTML(service.badgeClass || 'bg-primary text-white')}">
                                                            ${escapeHTML(service.badge)}
                                                        </span>
                                                    ` : ''}
                                                </div>
                                                <p class="text-[11px] text-slate-500 truncate mt-0.5">
                                                    ${escapeHTML(service.description)}
                                                </p>
                                            </div>
                                        </button>
                                    `).join('')}
                                </div>
                            </div>
                        `;
                    }).join('')}

                    <!-- Support WhatsApp direct -->
                    <a
                        href="${escapeHTML(SUPPORT_CONFIG.whatsappUrl)}"
                        target="_blank"
                        rel="noopener"
                        class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-900 transition-colors"
                    >
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                <i class="fa-brands fa-whatsapp text-lg"></i>
                            </div>
                            <div>
                                <div class="text-xs font-extrabold">Assistance & Support Campus</div>
                                <div class="text-[11px] text-emerald-700 font-medium">
                                    Réponse rapide sur WhatsApp (${escapeHTML(SUPPORT_CONFIG.phoneDisplay)})
                                </div>
                            </div>
                        </div>
                        <i class="fa-solid fa-arrow-up-right-from-square text-xs text-emerald-700"></i>
                    </a>
                </div>
            </div>
        `;

        overlayEl.addEventListener('click', (e) => {
            if (e.target === overlayEl) close();
        });

        overlayEl.querySelector('#services-drawer-close')?.addEventListener('click', close);

        overlayEl.querySelectorAll('.drawer-service-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const serviceId = btn.getAttribute('data-drawer-service-id');
                const service = CAMPUS_SERVICES.find((item) => item.id === serviceId);
                close();
                if (service && typeof onSelectService === 'function') {
                    onSelectService(service);
                }
            });
        });

        document.body.appendChild(overlayEl);
    }

    /**
     * Affiche une modale claire pour les pages à venir (#logements, #evenements).
     * @param {Object} service
     */
    function showComingSoon(service) {
        close();
        if (!service) return;

        overlayEl = document.createElement('div');
        overlayEl.id = 'services-coming-soon-overlay';
        overlayEl.className = 'fixed inset-0 z-[75] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in';

        overlayEl.innerHTML = `
            <div
                role="dialog"
                aria-modal="true"
                class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 flex flex-col items-center text-center gap-4"
            >
                <div class="w-14 h-14 rounded-2xl border flex items-center justify-center text-2xl ${escapeHTML(service.colorClass)}">
                    <i class="fa-solid ${escapeHTML(service.icon)}"></i>
                </div>
                <div class="flex flex-col gap-1.5">
                    <span class="mx-auto px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-primary/10 text-primary">
                        Bientôt sur Campus Market
                    </span>
                    <h3 class="font-heading font-extrabold text-lg text-slate-900">
                        ${escapeHTML(service.label)}
                    </h3>
                    <p class="text-xs text-slate-600 leading-relaxed">
                        ${escapeHTML(service.description)}. Ce service est en cours de déploiement pour les étudiants et amicales de l'UIDT Thiès.
                    </p>
                </div>
                <div class="w-full flex flex-col sm:flex-row gap-2 pt-1">
                    <button
                        type="button"
                        id="coming-soon-close-btn"
                        class="flex-1 px-4 py-2.5 rounded-xl bg-primary hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer min-h-[42px]"
                    >
                        Compris
                    </button>
                    <a
                        href="${escapeHTML(SUPPORT_CONFIG.whatsappUrl)}"
                        target="_blank"
                        rel="noopener"
                        class="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition-colors min-h-[42px]"
                    >
                        <i class="fa-brands fa-whatsapp text-sm"></i>
                        <span>Proposer une info</span>
                    </a>
                </div>
            </div>
        `;

        overlayEl.addEventListener('click', (e) => {
            if (e.target === overlayEl) close();
        });
        overlayEl.querySelector('#coming-soon-close-btn')?.addEventListener('click', close);

        document.body.appendChild(overlayEl);
    }

    return {
        open,
        close,
        showComingSoon,
    };
}

export default createServicesDrawer;
