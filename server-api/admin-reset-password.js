/**
 * API Serverless Endpoint : /api/admin-reset-password
 * Réinitialise le mot de passe d'un vendeur avec un mot de passe temporaire aléatoire unique
 * généré côté serveur (zéro mot de passe statique) et active le changement obligatoire.
 *
 * SÉCURITÉ :
 * - Requiert un jeton Bearer valide d'un compte 'superadmin'.
 * - Fail-closed : exige SUPABASE_SERVICE_ROLE_KEY (aucun repli vers mot de passe statique).
 * - Vérifie la cible côté serveur via service_role (immunité mutuelle SuperAdmin).
 * - Journalise l'opération dans audit_logs sans jamais consigner le secret généré.
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import {
    createServiceRoleClient,
    parseJsonBody,
    requireAuthenticatedUser,
} from './_lib/supabase-auth.js';

const UPPER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER_CHARS = 'abcdefghijkmnopqrstuvwxyz';
const DIGIT_CHARS = '23456789';
const SYMBOL_CHARS = '!@#$%&*';
const ALL_CHARS = UPPER_CHARS + LOWER_CHARS + DIGIT_CHARS + SYMBOL_CHARS;

export function generateTemporaryPassword(length = 12) {
    const safeLen = Math.max(12, Number(length) || 12);
    const chars = [
        UPPER_CHARS[crypto.randomInt(UPPER_CHARS.length)],
        LOWER_CHARS[crypto.randomInt(LOWER_CHARS.length)],
        DIGIT_CHARS[crypto.randomInt(DIGIT_CHARS.length)],
        SYMBOL_CHARS[crypto.randomInt(SYMBOL_CHARS.length)],
    ];
    for (let i = chars.length; i < safeLen; i++) {
        chars.push(ALL_CHARS[crypto.randomInt(ALL_CHARS.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join('');
}

export function createAdminResetPasswordHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const generatePasswordFn = deps.generatePassword || generateTemporaryPassword;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const { sellerId } = parseJsonBody(req);
            if (!sellerId) {
                return res.status(400).json({ error: 'Identifiant du vendeur manquant.' });
            }

            // 1. Validation stricte SuperAdmin
            const authRes = await requireAuthenticatedUser(req, {
                createClientFn,
                allowedRoles: ['superadmin'],
                forbiddenMessage: 'Accès refusé. Privilèges Super Administrateur requis.',
            });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            // 2. Exiger le client service_role (fail-fast / fail-closed)
            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const adminClient = serviceRes.client;

            // 3. Vérification fail-closed de la cible via service_role (immunité mutuelle SuperAdmin)
            const { data: targetProfile, error: targetErr } = await adminClient
                .from('profiles')
                .select('id, role')
                .eq('id', sellerId)
                .maybeSingle();

            if (targetErr || !targetProfile) {
                return res.status(404).json({ error: 'Compte cible introuvable.' });
            }

            if (targetProfile.role === 'superadmin') {
                return res.status(403).json({
                    error: "Action non autorisée : Le mot de passe d'un compte SuperAdmin ne peut pas être réinitialisé via cette interface.",
                });
            }

            // 4. Génération d'un mot de passe temporaire aléatoire unique (12+ car.)
            const temporaryPassword = generatePasswordFn();

            const { error: authError } = await adminClient.auth.admin.updateUserById(sellerId, {
                password: temporaryPassword,
            });
            if (authError) {
                return res.status(500).json({ error: `Erreur Supabase Auth: ${authError.message}` });
            }

            const { error: profError } = await adminClient
                .from('profiles')
                .update({ must_change_password: true })
                .eq('id', sellerId);
            if (profError) {
                console.warn('[AdminResetPassword] Avertissement profil:', profError.message);
            }

            try {
                await adminClient.from('audit_logs').insert({
                    user_id: authRes.userId,
                    action: 'ADMIN_RESET_SELLER_PASSWORD',
                    entity_type: 'profiles',
                    entity_id: String(sellerId),
                    details: {
                        target_role: targetProfile.role,
                        via: 'api_admin_reset_password_random_temp',
                    },
                });
            } catch {}

            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).json({
                success: true,
                message: 'Mot de passe temporaire unique généré avec succès.',
                sellerId,
                temporaryPassword,
            });
        } catch (err) {
            console.error('[AdminResetPassword] Exception:', err);
            return res.status(500).json({ error: err.message || 'Erreur interne du serveur.' });
        }
    };
}

export default createAdminResetPasswordHandler();
