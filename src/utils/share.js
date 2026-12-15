/**
 * Utilitaire de partage universel pour Campus Market.
 * Supporte la Web Share API native (mobile), le repli automatique sur le presse-papier,
 * et la génération d'URLs de partage direct (WhatsApp, etc.).
 */

import { showToast } from './notifications.js';

/**
 * Partage un lien ou du contenu textuel.
 * Si navigator.share est supporté (typiquement sur mobile ou navigateurs compatibles), ouvre la feuille de partage native.
 * Sinon, copie l'URL dans le presse-papier et affiche une notification toast.
 *
 * @param {Object} options
 * @param {string} options.title - Titre du partage
 * @param {string} [options.text] - Texte descriptif
 * @param {string} options.url - URL complète à partager
 * @param {Function} [options.onShowToast] - Callback toast optionnel
 * @returns {Promise<{ shared: boolean, method: 'native' | 'clipboard' }>}
 */
export async function shareLink({ title, text = '', url, onShowToast = showToast } = {}) {
    const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
    const shareTitle = title || 'Campus Market';
    const shareText = text || '';

    // 1. Tente l'API native navigator.share (Mobile Chrome, Safari, etc.)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
            await navigator.share({
                title: shareTitle,
                text: shareText,
                url: shareUrl,
            });
            return { shared: true, method: 'native' };
        } catch (err) {
            // Si l'utilisateur a simplement annulé ou fermé la feuille de partage, on ne fait rien
            if (err.name === 'AbortError') {
                return { shared: false, method: 'native' };
            }
            console.warn('[Share] navigator.share a échoué, repli sur le presse-papier:', err);
        }
    }

    // 2. Repli : Copie dans le presse-papier (Desktop ou navigateur sans Web Share API)
    try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(shareUrl);
        } else if (typeof document !== 'undefined') {
            // Repli legacy document.execCommand pour compatibilité maximale
            const textArea = document.createElement('textarea');
            textArea.value = shareUrl;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand('copy');
            textArea.remove();
        }

        if (typeof onShowToast === 'function') {
            onShowToast('🔗 Lien copié dans le presse-papier !', 'success');
        }
        return { shared: true, method: 'clipboard' };
    } catch (err) {
        console.error('[Share] Impossible de copier le lien:', err);
        if (typeof onShowToast === 'function') {
            onShowToast('Impossible de copier le lien.', 'error');
        }
        return { shared: false, method: 'clipboard' };
    }
}

/**
 * Génère un lien de partage direct WhatsApp avec message pré-rempli.
 * @param {Object} options
 * @param {string} [options.text] - Message à partager
 * @param {string} options.url - Lien de la boutique ou du produit
 * @returns {string} URL WhatsApp
 */
export function getWhatsAppShareUrl({ text = '', url = '' } = {}) {
    const fullText = text ? `${text} ${url}`.trim() : url;
    return `https://wa.me/?text=${encodeURIComponent(fullText)}`;
}

/**
 * Partage la boutique d'un marchand.
 * @param {Object} seller - Profil du vendeur
 * @param {Function} [onShowToast] - Callback de notification
 */
export async function shareSellerShop(seller, onShowToast = showToast) {
    if (!seller || !seller.id) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shopUrl = `${origin}/#shop/${seller.id}`;
    const displayName = seller.shop_name || (seller.prenom ? `${seller.prenom} ${seller.nom || ''}`.trim() : 'notre boutique');

    return shareLink({
        title: `${displayName} - Campus Market`,
        text: `Découvrez la boutique "${displayName}" sur Campus Market UIDT ! Articles, plats et services disponibles :`,
        url: shopUrl,
        onShowToast,
    });
}

/**
 * Partage un produit ou un plat spécifique.
 * @param {Object} product - Détails du produit
 * @param {Function} [onShowToast] - Callback de notification
 */
export async function shareProduct(product, onShowToast = showToast) {
    if (!product || !product.id) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const productUrl = `${origin}/#product/${product.id}`;
    const priceText = product.price ? ` (${Number(product.price).toLocaleString('fr-FR')} FCFA)` : '';

    return shareLink({
        title: `${product.title} - Campus Market`,
        text: `Regardez "${product.title}"${priceText} sur Campus Market UIDT :`,
        url: productUrl,
        onShowToast,
    });
}

/**
 * Génère le lien de parrainage public d'un ambassadeur Campus Market.
 * @param {string} code - Code ambassadeur (ex: AMB-KADIA27)
 * @returns {string} URL complète avec paramètre ?amb=
 */
export function getAmbassadorReferralUrl(code = '') {
    const cleanCode = String(code || '').trim().toUpperCase();
    const origin =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
            ? window.location.origin
            : 'https://campusmarket-uidt.com';
    return cleanCode ? `${origin}/?amb=${encodeURIComponent(cleanCode)}` : origin;
}

/**
 * Génère le lien de partage WhatsApp d'un ambassadeur avec son lien de parrainage.
 * @param {string} code - Code ambassadeur
 * @returns {string} URL WhatsApp wa.me pré-remplie
 */
export function getAmbassadorWhatsAppShareUrl(code = '') {
    const cleanCode = String(code || '').trim().toUpperCase();
    const referralUrl = getAmbassadorReferralUrl(cleanCode);
    const text = cleanCode
        ? `Rejoins Campus Market UIDT (la marketplace des étudiants de l'UIDT) avec mon code ambassadeur ${cleanCode} ! Inscris-toi ici :`
        : `Rejoins Campus Market UIDT (la marketplace des étudiants de l'UIDT) ! Inscris-toi ici :`;
    return getWhatsAppShareUrl({ text, url: referralUrl });
}

/**
 * Génère le lien public direct vers un événement campus.
 * Utilise /evenement/:id afin que les aperçus WhatsApp/réseaux sociaux affichent l'affiche de l'événement.
 * @param {string} eventId - Identifiant UUID de l'événement
 * @returns {string} URL complète de partage
 */
export function getEventShareUrl(eventId = '') {
    const cleanId = String(eventId || '').trim();
    const origin =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
            ? window.location.origin
            : 'https://campusmarket-uidt.com';
    return cleanId ? `${origin}/evenement/${encodeURIComponent(cleanId)}` : `${origin}/#evenements`;
}

/**
 * Formate un message descriptif prêt à être partagé sur les canaux d'amicale.
 * @param {Object} event - Objet événement campus
 * @returns {string} Texte formaté
 */
export function getEventShareText(event) {
    if (!event) return 'Découvrez cet événement sur Campus Market UIDT :';
    const title = event.title || 'Événement Campus';
    const orgName = event.partner?.name || event.organizer_name || '';
    const priceNum = Number(event.price_fcfa) || 0;
    const priceLabel = priceNum > 0 ? `${priceNum.toLocaleString('fr-FR')} FCFA` : 'Gratuit';

    let dateLabel = '';
    if (event.starts_at) {
        try {
            dateLabel = new Intl.DateTimeFormat('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date(event.starts_at));
        } catch {
            dateLabel = '';
        }
    }

    const details = [
        dateLabel ? `📅 ${dateLabel}` : '',
        event.location ? `📍 ${event.location}` : '',
        `🎟️ ${priceLabel}`,
    ]
        .filter(Boolean)
        .join(' · ');

    const byLine = orgName ? ` organisé par ${orgName}` : '';
    return `🎉 ${title}${byLine}\n${details}\nInscris-toi sur Campus Market UIDT :`;
}

/**
 * Partage un événement campus via Web Share API ou copie dans le presse-papier.
 * @param {Object} event - Détails de l'événement
 * @param {Function} [onShowToast] - Callback de notification
 */
export async function shareEvent(event, onShowToast = showToast) {
    if (!event || !event.id) return;
    const eventUrl = getEventShareUrl(event.id);
    return shareLink({
        title: `${event.title || 'Événement'} — Campus Market UIDT`,
        text: getEventShareText(event),
        url: eventUrl,
        onShowToast,
    });
}

/**
 * Génère le lien de partage WhatsApp d'un événement campus.
 * @param {Object} event - Détails de l'événement
 * @returns {string} URL WhatsApp wa.me pré-remplie
 */
export function getEventWhatsAppShareUrl(event) {
    if (!event || !event.id) return '';
    return getWhatsAppShareUrl({
        text: getEventShareText(event),
        url: getEventShareUrl(event.id),
    });
}

/**
 * Génère le lien public direct vers une campagne de don campus.
 * @param {string} donationId - Identifiant UUID de la campagne
 * @returns {string} URL complète avec hash #dons?id=
 */
export function getDonationShareUrl(donationId = '') {
    const cleanId = String(donationId || '').trim();
    const origin =
        typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null'
            ? window.location.origin
            : 'https://campusmarket-uidt.com';
    return cleanId ? `${origin}/#dons?id=${encodeURIComponent(cleanId)}` : `${origin}/#dons`;
}

/**
 * Formate un message descriptif pour partager une campagne de don d'amicale.
 * @param {Object} campaign - Campagne de don
 * @returns {string} Texte formaté
 */
export function getDonationShareText(campaign) {
    if (!campaign) return 'Soutenez cette initiative étudiante sur Campus Market UIDT :';
    const title = campaign.title || 'Campagne de solidarité';
    const orgName = campaign.partner?.name || 'une amicale de l’UIDT';
    const goalNum = Number(campaign.goal_amount_fcfa) || 0;
    const goalText = goalNum > 0 ? ` (Objectif : ${goalNum.toLocaleString('fr-FR')} FCFA)` : '';
    return `🤝 Solidarité Campus — "${title}" par ${orgName}${goalText}.\nChaque geste compte ! Participez en direct (Wave / OM) sur Campus Market UIDT :`;
}

/**
 * Partage une campagne de don via Web Share API ou copie dans le presse-papier.
 * @param {Object} campaign - Campagne de don
 * @param {Function} [onShowToast] - Callback de notification
 */
export async function shareDonation(campaign, onShowToast = showToast) {
    if (!campaign || !campaign.id) return;
    return shareLink({
        title: `${campaign.title || 'Solidarité'} — Campus Market UIDT`,
        text: getDonationShareText(campaign),
        url: getDonationShareUrl(campaign.id),
        onShowToast,
    });
}

/**
 * Génère le lien de partage WhatsApp d'une campagne de don.
 * @param {Object} campaign - Campagne de don
 * @returns {string} URL WhatsApp wa.me pré-remplie
 */
export function getDonationWhatsAppShareUrl(campaign) {
    if (!campaign || !campaign.id) return '';
    return getWhatsAppShareUrl({
        text: getDonationShareText(campaign),
        url: getDonationShareUrl(campaign.id),
    });
}

export default {
    shareLink,
    getWhatsAppShareUrl,
    getAmbassadorReferralUrl,
    getAmbassadorWhatsAppShareUrl,
    shareSellerShop,
    shareProduct,
    getEventShareUrl,
    getEventShareText,
    shareEvent,
    getEventWhatsAppShareUrl,
    getDonationShareUrl,
    getDonationShareText,
    shareDonation,
    getDonationWhatsAppShareUrl,
};
