/**
 * Référentiel des variétés / variantes de produits selon les catégories Campus Market.
 * Permet aux vendeurs de sélectionner rapidement des options adaptées à leur catégorie
 * tout en autorisant l'ajout d'options personnalisées.
 */

export const CATEGORY_VARIANT_PRESETS = {
    'plats-boissons': [
        { name: 'Portion', options: ['Petit', 'Moyen', 'Grand', 'Menu complet'] },
        { name: 'Préférence', options: ['Doux', 'Pimenté', 'Sans piment', 'Frais'] },
    ],
    vetements: [
        { name: 'Taille', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '39', '40', '41', '42', '43', '44', '45'] },
        { name: 'Couleur', options: ['Noir', 'Blanc', 'Bleu', 'Rouge', 'Beige', 'Vert'] },
    ],
    'bijoux-accessoires': [
        { name: 'Couleur / Finition', options: ['Or', 'Argent', 'Noir', 'Marron', 'Rose Gold'] },
        { name: 'Taille', options: ['Standard', 'S', 'M', 'L'] },
    ],
    fournitures: [
        { name: 'Format / Modèle', options: ['A4', 'A5', 'Petits carreaux', 'Grands carreaux'] },
        { name: 'Couleur', options: ['Bleu', 'Noir', 'Rouge', 'Vert'] },
    ],
    'beaute-soins': [
        { name: 'Contenance', options: ['50 ml', '100 ml', '250 ml', '500 ml'] },
        { name: 'Senteur / Teinte', options: ['Naturel', 'Karité', 'Coco', 'Vanille'] },
    ],
    'epicerie-boissons': [
        { name: 'Format / Volume', options: ['250g', '500g', '1kg', '33cl', '50cl', '1L', '1.5L'] },
        { name: 'Saveur', options: ['Original', 'Bissap', 'Gingembre', 'Bouye'] },
    ],
    'hightech-electronique': [
        { name: 'Capacité / Modèle', options: ['64 Go', '128 Go', '256 Go', 'USB-C', 'Lightning'] },
        { name: 'Couleur', options: ['Noir', 'Blanc', 'Argent', 'Bleu'] },
    ],
    'livres-polycopies': [
        { name: 'Format', options: ['Relié', 'Impression N&B', 'Impression Couleur'] },
        { name: 'Niveau', options: ['L1', 'L2', 'L3', 'M1', 'M2'] },
    ],
    'sports-loisirs': [
        { name: 'Taille / Pointure', options: ['S', 'M', 'L', 'XL', '39', '40', '41', '42', '43', '44'] },
        { name: 'Couleur', options: ['Noir', 'Blanc', 'Bleu', 'Rouge'] },
    ],
    services: [
        { name: 'Formule', options: ['Standard', 'Express', 'Par heure', 'Forfait'] },
    ],
    autres: [
        { name: 'Variante', options: ['Standard', 'Petit', 'Moyen', 'Grand'] },
    ],
};

/**
 * Retourne les groupes de variétés suggérés pour une catégorie donnée.
 * @param {string} categoryId
 * @returns {Array<{ name: string, options: string[] }>}
 */
export function getVariantPresetsForCategory(categoryId) {
    const key = String(categoryId || 'autres').trim().toLowerCase();
    const presets = CATEGORY_VARIANT_PRESETS[key] || CATEGORY_VARIANT_PRESETS.autres;
    return presets.map((group) => ({
        name: group.name,
        options: [...group.options],
    }));
}

/**
 * Normalise et assainit les groupes de variétés d'un produit avant stockage ou rendu.
 * @param {Array|string|null|undefined} rawVariants
 * @returns {Array<{ name: string, options: string[] }>}
 */
export function normalizeProductVariants(rawVariants) {
    let parsed = rawVariants;
    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed);
        } catch {
            return [];
        }
    }
    if (!Array.isArray(parsed)) return [];

    const result = [];
    const seenGroups = new Set();

    for (const group of parsed) {
        if (!group || typeof group !== 'object') continue;
        const name = String(group.name || '').trim().slice(0, 40);
        if (!name) continue;

        const normKey = name.toLowerCase();
        if (seenGroups.has(normKey)) continue;

        const rawOpts = Array.isArray(group.options) ? group.options : [];
        const cleanOpts = [];
        const seenOpts = new Set();

        for (const opt of rawOpts) {
            const val = String(opt || '').trim().slice(0, 40);
            if (!val) continue;
            const optKey = val.toLowerCase();
            if (!seenOpts.has(optKey)) {
                seenOpts.add(optKey);
                cleanOpts.push(val);
            }
            if (cleanOpts.length >= 20) break;
        }

        if (cleanOpts.length > 0) {
            seenGroups.add(normKey);
            result.push({ name, options: cleanOpts });
        }
        if (result.length >= 5) break;
    }

    return result;
}

/**
 * Formate une sélection acheteur `{ Taille: 'M', Couleur: 'Noir' }` en libellé lisible.
 * @param {Record<string, string>|null|undefined} selectedVariants
 * @returns {string}
 */
export function formatSelectedVariants(selectedVariants) {
    if (!selectedVariants || typeof selectedVariants !== 'object') return '';
    const entries = Object.entries(selectedVariants)
        .map(([k, v]) => [String(k || '').trim(), String(v || '').trim()])
        .filter(([k, v]) => k && v);

    if (entries.length === 0) return '';
    return entries.map(([k, v]) => `${k}: ${v}`).join(' • ');
}

/**
 * Construit une clé unique de ligne panier combinant produit et variété choisie.
 * @param {string} productId
 * @param {string} [variantLabel='']
 * @returns {string}
 */
export function buildCartItemKey(productId, variantLabel = '') {
    const cleanId = String(productId || '').trim();
    const cleanVar = String(variantLabel || '').trim();
    return cleanVar ? `${cleanId}::${cleanVar}` : cleanId;
}

export default {
    CATEGORY_VARIANT_PRESETS,
    getVariantPresetsForCategory,
    normalizeProductVariants,
    formatSelectedVariants,
    buildCartItemKey,
};
