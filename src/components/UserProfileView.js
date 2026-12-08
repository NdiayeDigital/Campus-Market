/**
 * Composant UserProfileView
 * Page unifiée Profil & Paramètres pour tous les étudiants (acheteurs, vendeurs, visiteurs) :
 * - Pour l'acheteur connecté : modification de Prénom, Nom, Pavillon, Chambre ;
 *   Email (@univ-thies.sn) et Téléphone strictement verrouillés (non modifiables).
 * - Bloc cohérent "Devenir Vendeur" pour ouvrir sa boutique ou accéder à son Espace Vendeur.
 */

import { updateBuyerProfile, upgradeBuyerToSeller, logoutBuyer } from '../services/buyer-service.js';
import { requestAmbassadorStatus, fetchMyAmbassadorStats } from '../services/ambassador-service.js';
import { CATEGORIES } from '../services/catalog-service.js';
import { PAVILLONS_UIDT } from './seller/SellerProfileView.js';
import { SUPPORT_CONFIG } from '../config/support.js';
import { getAmbassadorReferralUrl, getAmbassadorWhatsAppShareUrl } from '../utils/share.js';
import { escapeHTML } from '../utils/security.js';

/**
 * Crée la vue Profil & Paramètres.
 * @param {Object} props
 * @param {Object|null} props.profile - Profil utilisateur connecté ou null
 * @param {Function} props.onOpenAuth - Ouvre la connexion ou l'inscription acheteur
 * @param {Function} props.onOpenSellerAuth - Ouvre l'inscription/connexion vendeur (si visiteur)
 * @param {Function} props.onProfileUpdated - Callback lors d'une mise à jour de profil
 * @param {Function} props.onOpenSellerDashboard - Redirige vers l'Espace Vendeur
 * @param {Function} props.onLoggedOut - Callback après déconnexion
 * @param {Function} props.onBackToCatalog - Retour au catalogue
 * @param {Function} [props.onShowToast] - Notification toast
 * @returns {HTMLElement}
 */
export function createUserProfileView({
    profile = null,
    onOpenAuth,
    onOpenSellerAuth,
    onProfileUpdated,
    onOpenSellerDashboard,
    onLoggedOut,
    onBackToCatalog,
    onShowToast,
} = {}) {
    const container = document.createElement('div');
    container.className = 'w-full max-w-3xl mx-auto px-4 py-6 flex flex-col gap-6';

    let currentProfile = profile;
    let showBecomeSellerForm = false;
    let myAmbassadorStats = null;
    let ambassadorStatsRequested = false;

    function notify(msg, type = 'info') {
        if (typeof onShowToast === 'function') onShowToast(msg, type);
    }

    function renderGuestView() {
        container.innerHTML = `
            <div class="flex items-center justify-between gap-3">
                <div>
                    <h1 class="font-heading font-extrabold text-2xl text-slate-900">Profil & Paramètres</h1>
                    <p class="text-xs text-slate-500 mt-0.5">Compte étudiant UIDT Thiès (@univ-thies.sn)</p>
                </div>
                <button type="button" id="btn-profile-back-catalog" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer min-h-[40px]">
                    <i class="fa-solid fa-arrow-left mr-1.5"></i>Offres
                </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <!-- Carte Acheteur -->
                <div class="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between gap-5">
                    <div>
                        <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-xl mb-4">
                            <i class="fa-solid fa-user-graduate"></i>
                        </div>
                        <h2 class="font-heading font-extrabold text-lg text-slate-900 mb-1.5">Espace Étudiant Acheteur</h2>
                        <p class="text-xs text-slate-600 leading-relaxed">
                            L'achat est libre sans compte. Connectez-vous avec votre email <strong>@univ-thies.sn</strong> pour accéder à votre profil acheteur, retrouver vos commandes ou gérer votre espace vendeur.
                        </p>
                    </div>
                    <div class="flex flex-col gap-2.5">
                        <button type="button" id="btn-guest-register" class="w-full py-3 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-primary/20 transition-all min-h-[44px] cursor-pointer">
                            Créer un compte
                        </button>
                        <button type="button" id="btn-guest-login" class="w-full py-3 bg-white hover:bg-slate-50 text-primary border border-primary/30 font-heading font-bold text-sm rounded-xl transition-all min-h-[44px] cursor-pointer">
                            Se connecter
                        </button>
                    </div>
                </div>

                <!-- Carte Devenir Vendeur -->
                <div class="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200/80 p-6 shadow-sm flex flex-col justify-between gap-5">
                    <div>
                        <div class="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-700 flex items-center justify-center text-xl mb-4">
                            <i class="fa-solid fa-shop"></i>
                        </div>
                        <h2 class="font-heading font-extrabold text-lg text-slate-900 mb-1.5">Devenir Vendeur</h2>
                        <p class="text-xs text-slate-700 leading-relaxed">
                            Vous vendez des plats, vêtements, accessoires ou services sur le campus ? Ouvrez votre boutique étudiante gratuitement avec le <strong>Pack Découverte</strong>.
                        </p>
                    </div>
                    <button type="button" id="btn-guest-become-seller" class="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-heading font-bold text-sm rounded-xl shadow-md shadow-amber-600/20 transition-all min-h-[44px] cursor-pointer">
                        <i class="fa-solid fa-store mr-1.5"></i>Devenir Vendeur
                    </button>
                </div>
            </div>
        `;

        container.querySelector('#btn-profile-back-catalog')?.addEventListener('click', () => {
            if (typeof onBackToCatalog === 'function') onBackToCatalog();
        });
        container.querySelector('#btn-guest-register')?.addEventListener('click', () => {
            if (typeof onOpenAuth === 'function') onOpenAuth('register');
        });
        container.querySelector('#btn-guest-login')?.addEventListener('click', () => {
            if (typeof onOpenAuth === 'function') onOpenAuth('login');
        });
        container.querySelector('#btn-guest-become-seller')?.addEventListener('click', () => {
            if (typeof onOpenSellerAuth === 'function') onOpenSellerAuth();
        });
    }

    function renderAuthenticatedView() {
        const isSeller = currentProfile.role === 'vendeur' || currentProfile.role === 'superadmin';
        const isPendingSeller = currentProfile.role === 'vendeur_pending';
        const fullName = `${currentProfile.prenom || ''} ${currentProfile.nom || ''}`.trim() || 'Étudiant UIDT';

        const roleBadge = isSeller
            ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200"><i class="fa-solid fa-shop mr-1"></i>Vendeur vérifié</span>`
            : isPendingSeller
                ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200"><i class="fa-solid fa-hourglass-half mr-1"></i>Candidature vendeur en cours</span>`
                : `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-primary border border-blue-200"><i class="fa-solid fa-user-check mr-1"></i>Étudiant Acheteur</span>`;

        container.innerHTML = `
            <!-- En-tête -->
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-heading font-extrabold text-lg">
                        ${escapeHTML((currentProfile.prenom || 'E')[0].toUpperCase())}
                    </div>
                    <div>
                        <div class="flex items-center gap-2 flex-wrap">
                            <h1 class="font-heading font-extrabold text-xl sm:text-2xl text-slate-900">${escapeHTML(fullName)}</h1>
                            ${roleBadge}
                        </div>
                        <p class="text-xs text-slate-500 mt-0.5">Paramètres du compte et informations de livraison</p>
                    </div>
                </div>
                <button type="button" id="btn-profile-back-catalog" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer min-h-[40px]">
                    <i class="fa-solid fa-arrow-left mr-1.5"></i>Retour aux offres
                </button>
            </div>

            <!-- Bloc Vendeur / Devenir Vendeur (accès prioritaire depuis le Profil Acheteur) -->
            ${renderSellerSection(isSeller, isPendingSeller)}

            <!-- Bloc Programme Ambassadeurs -->
            ${renderAmbassadorSection()}

            <!-- Formulaire Informations Personnelles -->
            <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                        <h2 class="font-heading font-bold text-base text-slate-900">Mes informations</h2>
                        <p class="text-[11px] text-slate-500">Votre email institutionnel et votre numéro de téléphone sont protégés et non modifiables.</p>
                    </div>
                </div>

                <div id="profile-form-feedback" class="hidden p-3 rounded-xl text-xs font-medium"></div>

                <form id="user-profile-form" class="flex flex-col gap-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="prof-prenom">Prénom *</label>
                            <input type="text" id="prof-prenom" required value="${escapeHTML(currentProfile.prenom || '')}" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="prof-nom">Nom *</label>
                            <input type="text" id="prof-nom" required value="${escapeHTML(currentProfile.nom || '')}" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="prof-pavillon">Pavillon par défaut</label>
                            <select id="prof-pavillon" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                                <option value="">Sélectionnez un pavillon...</option>
                                ${PAVILLONS_UIDT.map((p) => `
                                    <option value="${escapeHTML(p.id)}" ${currentProfile.pavillon === p.id ? 'selected' : ''}>${escapeHTML(p.label)}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-600 mb-1" for="prof-chambre">Chambre / Précision</label>
                            <input type="text" id="prof-chambre" value="${escapeHTML(currentProfile.chambre || '')}" placeholder="Ex: B-104" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary focus:outline-none">
                        </div>
                    </div>

                    <!-- Champs verrouillés : Email et Téléphone -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                        <div>
                            <label class="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1" for="prof-email">
                                <span>Adresse email institutionnelle</span>
                                <span class="inline-flex items-center gap-1 text-[10px] text-slate-400 font-bold"><i class="fa-solid fa-lock"></i> Verrouillé</span>
                            </label>
                            <input type="email" id="prof-email" disabled readonly value="${escapeHTML(currentProfile.email || '')}" class="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed">
                        </div>
                        <div>
                            <label class="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1" for="prof-phone">
                                <span>Numéro de téléphone</span>
                                <span class="inline-flex items-center gap-1 text-[10px] text-slate-400 font-bold"><i class="fa-solid fa-lock"></i> Verrouillé</span>
                            </label>
                            <input type="tel" id="prof-phone" disabled readonly value="${escapeHTML(currentProfile.telephone || '')}" class="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed">
                        </div>
                    </div>
                    <p class="text-[11px] text-slate-400">
                        Pour modifier votre numéro ou email vérifié, contactez l'administration via WhatsApp au <strong>${SUPPORT_CONFIG.phoneDisplay}</strong>.
                    </p>

                    <div class="flex justify-end">
                        <button type="submit" id="btn-save-buyer-profile" class="px-5 py-3 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-primary/20 transition-all min-h-[44px] cursor-pointer">
                            <i class="fa-solid fa-floppy-disk mr-1.5"></i>Enregistrer les modifications
                        </button>
                    </div>
                </form>
            </div>

            <!-- Déconnexion -->
            <div class="flex items-center justify-between bg-slate-50 rounded-2xl border border-slate-200/70 p-4">
                <div class="text-xs text-slate-600">
                    <strong class="text-slate-800 block">Session active</strong>
                    <span>Déconnectez-vous si vous utilisez un appareil partagé.</span>
                </div>
                <button type="button" id="btn-profile-logout" class="px-4 py-2.5 bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold text-xs rounded-xl transition-colors min-h-[42px] cursor-pointer">
                    <i class="fa-solid fa-right-from-bracket mr-1.5"></i>Se déconnecter
                </button>
            </div>
        `;

        bindAuthenticatedEvents();
    }

    function renderAmbassadorSection() {
        const status = currentProfile.ambassador_status || 'none';
        if (status === 'rejected') {
            return '';
        }

        if (status === 'approved') {
            const code = currentProfile.ambassador_code || '';
            const referralUrl = getAmbassadorReferralUrl(code);
            const whatsappShareUrl = getAmbassadorWhatsAppShareUrl(code);
            const whatsappGroupUrl = SUPPORT_CONFIG.ambassadorsWhatsappGroupUrl || '';
            const stats = myAmbassadorStats?.approved ? myAmbassadorStats : null;
            const payoutBadge = stats
                ? stats.is_paid
                    ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">Versée</span>`
                    : `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">En attente</span>`
                : '';
            return `
                <div id="ambassador-section" class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col gap-4">
                    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="min-w-0">
                            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Programme Ambassadeurs</span>
                            <p class="font-heading font-extrabold text-lg text-slate-900 mt-0.5 tracking-wide" id="ambassador-code-display">${escapeHTML(code)}</p>
                            <p class="text-[11px] text-slate-500 mt-0.5 truncate" title="${escapeHTML(referralUrl)}">${escapeHTML(referralUrl)}</p>
                        </div>
                        <button type="button" id="btn-copy-ambassador-code" class="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white font-heading font-bold text-xs rounded-xl transition-colors min-h-[42px] cursor-pointer shrink-0">
                            <i class="fa-regular fa-copy mr-1.5"></i>Copier le code
                        </button>
                    </div>
                    <div class="flex flex-wrap items-center gap-2.5">
                        <a
                            href="${escapeHTML(whatsappShareUrl)}"
                            target="_blank"
                            rel="noopener noreferrer"
                            id="btn-share-ambassador-whatsapp"
                            class="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-heading font-bold text-xs rounded-xl transition-colors min-h-[42px] shadow-xs"
                        >
                            <i class="fa-brands fa-whatsapp text-sm"></i>
                            <span>Partager mon lien sur WhatsApp</span>
                        </a>
                        ${whatsappGroupUrl ? `
                            <a
                                href="${escapeHTML(whatsappGroupUrl)}"
                                target="_blank"
                                rel="noopener noreferrer"
                                id="btn-join-ambassador-group"
                                class="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-heading font-bold text-xs rounded-xl transition-colors min-h-[42px] shadow-xs"
                            >
                                <i class="fa-solid fa-users text-xs text-accent"></i>
                                <span>Rejoindre le groupe Ambassadeurs</span>
                            </a>
                        ` : ''}
                    </div>
                    ${stats ? `
                        <div class="pt-3 border-t border-slate-100 flex flex-col gap-3" id="ambassador-stats-grid">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-[11px] font-bold text-slate-500">Suivi du mois (${escapeHTML(stats.period_month || '')})</span>
                                <div class="flex items-center gap-1.5">
                                    ${stats.bonus_label ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">${escapeHTML(stats.bonus_label)}</span>` : ''}
                                    ${payoutBadge}
                                </div>
                            </div>
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span class="text-[10px] text-slate-500 block">Inscrits</span>
                                    <strong class="font-heading text-base text-slate-900">${Number(stats.inscrits_count || 0)}</strong>
                                </div>
                                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span class="text-[10px] text-slate-500 block">Acheteurs actifs</span>
                                    <strong class="font-heading text-base text-slate-900">${Number(stats.active_buyers_count || 0)}</strong>
                                </div>
                                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                                    <span class="text-[10px] text-slate-500 block">Vendeurs payants</span>
                                    <strong class="font-heading text-base text-slate-900">${Number(stats.paid_sellers_count || 0)}</strong>
                                </div>
                                <div class="p-2.5 rounded-xl bg-primary/5 border border-primary/20">
                                    <span class="text-[10px] text-primary font-semibold block">Points Sargal</span>
                                    <strong class="font-heading text-base text-primary">${Number(stats.points_sargal || 0)} pts</strong>
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
        }

        if (status === 'pending') {
            return `
                <div id="ambassador-section" class="bg-slate-50 rounded-3xl border border-slate-200/80 p-5 flex items-center justify-between gap-3">
                    <span class="text-xs font-bold text-slate-700" id="ambassador-pending-label">
                        <i class="fa-solid fa-hourglass-half text-amber-600 mr-1.5"></i>Demande envoyée
                    </span>
                </div>
            `;
        }

        return `
            <div id="ambassador-section" class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 class="font-heading font-bold text-sm text-slate-900">Programme Ambassadeurs</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Recommandez Campus Market autour de vous.</p>
                </div>
                <button type="button" id="btn-become-ambassador" class="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-heading font-bold text-xs rounded-xl transition-colors min-h-[42px] cursor-pointer shrink-0">
                    Devenir ambassadeur
                </button>
            </div>
        `;
    }

    function renderSellerSection(isSeller, isPendingSeller) {
        if (isSeller) {
            return `
                <div class="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200/80 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <h2 class="font-heading font-extrabold text-base text-slate-900 flex items-center gap-2">
                            <i class="fa-solid fa-shop text-amber-700"></i>
                            <span>Votre boutique : ${escapeHTML(currentProfile.shop_name || 'Ma Boutique')}</span>
                        </h2>
                        <p class="text-xs text-slate-700 mt-1">
                            Gérez vos produits, vos commandes reçues et vos statistiques depuis votre tableau de bord marchand.
                        </p>
                    </div>
                    <button type="button" id="btn-go-seller-dashboard" class="px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-amber-600/20 transition-all min-h-[44px] cursor-pointer shrink-0">
                        <i class="fa-solid fa-store mr-1.5"></i>Espace Vendeur
                    </button>
                </div>
            `;
        }

        if (isPendingSeller) {
            return `
                <div class="bg-amber-50 rounded-3xl border border-amber-200 p-5 sm:p-6 flex flex-col gap-3">
                    <h2 class="font-heading font-bold text-base text-amber-950 flex items-center gap-2">
                        <i class="fa-solid fa-hourglass-half text-amber-600"></i>
                        <span>Demande Vendeur en cours d'examen</span>
                    </h2>
                    <p class="text-xs text-amber-900 leading-relaxed">
                        Votre demande pour ouvrir une boutique est en attente de validation. Pour toute question, contactez notre équipe sur WhatsApp au <strong>${SUPPORT_CONFIG.phoneDisplay}</strong>.
                    </p>
                </div>
            `;
        }

        return `
            <div class="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200/80 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <span class="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase mb-1.5">
                            Pack Découverte • 0 FCFA
                        </span>
                        <h2 class="font-heading font-extrabold text-lg text-slate-900">Devenir Vendeur sur Campus Market</h2>
                        <p class="text-xs text-slate-700 mt-1 leading-relaxed">
                            Votre compte étudiant est déjà vérifié ! Activez votre boutique en quelques secondes pour vendre vos articles aux autres étudiants de l'UIDT.
                        </p>
                    </div>
                    ${!showBecomeSellerForm ? `
                        <button type="button" id="btn-toggle-become-seller" class="px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-amber-600/20 transition-all min-h-[44px] cursor-pointer shrink-0">
                            <i class="fa-solid fa-store mr-1.5"></i>Devenir Vendeur
                        </button>
                    ` : ''}
                </div>

                ${showBecomeSellerForm ? `
                    <form id="become-seller-form" class="pt-4 border-t border-amber-200/70 flex flex-col gap-3.5">
                        <div id="become-seller-error" class="hidden p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium"></div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <label class="block text-xs font-semibold text-slate-700 mb-1" for="upgrade-shop-name">Nom de votre boutique *</label>
                                <input type="text" id="upgrade-shop-name" required placeholder="Ex: Chez Moussa" class="w-full px-3.5 py-2.5 bg-white border border-amber-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none">
                            </div>
                            <div>
                                <label class="block text-xs font-semibold text-slate-700 mb-1" for="upgrade-shop-cat">Catégorie principale *</label>
                                <select id="upgrade-shop-cat" class="w-full px-3.5 py-2.5 bg-white border border-amber-200 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none">
                                    ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `
                                        <option value="${escapeHTML(c.id)}">${escapeHTML(c.label)}</option>
                                    `).join('')}
                                </select>
                            </div>
                        </div>

                        <div class="flex items-center justify-end gap-2.5">
                            <button type="button" id="btn-cancel-become-seller" class="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 min-h-[42px] cursor-pointer">
                                Annuler
                            </button>
                            <button type="submit" id="btn-submit-become-seller" class="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-amber-600/20 min-h-[42px] cursor-pointer">
                                <i class="fa-solid fa-check mr-1.5"></i>Activer ma boutique gratuitement
                            </button>
                        </div>
                    </form>
                ` : ''}
            </div>
        `;
    }

    function bindAuthenticatedEvents() {
        container.querySelector('#btn-profile-back-catalog')?.addEventListener('click', () => {
            if (typeof onBackToCatalog === 'function') onBackToCatalog();
        });

        container.querySelector('#user-profile-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = container.querySelector('#btn-save-buyer-profile');
            const feedbackEl = container.querySelector('#profile-form-feedback');
            if (feedbackEl) feedbackEl.classList.add('hidden');

            const prenom = container.querySelector('#prof-prenom')?.value?.trim() || '';
            const nom = container.querySelector('#prof-nom')?.value?.trim() || '';
            const pavillon = container.querySelector('#prof-pavillon')?.value || '';
            const chambre = container.querySelector('#prof-chambre')?.value?.trim() || '';

            const origHtml = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Enregistrement...';

            try {
                const updated = await updateBuyerProfile({ prenom, nom, pavillon, chambre });
                currentProfile = updated;
                if (typeof onProfileUpdated === 'function') onProfileUpdated(updated);
                notify('Profil mis à jour avec succès.', 'success');
                if (feedbackEl) {
                    feedbackEl.className = 'p-3 rounded-xl text-xs font-medium bg-emerald-50 border border-emerald-200 text-emerald-700';
                    feedbackEl.textContent = 'Vos informations ont bien été enregistrées.';
                    feedbackEl.classList.remove('hidden');
                }
            } catch (err) {
                if (feedbackEl) {
                    feedbackEl.className = 'p-3 rounded-xl text-xs font-medium bg-red-50 border border-red-200 text-red-600';
                    feedbackEl.textContent = err.message || 'Erreur lors de la mise à jour.';
                    feedbackEl.classList.remove('hidden');
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = origHtml;
            }
        });

        container.querySelector('#btn-toggle-become-seller')?.addEventListener('click', () => {
            showBecomeSellerForm = true;
            renderAuthenticatedView();
        });

        container.querySelector('#btn-cancel-become-seller')?.addEventListener('click', () => {
            showBecomeSellerForm = false;
            renderAuthenticatedView();
        });

        container.querySelector('#become-seller-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = container.querySelector('#btn-submit-become-seller');
            const errEl = container.querySelector('#become-seller-error');
            if (errEl) errEl.classList.add('hidden');

            const shopName = container.querySelector('#upgrade-shop-name')?.value?.trim() || '';
            const category = container.querySelector('#upgrade-shop-cat')?.value || 'autres';

            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i>Activation...';

            try {
                const updatedSeller = await upgradeBuyerToSeller({
                    shopName,
                    category,
                    plan: 'decouverte',
                    pavillon: currentProfile.pavillon || '',
                    chambre: currentProfile.chambre || '',
                });
                currentProfile = updatedSeller;
                showBecomeSellerForm = false;
                if (typeof onProfileUpdated === 'function') onProfileUpdated(updatedSeller);
                notify(`Boutique "${updatedSeller.shop_name}" activée !`, 'success');
                if (typeof onOpenSellerDashboard === 'function') {
                    onOpenSellerDashboard(updatedSeller);
                } else {
                    renderAuthenticatedView();
                }
            } catch (err) {
                if (errEl) {
                    errEl.textContent = err.message || "Erreur lors de l'activation.";
                    errEl.classList.remove('hidden');
                }
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fa-solid fa-check mr-1.5"></i>Activer ma boutique gratuitement';
            }
        });

        container.querySelector('#btn-go-seller-dashboard')?.addEventListener('click', () => {
            if (typeof onOpenSellerDashboard === 'function') onOpenSellerDashboard(currentProfile);
        });

        container.querySelector('#btn-become-ambassador')?.addEventListener('click', async () => {
            const btn = container.querySelector('#btn-become-ambassador');
            if (!btn) return;
            btn.disabled = true;
            btn.textContent = 'Envoi...';
            try {
                await requestAmbassadorStatus();
                currentProfile = { ...currentProfile, ambassador_status: 'pending' };
                if (typeof onProfileUpdated === 'function') onProfileUpdated(currentProfile);
                notify('Demande envoyée.', 'success');
                renderAuthenticatedView();
            } catch (err) {
                notify(err.message || 'Impossible d’envoyer la demande.', 'error');
                btn.disabled = false;
                btn.textContent = 'Devenir ambassadeur';
            }
        });

        container.querySelector('#btn-copy-ambassador-code')?.addEventListener('click', async () => {
            const code = currentProfile?.ambassador_code || '';
            if (!code) return;
            try {
                await navigator.clipboard.writeText(code);
                notify('Code ambassadeur copié !', 'success');
            } catch {
                notify(`Code : ${code}`, 'info');
            }
        });

        container.querySelector('#btn-profile-logout')?.addEventListener('click', async () => {
            await logoutBuyer();
            currentProfile = null;
            if (typeof onLoggedOut === 'function') onLoggedOut();
            notify('Vous avez été déconnecté.', 'info');
            renderGuestView();
        });
    }

    if (currentProfile) {
        renderAuthenticatedView();
        if (currentProfile.ambassador_status === 'approved' && !ambassadorStatsRequested) {
            ambassadorStatsRequested = true;
            fetchMyAmbassadorStats()
                .then((stats) => {
                    if (stats?.approved) {
                        myAmbassadorStats = stats;
                        if (currentProfile) renderAuthenticatedView();
                    }
                })
                .catch(() => {});
        }
    } else {
        renderGuestView();
    }

    return container;
}

export default createUserProfileView;
