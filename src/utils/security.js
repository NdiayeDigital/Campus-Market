/**
 * Module d'utilitaires de sécurité et d'échappement pour Campus Market.
 * Prévient les attaques XSS (Cross-Site Scripting) et valide les règles métiers de l'UIDT.
 */

/**
 * Échappe les caractères HTML dangereux pour éviter les failles XSS lors des injections dans le DOM.
 * @param {string|null|undefined} str - Chaîne de caractères à assainir
 * @returns {string} Chaîne sécurisée
 */
export function escapeHTML(str) {
    if (str === null || str === undefined) {
        return '';
    }
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Valide si une adresse email appartient bien au domaine universitaire officiel de Thiès.
 * @param {string} email
 * @returns {boolean}
 */
export function isUniversityEmail(email) {
    if (!email || typeof email !== 'string') return false;
    return email.trim().toLowerCase().endsWith('@univ-thies.sn');
}

/**
 * Valide si un numéro de téléphone est un numéro sénégalais conforme (mobile ou fixe).
 * Doit comporter 9 chiffres (ex: 77 123 45 67) avec un préfixe valide :
 * - Mobiles : 77, 78 (Orange), 76 (Free), 70 (Expresso), 75 (Promobile)
 * - Fixes : 33 (Sonatel), 30 (Expresso), 36 (Free)
 * Tolère l'indicatif international +221 ou 00221 ainsi que les espaces, tirets et points.
 *
 * @param {string} phone
 * @returns {boolean}
 */
export function isValidSenegalPhone(phone) {
    if (!phone || typeof phone !== 'string') return false;
    const trimmed = phone.trim();
    if (!/^[0-9+\s\-().]+$/.test(trimmed)) return false;
    let clean = trimmed.replace(/[^0-9]/g, '');
    if (clean.startsWith('00221') && clean.length === 14) {
        clean = clean.slice(5);
    } else if (clean.startsWith('221') && clean.length === 12) {
        clean = clean.slice(3);
    }
    return /^(7[05678]|3[036])[0-9]{7}$/.test(clean);
}

/**
 * Normalise un numéro de téléphone au format sénégalais (ex: '771234567' -> '221771234567').
 * Utile pour les liens WhatsApp direct et les SMS.
 * @param {string} phone
 * @returns {string}
 */
export function formatSenegalPhone(phone) {
    if (!phone) return '';
    const cleaned = String(phone).replace(/[^0-9]/g, '');
    if (!cleaned.startsWith('221') && cleaned.length === 9) {
        return `221${cleaned}`;
    }
    return cleaned;
}

/**
 * Liste noire de mots de passe triviaux ou historiquement exposés à rejeter systématiquement.
 */
const FORBIDDEN_WEAK_PASSWORDS = new Set([
    'password',
    'password1',
    'password123',
    '12345678',
    '123456789',
    '1234567890',
    'azerty123',
    'qwerty123',
    'admin123',
    'admin1234',
    'campus123',
    'campus1234',
    'campus1234!',
    'campusmarket',
    'senegal123',
]);

/**
 * Valide la robustesse d'un mot de passe (min. 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre, hors dictionnaire faible).
 * @param {string} password
 * @returns {{ valid: boolean, error: string|null }}
 */
export function validatePasswordStrength(password) {
    if (!password || typeof password !== 'string') {
        return { valid: false, error: 'Le mot de passe est requis.' };
    }
    if (password.length < 8) {
        return { valid: false, error: 'Le mot de passe doit contenir au moins 8 caractères.' };
    }
    if (FORBIDDEN_WEAK_PASSWORDS.has(password.trim().toLowerCase())) {
        return {
            valid: false,
            error: 'Ce mot de passe est trop courant ou interdit. Veuillez choisir un mot de passe personnel unique.',
        };
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
        return {
            valid: false,
            error: 'Le mot de passe doit inclure au moins une majuscule, une minuscule et un chiffre.',
        };
    }
    return { valid: true, error: null };
}

/**
 * Lève une erreur explicite si le mot de passe ne satisfait pas la politique de sécurité.
 * @param {string} password
 */
export function assertStrongPassword(password) {
    const res = validatePasswordStrength(password);
    if (!res.valid) {
        throw new Error(res.error);
    }
}

/**
 * Assainit une URL dynamique destinée à un attribut href/src côté DOM.
 * Autorise uniquement les chemins relatifs ('/', '#'), https://, ou http:// local.
 * Rejette javascript:, data:, vbscript: et les schémas protocol-relative ('//').
 * @param {string|null|undefined} rawUrl
 * @param {string} [fallback='/']
 * @returns {string}
 */
export function sanitizeSafeUrl(rawUrl, fallback = '/') {
    const clean = String(rawUrl || '').trim();
    if (!clean) return fallback;
    if ((clean.startsWith('/') && !clean.startsWith('//')) || clean.startsWith('#')) {
        return clean;
    }
    try {
        const parsed = new URL(clean);
        if (parsed.protocol === 'https:') {
            return parsed.href;
        }
        if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
            return parsed.href;
        }
    } catch {
        // URL invalide
    }
    return fallback;
}

export default {
    escapeHTML,
    sanitizeSafeUrl,
    isUniversityEmail,
    formatSenegalPhone,
    isValidSenegalPhone,
    validatePasswordStrength,
    assertStrongPassword,
};
