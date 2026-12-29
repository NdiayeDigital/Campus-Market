/**
 * Service de double authentification (2FA / MFA TOTP) via Supabase Auth.
 * Utilisé en priorité pour protéger les comptes SuperAdmin.
 */

import { supabase } from './supabase.js';

/**
 * Retourne l'état MFA TOTP du compte connecté.
 * @returns {Promise<{ hasVerifiedTotp: boolean, needsChallenge: boolean, currentLevel: string|null, nextLevel: string|null, factorId: string|null, factors: Array }>}
 */
export async function getMfaStatus() {
    const [{ data: levelData, error: levelError }, { data: factorsData, error: factorsError }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
    ]);

    if (levelError) {
        throw new Error(levelError.message || 'Impossible de vérifier le niveau de sécurité MFA.');
    }
    if (factorsError) {
        throw new Error(factorsError.message || 'Impossible de lister les facteurs 2FA.');
    }

    const totpFactors = factorsData?.totp || [];
    const verifiedFactor = totpFactors.find((f) => f.status === 'verified') || null;
    const currentLevel = levelData?.currentLevel || null;
    const nextLevel = levelData?.nextLevel || null;

    return {
        hasVerifiedTotp: Boolean(verifiedFactor),
        needsChallenge: Boolean(verifiedFactor && nextLevel === 'aal2' && currentLevel !== 'aal2'),
        currentLevel,
        nextLevel,
        factorId: verifiedFactor?.id || null,
        factors: totpFactors,
    };
}

/**
 * Démarre l'enrôlement TOTP (Google Authenticator, Authy, 1Password...).
 * Nettoie un éventuel ancien facteur non vérifié pour éviter les erreurs de doublon.
 */
export async function startTotpEnrollment(friendlyName = 'Campus Market SuperAdmin') {
    const { data: existing } = await supabase.auth.mfa.listFactors();
    const unverified = (existing?.totp || []).filter((f) => f.status !== 'verified');
    for (const factor of unverified) {
        try {
            await supabase.auth.mfa.unenroll({ factorId: factor.id });
        } catch {
            // Ignore cleanup failure
        }
    }

    const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName,
    });

    if (error || !data) {
        throw new Error(error?.message || "Impossible d'initialiser la double authentification (2FA).");
    }

    return {
        factorId: data.id,
        qrCode: data.totp?.qr_code || '',
        secret: data.totp?.secret || '',
        uri: data.totp?.uri || '',
    };
}

/**
 * Valide un code TOTP à 6 chiffres (pour finaliser l'activation OU déverrouiller une session).
 */
export async function verifyTotpCode({ factorId, code }) {
    const cleanCode = String(code || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
        throw new Error('Veuillez saisir un code à 6 chiffres valide.');
    }
    if (!factorId) {
        throw new Error('Facteur 2FA introuvable.');
    }

    const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId,
    });
    if (challengeError || !challengeData?.id) {
        throw new Error(challengeError?.message || 'Impossible de créer le défi de vérification 2FA.');
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: cleanCode,
    });
    if (verifyError) {
        throw new Error('Code 2FA incorrect ou expiré. Réessayez avec le code actuel.');
    }

    return { verified: true };
}

/**
 * Désactive un facteur TOTP existant (nécessite une session déjà vérifiée AAL2).
 */
export async function unenrollTotpFactor(factorId) {
    if (!factorId) {
        throw new Error('Facteur 2FA introuvable.');
    }
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (error) {
        throw new Error(error.message || 'Impossible de désactiver la double authentification.');
    }
    return { removed: true };
}
