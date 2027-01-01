/**
 * API Serverless Endpoint : /api/admin-broadcast-push
 * Permet au SuperAdmin de diffuser une notification Web Push native.
 * SÉCURITÉ :
 * - Requiert un jeton Bearer appartenant à un utilisateur 'superadmin'.
 * - Exige SUPABASE_SERVICE_ROLE_KEY pour lire les abonnements sans ouvrir RLS.
 * - Restreint l'URL cible aux routes internes ('/...') ou à campusmarket-uidt.com.
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import {
    createServiceRoleClient,
    parseJsonBody,
    requireAuthenticatedUser,
} from './_lib/supabase-auth.js';

// Référence publishable pour compatibilité vérification auth client JWT
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_QiS6HTBjjJo423rgUxdQ5A_A5NySDl7';

function ensureVapidConfigured(webpushLib = webpush) {
    const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || 'BHqBPmVryy2hCYhoRicHjMK-mKP7d211SBwUOVaVxnXBU52ljxIAPCNGuw9fMJjqqC9O_iaBvhNgpoyALrci3w4';
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:assistance@campusmarket-uidt.com';

    if (!publicKey || !privateKey) {
        return false;
    }
    try {
        webpushLib.setVapidDetails(subject, publicKey, privateKey);
        return true;
    } catch (e) {
        console.error('[BroadcastPushAPI] Erreur configuration VAPID:', e);
        return false;
    }
}

export function sanitizeBroadcastUrl(rawUrl) {
    let clean = String(rawUrl || '/').trim();
    if (!clean) return '/';
    if (clean.startsWith('#')) {
        clean = `/${clean}`;
    }
    if (clean.startsWith('/') && !clean.startsWith('//')) {
        return clean;
    }
    try {
        const parsed = new URL(clean);
        if (
            parsed.protocol === 'https:' &&
            (parsed.hostname === 'campusmarket-uidt.com' || parsed.hostname.endsWith('.campusmarket-uidt.com'))
        ) {
            return parsed.href;
        }
    } catch {
        // URL invalide
    }
    return null;
}

export function createAdminBroadcastPushHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const sendNotificationFn =
        deps.sendNotification || ((config, payload, opts) => webpush.sendNotification(config, payload, opts));
    const ensureVapid = deps.ensureVapid || (() => ensureVapidConfigured(webpush));

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const parsedBody = parseJsonBody(req);
            const { action, title, body: messageBody, url = '/', targetAudience = 'all' } = parsedBody;

            // 1. Contrôle stricte SuperAdmin (avant toute lecture ou diffusion)
            const authRes = await requireAuthenticatedUser(req, {
                createClientFn,
                allowedRoles: ['superadmin'],
                forbiddenMessage: 'Accès refusé. Privilèges Super Administrateur requis.',
            });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            // 2. Client serveur privilégié fail-fast (zéro fallback ANON_KEY)
            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const supabaseAdmin = serviceRes.client;
            void SUPABASE_ANON_KEY;

            // 2.b. Mode lecture sécurisée de l'historique push_broadcasts (contourne les blocages RLS client)
            if (action === 'list') {
                const { data: listData, error: listError } = await supabaseAdmin
                    .from('push_broadcasts')
                    .select('*')
                    .order('created_at', { ascending: false })
                    .limit(30);

                if (listError) {
                    console.error('[BroadcastPushAPI] Erreur lecture push_broadcasts:', listError.message);
                    return res.status(500).json({ error: listError.message || 'Impossible de lire push_broadcasts.' });
                }

                return res.status(200).json({
                    success: true,
                    broadcasts: Array.isArray(listData) ? listData : [],
                });
            }

            const cleanTitle = (title || '').trim();
            const cleanMessage = (messageBody || '').trim();
            const cleanUrl = sanitizeBroadcastUrl(url);
            const audience = ['all', 'sellers', 'buyers'].includes(targetAudience) ? targetAudience : 'all';

            if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 80) {
                return res.status(400).json({ error: 'Le titre est obligatoire (entre 3 et 80 caractères).' });
            }

            if (!cleanMessage || cleanMessage.length < 5 || cleanMessage.length > 250) {
                return res.status(400).json({ error: 'Le corps du message est obligatoire (entre 5 et 250 caractères).' });
            }

            if (!cleanUrl) {
                return res.status(400).json({
                    error: 'URL de redirection non autorisée (utilisez un chemin interne / ou campusmarket-uidt.com).',
                });
            }

            // 3. Vérification de la configuration VAPID
            if (!ensureVapid()) {
                console.error('[BroadcastPushAPI] Configuration VAPID incomplète : VAPID_PRIVATE_KEY non configurée.');
                return res.status(500).json({
                    error: 'Configuration Push serveur incomplète : VAPID_PRIVATE_KEY non renseignée dans les variables d’environnement.',
                });
            }

            // 4. Récupération & Déduplication des abonnements
            const subscriptionsMap = new Map();

            try {
                let query = supabaseAdmin.from('push_subscriptions').select('id, endpoint, p256dh, auth, role');
                if (audience === 'sellers') {
                    query = query.eq('role', 'vendeur');
                } else if (audience === 'buyers') {
                    query = query.in('role', ['acheteur', 'visitor']);
                }

                const { data: globalSubs, error: globalErr } = await query;
                if (!globalErr && Array.isArray(globalSubs)) {
                    for (const sub of globalSubs) {
                        if (sub.endpoint && sub.p256dh && sub.auth) {
                            subscriptionsMap.set(sub.endpoint, {
                                ...sub,
                                sourceTable: 'push_subscriptions',
                            });
                        }
                    }
                }
            } catch (e) {
                console.warn('[BroadcastPushAPI] Erreur lecture push_subscriptions:', e.message);
            }

            if (audience === 'all' || audience === 'sellers') {
                try {
                    const { data: sellerSubs, error: sellerErr } = await supabaseAdmin
                        .from('seller_push_subscriptions')
                        .select('id, endpoint, p256dh, auth');

                    if (!sellerErr && Array.isArray(sellerSubs)) {
                        for (const sub of sellerSubs) {
                            if (sub.endpoint && sub.p256dh && sub.auth && !subscriptionsMap.has(sub.endpoint)) {
                                subscriptionsMap.set(sub.endpoint, {
                                    ...sub,
                                    role: 'vendeur',
                                    sourceTable: 'seller_push_subscriptions',
                                });
                            }
                        }
                    }
                } catch (e) {
                    console.warn('[BroadcastPushAPI] Erreur lecture seller_push_subscriptions:', e.message);
                }
            }

            const activeSubscriptions = Array.from(subscriptionsMap.values());
            let successCount = 0;
            let failureCount = 0;
            const staleEndpointsToDelete = [];

            if (activeSubscriptions.length > 0) {
                const payload = JSON.stringify({
                    title: cleanTitle,
                    body: cleanMessage,
                    icon: '/assets/logo-192x192.png',
                    badge: '/assets/logo-192x192.png',
                    url: cleanUrl,
                    tag: `broadcast-${Date.now()}`,
                    timestamp: Date.now(),
                });

                const PUSH_BATCH_SIZE = 30;
                for (let i = 0; i < activeSubscriptions.length; i += PUSH_BATCH_SIZE) {
                    const batch = activeSubscriptions.slice(i, i + PUSH_BATCH_SIZE);
                    await Promise.allSettled(
                        batch.map(async (sub) => {
                            const pushConfig = {
                                endpoint: sub.endpoint,
                                keys: { p256dh: sub.p256dh, auth: sub.auth },
                            };
                            try {
                                await sendNotificationFn(pushConfig, payload, {
                                    TTL: 60 * 60 * 24,
                                    urgency: 'high',
                                });
                                successCount++;
                            } catch (err) {
                                failureCount++;
                                if (err.statusCode === 404 || err.statusCode === 410) {
                                    staleEndpointsToDelete.push({ id: sub.id, sourceTable: sub.sourceTable });
                                }
                            }
                        })
                    );
                }

                if (staleEndpointsToDelete.length > 0) {
                    const globalIds = staleEndpointsToDelete.filter((s) => s.sourceTable === 'push_subscriptions').map((s) => s.id);
                    const sellerIds = staleEndpointsToDelete.filter((s) => s.sourceTable === 'seller_push_subscriptions').map((s) => s.id);

                    if (globalIds.length > 0) {
                        try {
                            await supabaseAdmin.from('push_subscriptions').delete().in('id', globalIds);
                        } catch {}
                    }
                    if (sellerIds.length > 0) {
                        try {
                            await supabaseAdmin.from('seller_push_subscriptions').delete().in('id', sellerIds);
                        } catch {}
                    }
                }
            }

            let savedBroadcast = null;
            let historyError = null;
            try {
                const { data: bData, error: bError } = await supabaseAdmin.from('push_broadcasts').insert({
                        admin_id: authRes.userId,
                        title: cleanTitle,
                        body: cleanMessage,
                        url: cleanUrl,
                        target_audience: audience,
                        sent_count: successCount,
                        failure_count: failureCount,
                        cleaned_stale_count: staleEndpointsToDelete.length,
                    })
                    .select();

                if (bError) {
                    historyError = bError.message || 'Erreur insertion push_broadcasts';
                    console.error('[BroadcastPushAPI] Erreur insertion push_broadcasts:', historyError);
                } else if (Array.isArray(bData) && bData.length > 0) {
                    savedBroadcast = bData[0];
                }
            } catch (histErr) {
                historyError = histErr.message || 'Exception insertion push_broadcasts';
                console.error('[BroadcastPushAPI] Exception push_broadcasts:', historyError);
            }

            try {
                await supabaseAdmin.from('audit_logs').insert({
                    user_id: authRes.userId,
                    action: 'ADMIN_PUSH_BROADCAST',
                    entity_type: 'push_broadcasts',
                    entity_id: String(savedBroadcast?.id || 'broadcast'),
                    details: {
                        audience,
                        total_devices: activeSubscriptions.length,
                        sent_count: successCount,
                        failure_count: failureCount,
                        cleaned_stale_count: staleEndpointsToDelete.length,
                    },
                });
            } catch {
                // Journalisation non bloquante
            }

            const message =
                activeSubscriptions.length === 0
                    ? (savedBroadcast
                        ? "Alerte enregistrée dans l'historique (aucun appareil actif actuellement sur ce segment)."
                        : "Aucun appareil actif actuellement sur ce segment.")
                    : undefined;

            return res.status(200).json({
                success: true,
                broadcast: savedBroadcast,
                historyError,
                totalDevices: activeSubscriptions.length,
                sentCount: successCount,
                failureCount: failureCount,
                cleanedStaleCount: staleEndpointsToDelete.length,
                audience,
                ...(message ? { message } : {}),
            });
        } catch (err) {
            console.error('[BroadcastPushAPI] Exception globale:', err);
            return res.status(500).json({ error: err.message || 'Erreur serveur interne lors de la diffusion push.' });
        }
    };
}

export default createAdminBroadcastPushHandler();
