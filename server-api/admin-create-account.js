/**
 * API Serverless Endpoint : /api/admin-create-account
 * Permet à un SuperAdmin authentifié de créer un compte étudiant (acheteur ou vendeur).
 *
 * SÉCURITÉ :
 * - Requiert un jeton Bearer valide d'un compte 'superadmin'.
 * - Fail-closed : exige SUPABASE_SERVICE_ROLE_KEY (zéro secret en dur).
 * - Interdit formellement la création d'un compte 'superadmin' depuis le web.
 * - Valide email (@univ-thies.sn), téléphone sénégalais (9 chiffres) et mot de passe robuste.
 * - Journalise dans audit_logs sans jamais consigner de mot de passe.
 */

import { createClient } from '@supabase/supabase-js';
import {
    createServiceRoleClient,
    parseJsonBody,
    requireAuthenticatedUser,
} from './_lib/supabase-auth.js';
import { generateTemporaryPassword } from './admin-reset-password.js';

const ALLOWED_CREATE_ROLES = new Set(['acheteur', 'vendeur', 'amicale']);

function isValidUidtEmail(email) {
    return /^[^\s@]+@univ-thies\.sn$/i.test(String(email || '').trim());
}

function isValidSenegalPhone(phone) {
    const digits = String(phone || '').replace(/[^0-9]/g, '');
    const local9 = digits.startsWith('221') && digits.length === 12 ? digits.slice(3) : digits;
    return /^(77|78|76|70|75)\d{7}$/.test(local9);
}

function isStrongPassword(password) {
    return (
        typeof password === 'string' &&
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /\d/.test(password)
    );
}

export function createAdminCreateAccountHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const generatePasswordFn = deps.generatePassword || generateTemporaryPassword;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            // 1. Validation stricte SuperAdmin
            const authRes = await requireAuthenticatedUser(req, {
                createClientFn,
                allowedRoles: ['superadmin'],
                forbiddenMessage: 'Accès refusé. Privilèges Super Administrateur requis.',
            });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            // 2. Lecture & validation des champs
            const body = parseJsonBody(req);
            const cleanEmail = String(body.email || '').trim().toLowerCase();
            const cleanPrenom = String(body.prenom || '').trim();
            const cleanNom = String(body.nom || '').trim();
            const cleanPhone = String(body.telephone || '').trim();
            const cleanRole = String(body.role || 'acheteur').trim().toLowerCase();
            const cleanPavillon = String(body.pavillon || '').trim();
            const cleanChambre = String(body.chambre || '').trim();
            const cleanShopName = String(body.shopName || '').trim();
            const cleanShopCategory = String(body.shopCategory || 'autres').trim() || 'autres';
            const cleanPartnerId = typeof body.partnerId === 'string' ? body.partnerId.trim() : '';
            const rawPassword = typeof body.password === 'string' ? body.password : '';

            if (cleanRole === 'superadmin') {
                return res.status(403).json({
                    error: 'Action interdite : la nomination au rôle SuperAdmin se fait exclusivement via le SQL Editor de Supabase.',
                });
            }

            if (!ALLOWED_CREATE_ROLES.has(cleanRole)) {
                return res.status(400).json({ error: 'Rôle invalide. Choisissez "acheteur", "vendeur" ou "amicale".' });
            }

            if (!cleanPrenom || !cleanNom || !cleanEmail || !cleanPhone) {
                return res.status(400).json({ error: 'Prénom, nom, email et téléphone sont obligatoires.' });
            }

            if (!isValidUidtEmail(cleanEmail)) {
                return res.status(400).json({ error: "L'email doit obligatoirement se terminer par @univ-thies.sn." });
            }

            if (!isValidSenegalPhone(cleanPhone)) {
                return res.status(400).json({ error: 'Numéro de téléphone sénégalais invalide (9 chiffres : 77, 78, 76, 70 ou 75).' });
            }

            if (cleanRole === 'vendeur' && !cleanShopName) {
                return res.status(400).json({ error: 'Le nom de la boutique est obligatoire pour un compte vendeur.' });
            }

            if (cleanRole === 'amicale' && !cleanPartnerId) {
                return res.status(400).json({ error: 'Veuillez sélectionner la fiche Amicale associée.' });
            }

            const useGeneratedPassword = rawPassword.trim().length === 0;
            if (!useGeneratedPassword && !isStrongPassword(rawPassword)) {
                return res.status(400).json({
                    error: 'Le mot de passe doit contenir au moins 8 caractères, 1 majuscule, 1 minuscule et 1 chiffre.',
                });
            }

            const finalPassword = useGeneratedPassword ? generatePasswordFn(12) : rawPassword;

            // 3. Client service_role (fail-closed)
            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const adminClient = serviceRes.client;

            // 4. Création de l'utilisateur Auth (email déjà confirmé par l'admin)
            const { data: createdAuth, error: createAuthErr } = await adminClient.auth.admin.createUser({
                email: cleanEmail,
                password: finalPassword,
                email_confirm: true,
                user_metadata: {
                    prenom: cleanPrenom,
                    nom: cleanNom,
                    telephone: cleanPhone,
                    pavillon: cleanPavillon,
                    chambre: cleanChambre,
                    role: cleanRole,
                    ...(cleanRole === 'vendeur'
                        ? { shop_name: cleanShopName, shop_category: cleanShopCategory }
                        : {}),
                    ...(cleanRole === 'amicale' ? { partner_id: cleanPartnerId } : {}),
                },
            });

            if (createAuthErr || !createdAuth?.user?.id) {
                const msg = createAuthErr?.message || '';
                if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('exists')) {
                    return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse email.' });
                }
                return res.status(500).json({ error: 'Impossible de créer le compte utilisateur.' });
            }

            const newUserId = createdAuth.user.id;

            // 5. Synchronisation explicite du profil
            const profilePayload = {
                id: newUserId,
                prenom: cleanPrenom,
                nom: cleanNom,
                telephone: cleanPhone,
                email: cleanEmail,
                pavillon: cleanPavillon,
                chambre: cleanChambre,
                role: cleanRole,
                is_open: cleanRole === 'vendeur',
                is_suspended: false,
                must_change_password: useGeneratedPassword,
                ...(cleanRole === 'vendeur'
                    ? {
                          shop_name: cleanShopName,
                          shop_category: cleanShopCategory,
                          subscription_plan: 'decouverte',
                          pack_actuel: 'decouverte',
                          max_products: 15,
                      }
                    : {}),
                ...(cleanRole === 'amicale' ? { partner_id: cleanPartnerId } : {}),
            };

            const { data: savedProfile, error: profErr } = await adminClient
                .from('profiles')
                .upsert(profilePayload, { onConflict: 'id' })
                .select()
                .single();

            if (profErr) {
                return res.status(500).json({ error: 'Compte Auth créé mais échec de création du profil.' });
            }

            // 6. Journalisation d'audit sans aucun secret
            try {
                await adminClient.from('audit_logs').insert({
                    user_id: authRes.user.id,
                    action: 'ADMIN_CREATE_ACCOUNT',
                    entity_type: 'profiles',
                    entity_id: newUserId,
                    details: {
                        role: cleanRole,
                        email: cleanEmail,
                        generated_temp_password: useGeneratedPassword,
                        ...(cleanRole === 'amicale' ? { partner_id: cleanPartnerId } : {}),
                    },
                });
            } catch {}

            return res.status(201).json({
                success: true,
                profile: savedProfile,
                temporaryPassword: useGeneratedPassword ? finalPassword : null,
            });
        } catch (err) {
            console.error('[AdminCreateAccount] Erreur:', err);
            return res.status(500).json({ error: 'Erreur interne lors de la création du compte.' });
        }
    };
}

export default createAdminCreateAccountHandler();
