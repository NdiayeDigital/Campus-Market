/**
 * Registre centralisé des services et pages de Campus Market.
 * Source de vérité unique pour :
 * - La grille d'accès rapide « Services Campus » (façon MyExpresso)
 * - Le tiroir mobile « Services » (ServicesDrawer)
 * - La barre latérale desktop (BottomNav)
 */

export const NAV_GROUP_LABELS = {
    marketplace: 'Marketplace',
    campus: 'Vie de Campus',
    community: 'Communauté & Infos',
};

/**
 * Liste ordonnée des services et pages clés (actuelles et à venir).
 * Pour activer un module à venir (#logements, #evenements), passer `status` à `'live'`.
 */
export const CAMPUS_SERVICES = [
    {
        id: 'catalog',
        label: 'Offres & Boutiques',
        shortLabel: 'Boutiques',
        description: 'Tous les articles et repas livrés au pavillon',
        icon: 'fa-store',
        colorClass: 'bg-blue-50 text-blue-600 border-blue-200/80',
        group: 'marketplace',
        status: 'live',
        view: 'catalog',
        showInGrid: true,
    },
    {
        id: 'housing',
        label: 'Logements & Amicales',
        shortLabel: 'Logements',
        description: 'Places en maisons d’amicales, chambres et colocations près de l’UIDT',
        icon: 'fa-house-chimney',
        colorClass: 'bg-teal-50 text-teal-600 border-teal-200/80',
        group: 'campus',
        status: 'live',
        badge: 'Dispo',
        badgeClass: 'bg-teal-600 text-white',
        view: 'housing',
        showInGrid: true,
    },
    {
        id: 'events',
        label: 'Événements Campus',
        shortLabel: 'Événements',
        description: 'Tournois, sorties et soirées organisés par les amicales de Thiès',
        icon: 'fa-calendar-days',
        colorClass: 'bg-violet-50 text-violet-600 border-violet-200/80',
        group: 'campus',
        status: 'live',
        badge: 'Campus',
        badgeClass: 'bg-violet-600 text-white',
        view: 'events',
        showInGrid: true,
    },
    {
        id: 'donations',
        label: 'Dons & Solidarité',
        shortLabel: 'Dons',
        description: 'Soutenez les caisses sociales et projets des amicales de l’UIDT',
        icon: 'fa-hand-holding-heart',
        colorClass: 'bg-rose-50 text-rose-600 border-rose-200/80',
        group: 'campus',
        status: 'coming_soon',
        badge: 'Bientôt',
        badgeClass: 'bg-slate-700 text-white',
        view: 'donations',
        showInGrid: true,
    },
    {
        id: 'student-ad',
        label: 'Passer une annonce',
        shortLabel: 'Annonce',
        description: 'Affichez votre annonce sur le carrousel 16:9 (250 FCFA / 5 jours)',
        icon: 'fa-bullhorn',
        colorClass: 'bg-amber-50 text-amber-600 border-amber-200/80',
        group: 'marketplace',
        status: 'live',
        badge: '250 F',
        badgeClass: 'bg-amber-500 text-slate-950',
        view: 'student-ad',
        showInGrid: true,
    },
    {
        id: 'ambassador',
        label: 'Devenir ambassadeur',
        shortLabel: 'Ambassadeur',
        description: 'Recommandez Campus Market et gagnez des Points Sargal',
        icon: 'fa-medal',
        colorClass: 'bg-amber-50 text-amber-600 border-amber-200/80',
        group: 'community',
        status: 'live',
        view: 'ambassador',
        showInGrid: true,
    },
    {
        id: 'partners',
        label: 'Nos Partenaires',
        shortLabel: 'Partenaires',
        description: 'Structures, services et partenaires officiels du campus',
        icon: 'fa-handshake',
        colorClass: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
        group: 'community',
        status: 'live',
        view: 'partners',
        showInGrid: true,
    },
    {
        id: 'orders',
        label: 'Mes Commandes',
        shortLabel: 'Commandes',
        description: 'Suivi en direct de vos commandes et livraisons',
        icon: 'fa-box',
        colorClass: 'bg-sky-50 text-sky-600 border-sky-200/80',
        group: 'marketplace',
        status: 'live',
        view: 'orders',
        showInGrid: true,
    },
    {
        id: 'seller',
        label: 'Vendre sur Campus',
        shortLabel: 'Vendre',
        description: 'Ouvrez votre boutique étudiante ou gérez vos ventes',
        icon: 'fa-shop',
        colorClass: 'bg-rose-50 text-rose-600 border-rose-200/80',
        group: 'marketplace',
        status: 'live',
        view: 'profile',
        showInGrid: true,
    },
    {
        id: 'about',
        label: 'À propos de Campus Market',
        shortLabel: 'À propos',
        description: 'Notre mission à l’Université Iba Der Thiam de Thiès',
        icon: 'fa-circle-info',
        colorClass: 'bg-slate-100 text-slate-600 border-slate-200',
        group: 'community',
        status: 'live',
        view: 'about',
        showInGrid: false,
    },
    {
        id: 'terms',
        label: 'Règles & CGU',
        shortLabel: 'CGU',
        description: 'Conditions générales d’utilisation et règles de la marketplace',
        icon: 'fa-file-contract',
        colorClass: 'bg-slate-100 text-slate-600 border-slate-200',
        group: 'community',
        status: 'live',
        view: 'terms',
        showInGrid: false,
    },
    {
        id: 'privacy',
        label: 'Confidentialité',
        shortLabel: 'Données',
        description: 'Protection des données personnelles (loi CDP 2008-12)',
        icon: 'fa-shield-halved',
        colorClass: 'bg-slate-100 text-slate-600 border-slate-200',
        group: 'community',
        status: 'live',
        view: 'privacy',
        showInGrid: false,
    },
];

/**
 * Retourne la définition d'un service par son identifiant ou sa vue.
 * @param {string} idOrView
 * @returns {Object|undefined}
 */
export function getCampusService(idOrView) {
    return CAMPUS_SERVICES.find((item) => item.id === idOrView || item.view === idOrView);
}

export default {
    NAV_GROUP_LABELS,
    CAMPUS_SERVICES,
    getCampusService,
};
