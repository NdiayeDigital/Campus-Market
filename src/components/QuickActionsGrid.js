/**
 * Composant QuickActionsGrid (Hub « Services Campus » inspiré de MyExpresso).
 * Affiche en 1 coup d'œil toutes les pages importantes (actuelles et à venir)
 * sous forme de tuiles tactiles 4 colonnes (mobile) / 8 colonnes (desktop).
 */

import { CAMPUS_SERVICES } from '../config/navigation.js';
import { escapeHTML } from '../utils/security.js';

/**
 * Crée la grille d'accès rapide aux services du campus.
 * @param {Object} props
 * @param {Function} props.onSelectService - Callback appelé avec l'objet service cliqué
 * @param {Function} [props.onOpenAllServices] - Callback pour ouvrir le tiroir complet « Tout voir »
 * @returns {HTMLElement}
 */
export function createQuickActionsGrid({ onSelectService, onOpenAllServices } = {}) {
    const sectionEl = document.createElement('section');
    sectionEl.id = 'quick-actions-hub';
    sectionEl.setAttribute('aria-label', 'Services Campus Market');
    sectionEl.className = 'w-full bg-white rounded-2xl border border-slate-200/80 shadow-2xs px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col gap-2';

    const gridServices = CAMPUS_SERVICES.filter((service) => service.showInGrid);

    sectionEl.innerHTML = `
        <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <span class="w-1.5 h-3.5 rounded-full bg-primary"></span>
                <h2 class="font-heading font-extrabold text-xs sm:text-sm text-slate-900 tracking-tight">
                    Services Campus
                </h2>
            </div>
            <button
                type="button"
                id="btn-quick-actions-see-all"
                class="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-primary/5 transition-colors cursor-pointer min-h-[30px]"
            >
                <span>Tout voir</span>
                <i class="fa-solid fa-chevron-right text-[10px]"></i>
            </button>
        </div>

        <div class="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5 lg:grid lg:grid-cols-8 lg:gap-2.5 lg:overflow-visible" style="scrollbar-width: none; -ms-overflow-style: none;">
            ${gridServices.map((service) => `
                <button
                    type="button"
                    data-service-id="${escapeHTML(service.id)}"
                    class="quick-action-tile group relative flex-shrink-0 w-[72px] lg:w-auto flex flex-col items-center justify-start gap-1 p-1.5 rounded-xl hover:bg-slate-50 active:scale-95 transition-all duration-150 cursor-pointer min-h-[62px]"
                    title="${escapeHTML(service.description)}"
                >
                    ${service.badge ? `
                        <span class="absolute top-0.5 right-0.5 z-10 px-1.5 py-0.5 rounded-full text-[8px] font-extrabold leading-none shadow-2xs ${escapeHTML(service.badgeClass || 'bg-primary text-white')}">
                            ${escapeHTML(service.badge)}
                        </span>
                    ` : ''}
                    <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center text-sm sm:text-base transition-transform duration-150 group-hover:scale-105 ${escapeHTML(service.colorClass)}">
                        <i class="fa-solid ${escapeHTML(service.icon)}"></i>
                    </div>
                    <span class="text-[10px] sm:text-[11px] font-bold text-slate-700 group-hover:text-slate-950 text-center leading-tight truncate w-full">
                        ${escapeHTML(service.shortLabel)}
                    </span>
                </button>
            `).join('')}
        </div>
    `;

    sectionEl.querySelector('#btn-quick-actions-see-all')?.addEventListener('click', () => {
        if (typeof onOpenAllServices === 'function') {
            onOpenAllServices();
        }
    });

    sectionEl.querySelectorAll('.quick-action-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
            const serviceId = tile.getAttribute('data-service-id');
            const service = gridServices.find((item) => item.id === serviceId);
            if (service && typeof onSelectService === 'function') {
                onSelectService(service);
            }
        });
    });

    return sectionEl;
}

export default createQuickActionsGrid;
