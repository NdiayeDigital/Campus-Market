/**
 * Utilitaire de limitation des tentatives de connexion (anti brute-force côté client).
 * Applique un blocage temporaire progressif par adresse e-mail normalisée :
 * - 5 à 9 échecs  : blocage 30 secondes
 * - 10 à 14 échecs : blocage 2 minutes
 * - 15+ échecs     : blocage 15 minutes
 *
 * IMPORTANT : Ce garde-fou complète (et ne remplace pas) le rate-limiting serveur
 * configuré dans Supabase Auth (Authentication → Rate Limits / Attack Protection).
 */

const STORAGE_KEY_PREFIX = 'cm_login_attempts_v1:';
const ATTEMPT_WINDOW_MS = 30 * 60 * 1000; // Fenêtre de remise à zéro : 30 min

const memoryFallback = new Map();

function getDefaultStorage() {
    try {
        if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
            return globalThis.localStorage;
        }
    } catch {
        // localStorage indisponible (SSR / navigation privée stricte)
    }
    return null;
}

function makeKey(email) {
    return `${STORAGE_KEY_PREFIX}${String(email || '').trim().toLowerCase()}`;
}

function readRecord(email, storage) {
    const key = makeKey(email);
    try {
        if (storage) {
            const raw = storage.getItem(key);
            if (raw) return JSON.parse(raw);
        }
    } catch {
        // Ignore erreur JSON/storage
    }
    return memoryFallback.get(key) || null;
}

function writeRecord(email, record, storage) {
    const key = makeKey(email);
    memoryFallback.set(key, record);
    try {
        if (storage) {
            storage.setItem(key, JSON.stringify(record));
        }
    } catch {
        // Ignore quota dépassé
    }
}

function deleteRecord(email, storage) {
    const key = makeKey(email);
    memoryFallback.delete(key);
    try {
        if (storage) {
            storage.removeItem(key);
        }
    } catch {
        // Ignore
    }
}

function computeLockDurationMs(attempts) {
    if (attempts >= 15) return 15 * 60 * 1000; // 15 min
    if (attempts >= 10) return 2 * 60 * 1000;  // 2 min
    if (attempts >= 5) return 30 * 1000;       // 30 s
    return 0;
}

function formatRemainingTime(remainingMs) {
    const totalSeconds = Math.max(1, Math.ceil(remainingMs / 1000));
    if (totalSeconds >= 60) {
        const minutes = Math.ceil(totalSeconds / 60);
        return `${minutes} minute${minutes > 1 ? 's' : ''}`;
    }
    return `${totalSeconds} seconde${totalSeconds > 1 ? 's' : ''}`;
}

/**
 * Vérifie si la tentative de connexion est autorisée.
 * Lève une erreur explicite si le compte est temporairement bloqué.
 */
export function assertLoginNotLocked(email, { storage = getDefaultStorage(), now = Date.now() } = {}) {
    const record = readRecord(email, storage);
    if (!record) return;

    if (record.lastAttemptAt && now - record.lastAttemptAt > ATTEMPT_WINDOW_MS) {
        deleteRecord(email, storage);
        return;
    }

    if (record.lockedUntil && record.lockedUntil > now) {
        const waitLabel = formatRemainingTime(record.lockedUntil - now);
        throw new Error(
            `Trop de tentatives de connexion infructueuses. Compte temporairement bloqué — réessayez dans ${waitLabel}.`
        );
    }
}

/**
 * Enregistre un échec de connexion et déclenche un blocage progressif si nécessaire.
 * @returns {{ attempts: number, lockedUntil: number, lockDurationMs: number }}
 */
export function recordFailedLogin(email, { storage = getDefaultStorage(), now = Date.now() } = {}) {
    const existing = readRecord(email, storage);
    const isExpired = existing?.lastAttemptAt && now - existing.lastAttemptAt > ATTEMPT_WINDOW_MS;
    const attempts = isExpired ? 1 : Number(existing?.attempts || 0) + 1;
    const lockDurationMs = computeLockDurationMs(attempts);
    const lockedUntil = lockDurationMs > 0 ? now + lockDurationMs : 0;

    const record = { attempts, lastAttemptAt: now, lockedUntil };
    writeRecord(email, record, storage);
    return { attempts, lockedUntil, lockDurationMs };
}

/**
 * Réinitialise le compteur d'échecs après une connexion réussie.
 */
export function clearFailedLogins(email, { storage = getDefaultStorage() } = {}) {
    deleteRecord(email, storage);
}

/**
 * Construit un message d'erreur enrichi en cas de blocage immédiat ou d'avertissement.
 */
export function formatFailedLoginMessage(baseMessage, status = {}, now = Date.now()) {
    if (status.lockedUntil && status.lockedUntil > now) {
        const waitLabel = formatRemainingTime(status.lockedUntil - now);
        return `${baseMessage} Trop de tentatives : réessayez dans ${waitLabel}.`;
    }
    if (status.attempts >= 3 && status.attempts < 5) {
        const remaining = 5 - status.attempts;
        return `${baseMessage} (${remaining} tentative${remaining > 1 ? 's' : ''} avant blocage temporaire).`;
    }
    return baseMessage;
}
