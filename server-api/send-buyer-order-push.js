/**
 * Endpoint Serverless : /api/send-buyer-order-push
 * Notifie l'acheteur en Web Push natif lorsque le vendeur ou un SuperAdmin
 * fait évoluer le statut de sa commande (confirmée, en préparation, en livraison, livrée, annulée).
 *
 * SÉCURITÉ :
 * - Requiert un jeton Bearer Supabase valide (vendeur propriétaire de la commande ou superadmin).
 * - Utilise SUPABASE_SERVICE_ROLE_KEY et VAPID_PRIVATE_KEY exclusivement depuis process.env.
 * - Déduplication anti-spam par (orderId:status) pendant 5 min.
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import {
    createServiceRoleClient,
    parseJsonBody,
    requireAuthenticatedUser,
} from './_lib/supabase-auth.js';

const DEFAULT_PUBLIC_VAPID =
    'BHqBPmVryy2hCYhoRicHjMK-mKP7d211SBwUOVaVxnXBU52ljxIAPCNGuw9fMJjqqC9O_iaBvhNgpoyALrci3w4';
const DEDUP_TTL_MS = 5 * 60 * 1000;
const recentBuyerPushMap = new Map();

const STATUS_MESSAGES = {
    confirmed: {
        title: '✅ Commande confirmée',
        body: (ref) => `Le vendeur a confirmé votre commande ${ref}.`,
    },
    processing: {
        title: '📦 Commande en préparation',
        body: (ref) => `Votre commande ${ref} est en cours de préparation.`,
    },
    shipped: {
        title: '🛵 Commande en livraison',
        body: (ref) => `Votre commande ${ref} est en route vers votre pavillon.`,
    },
    delivered: {
        title: '🎉 Commande livrée',
        body: (ref) => `Merci ! Votre commande ${ref} est livrée. Pensez à laisser un avis.`,
    },
    cancelled: {
        title: '❌ Commande annulée',
        body: (ref) => `Votre commande ${ref} a été annulée. Contactez le vendeur si besoin.`,
    },
};

function ensureVapidConfigured(webpushLib = webpush) {
    const publicKey =
        process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || DEFAULT_PUBLIC_VAPID;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:assistance@campusmarket-uidt.com';

    if (!publicKey || !privateKey) return false;
    try {
        webpushLib.setVapidDetails(subject, publicKey, privateKey);
        return true;
    } catch (e) {
        console.error('[BuyerPushAPI] Erreur configuration VAPID:', e);
        return false;
    }
}

export function createSendBuyerOrderPushHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const sendNotificationFn =
        deps.sendNotification || ((config, payload, opts) => webpush.sendNotification(config, payload, opts));
    const ensureVapid = deps.ensureVapid || (() => ensureVapidConfigured(webpush));
    const dedupMap = deps.dedupMap || recentBuyerPushMap;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const authRes = await requireAuthenticatedUser(req, {
                createClientFn,
            });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            const { orderId } = parseJsonBody(req);
            if (!orderId) {
                return res.status(400).json({ error: 'orderId requis.' });
            }

            if (!ensureVapid()) {
                return res.status(500).json({
                    error: 'Configuration Push serveur incomplète (VAPID_PRIVATE_KEY manquant).',
                });
            }

            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const supabase = serviceRes.client;

            const { data: order, error: orderErr } = await supabase
                .from('orders')
                .select('id, reference, status, seller_id, buyer_id')
                .eq('id', String(orderId).trim())
                .maybeSingle();

            if (orderErr || !order) {
                return res.status(404).json({ error: 'Commande introuvable.' });
            }

            const isOwnerSeller = authRes.user?.id && order.seller_id === authRes.user.id;
            const isAdmin = authRes.role === 'superadmin';
            if (!isOwnerSeller && !isAdmin) {
                return res.status(403).json({
                    error: 'Accès refusé. Seul le vendeur concerné ou un SuperAdmin peut notifier cet acheteur.',
                });
            }

            if (!order.buyer_id) {
                return res.status(200).json({
                    success: true,
                    sentCount: 0,
                    message: 'Aucun compte acheteur rattaché à cette commande.',
                });
            }

            const statusKey = String(order.status || '').toLowerCase();
            const template = STATUS_MESSAGES[statusKey];
            if (!template) {
                return res.status(200).json({
                    success: true,
                    sentCount: 0,
                    message: 'Aucune notification prévue pour ce statut.',
                });
            }

            const dedupKey = `${order.id}:${statusKey}`;
            const lastSentAt = dedupMap.get(dedupKey);
            if (lastSentAt && Date.now() - lastSentAt < DEDUP_TTL_MS) {
                return res.status(200).json({
                    success: true,
                    deduplicated: true,
                    sentCount: 0,
                });
            }

            const { data: subsData } = await supabase
                .from('push_subscriptions')
                .select('id, endpoint, p256dh, auth')
                .eq('user_id', order.buyer_id);

            const seen = new Set();
            const subs = (subsData || []).filter((s) => {
                if (!s?.endpoint || !s?.p256dh || !s?.auth || seen.has(s.endpoint)) return false;
                seen.add(s.endpoint);
                return true;
            });

            if (subs.length === 0) {
                return res.status(200).json({
                    success: true,
                    sentCount: 0,
                    message: 'Aucun appareil acheteur abonné aux notifications.',
                });
            }

            const ref = order.reference || `#${String(order.id).slice(0, 8)}`;
            const payload = JSON.stringify({
                title: template.title,
                body: template.body(ref),
                icon: '/assets/logo-192x192.png',
                badge: '/assets/logo-192x192.png',
                url: '/orders',
                reference: ref,
                timestamp: Date.now(),
            });

            const staleIds = [];
            let sentCount = 0;

            await Promise.all(
                subs.map(async (sub) => {
                    try {
                        await sendNotificationFn(
                            {
                                endpoint: sub.endpoint,
                                keys: { p256dh: sub.p256dh, auth: sub.auth },
                            },
                            payload,
                            { TTL: 60 * 60 * 12, urgency: 'high' },
                        );
                        sentCount++;
                    } catch (err) {
                        if (err?.statusCode === 404 || err?.statusCode === 410) {
                            staleIds.push(sub.id);
                        }
                    }
                }),
            );

            if (staleIds.length > 0) {
                await supabase.from('push_subscriptions').delete().in('id', staleIds);
            }

            if (dedupMap.size >= 500) dedupMap.clear();
            dedupMap.set(dedupKey, Date.now());

            return res.status(200).json({
                success: true,
                totalDevices: subs.length,
                sentCount,
                cleanedStaleCount: staleIds.length,
            });
        } catch (err) {
            console.error('[BuyerPushAPI] Erreur:', err);
            return res.status(500).json({ error: err.message || 'Erreur serveur push acheteur.' });
        }
    };
}

export default createSendBuyerOrderPushHandler();
