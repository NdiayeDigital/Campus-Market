/**
 * API Serverless Endpoint : /api/admin-reset-password
 * Réinitialise le mot de passe d'un vendeur au mot de passe temporaire 'campus1234!'
 * et active le drapeau de changement obligatoire de mot de passe.
 *
 * SÉCURITÉ :
 * - Requiert un jeton Bearer valide d'un compte 'superadmin'.
 * - Vérifie la cible côté serveur via service_role en mode fail-closed (immunité mutuelle).
 * - Journalise l'opération dans audit_logs (FR-15).
 */

import { createClient } from '@supabase/supabase-js';
import {
    createServiceRoleClient,
    getSupabaseEnv,
    parseJsonBody,
    requireAuthenticatedUser,
} from './_lib/supabase-auth.js';

export function createAdminResetPasswordHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;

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

            const serviceRes = createServiceRoleClient(createClientFn);
            if (serviceRes.ok) {
                const adminClient = serviceRes.client;

                // 2. Vérification fail-closed de la cible via service_role (immunité mutuelle SuperAdmin)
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

                const { error: authError } = await adminClient.auth.admin.updateUserById(sellerId, {
                    password: 'campus1234!',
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
                            via: 'api_admin_reset_password',
                        },
                    });
                } catch {}

                return res.status(200).json({
                    success: true,
                    message: 'Mot de passe réinitialisé avec succès à campus1234!',
                    sellerId,
                });
            }

            // Repli RPC sécurisée si service_role absent (ex: environnement local sans clé serveur)
            const { supabaseUrl, anonKey } = getSupabaseEnv();
            const rpcClient = createClientFn(supabaseUrl, anonKey, {
                auth: { persistSession: false },
                global: { headers: { Authorization: `Bearer ${authRes.token}` } },
            });

            const { error: rpcError } = await rpcClient.rpc('admin_reset_seller_password', {
                target_user_id: sellerId,
            });
            if (rpcError) {
                return res.status(500).json({ error: rpcError.message });
            }

            return res.status(200).json({
                success: true,
                message: 'Mot de passe réinitialisé avec succès à campus1234!',
                sellerId,
            });
        } catch (err) {
            console.error('[AdminResetPassword] Exception:', err);
            return res.status(500).json({ error: err.message || 'Erreur interne du serveur.' });
        }
    };
}

export default createAdminResetPasswordHandler();
