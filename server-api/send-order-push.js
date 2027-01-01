/**
 * Endpoint Serverless : /api/send-order-push
 * Envoie une notification Web Push native aux téléphones des vendeurs
 * même lorsqu'ils sont verrouillés ou avec le navigateur fermé.
 * SÉCURITÉ : Vérifie obligatoirement en base (via SUPABASE_SERVICE_ROLE_KEY)
 * que la commande référencée existe réellement pour ce vendeur avant d'envoyer.
 */

import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';
import { createServiceRoleClient, parseJsonBody } from './_lib/supabase-auth.js';

const DEFAULT_PUBLIC_VAPID = 'BHqBPmVryy2hCYhoRicHjMK-mKP7d211SBwUOVaVxnXBU52ljxIAPCNGuw9fMJjqqC9O_iaBvhNgpoyALrci3w4';
const MAX_ORDER_PUSH_AGE_MS = 60 * 60 * 1000; // 1 heure max après création
const ORDER_PUSH_DEDUP_TTL_MS = 5 * 60 * 1000; // Anti-rejeu 5 min par commande
const recentOrderPushMap = new Map();

function ensureVapidConfigured(webpushLib = webpush) {
    const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || DEFAULT_PUBLIC_VAPID;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:assistance@campusmarket-uidt.com';

    if (!publicKey || !privateKey) {
        return false;
    }
    try {
        webpushLib.setVapidDetails(subject, publicKey, privateKey);
        return true;
    } catch (e) {
        console.error('[PushAPI] Erreur configuration VAPID:', e);
        return false;
    }
}

export function createSendOrderPushHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const sendNotificationFn =
        deps.sendNotification || ((config, payload, opts) => webpush.sendNotification(config, payload, opts));
    const ensureVapid = deps.ensureVapid || (() => ensureVapidConfigured(webpush));
    const dedupMap = deps.dedupMap || recentOrderPushMap;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const { sellerId, orderReference } = parseJsonBody(req);

            if (!sellerId || !orderReference) {
                return res.status(400).json({
                    error: 'sellerId et orderReference sont requis pour notifier le marchand.',
                });
            }

            if (!ensureVapid()) {
                console.error('[PushAPI] Variables d’environnement VAPID_PUBLIC_KEY ou VAPID_PRIVATE_KEY manquantes.');
                return res.status(500).json({
                    error: 'Configuration Push serveur incomplète : VAPID_PUBLIC_KEY ou VAPID_PRIVATE_KEY non configuré.',
                });
            }

            const dedupKey = `${String(sellerId).trim()}:${String(orderReference).trim()}`;
            const lastSentAt = dedupMap.get(dedupKey);
            if (lastSentAt && Date.now() - lastSentAt < ORDER_PUSH_DEDUP_TTL_MS) {
                return res.status(200).json({
                    success: true,
                    deduplicated: true,
                    sentCount: 0,
                    message: 'Notification déjà envoyée récemment pour cette commande.',
                });
            }

            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                console.error('[PushAPI] SUPABASE_SERVICE_ROLE_KEY manquante.');
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const supabase = serviceRes.client;

            // 1. Preuve de commande réelle côté serveur (anti-spam / anti-usurpation)
            let { data: orderRows, error: orderErr } = await supabase
                .from('orders')
                .select('id, price, buyer_name, delivery_address, status, created_at')
                .eq('reference', String(orderReference).trim())
                .eq('seller_id', String(sellerId).trim());

            if (orderErr) {
                const fallbackOrderRes = await supabase
                    .from('orders')
                    .select('id, price, status, created_at')
                    .eq('reference', String(orderReference).trim())
                    .eq('seller_id', String(sellerId).trim());
                orderRows = fallbackOrderRes.data;
                orderErr = fallbackOrderRes.error;
            }

            if (orderErr || !Array.isArray(orderRows) || orderRows.length === 0) {
                if (orderErr) {
                    console.warn('[PushAPI] Erreur requête preuve commande:', orderErr.message);
                }
                return res.status(403).json({
                    error: 'Commande introuvable pour ce marchand. Notification refusée.',
                });
            }

            const firstOrder = orderRows[0];
            if (firstOrder.status === 'cancelled') {
                return res.status(400).json({ error: 'Notification ignorée pour une commande annulée.' });
            }

            if (firstOrder.created_at) {
                const ageMs = Date.now() - new Date(firstOrder.created_at).getTime();
                if (!Number.isNaN(ageMs) && ageMs > MAX_ORDER_PUSH_AGE_MS) {
                    return res.status(403).json({
                        error: 'Délai de notification dépassé pour cette commande.',
                    });
                }
            }

            // 2. Récupérer les abonnements push enregistrés pour ce marchand
            const [resSellerSubs, resGlobalSubs] = await Promise.all([
                supabase
                    .from('seller_push_subscriptions')
                    .select('id, endpoint, p256dh, auth')
                    .eq('seller_id', sellerId),
                supabase
                    .from('push_subscriptions')
                    .select('id, endpoint, p256dh, auth')
                    .eq('user_id', sellerId),
            ]);

            const sellerSubsList = resSellerSubs.data || [];
            const globalSubsList = resGlobalSubs.data || [];

            // Déduplication stricte par endpoint
            const endpointsSeen = new Set();
            const subs = [];

            for (const s of [...sellerSubsList, ...globalSubsList]) {
                if (s && s.endpoint && s.p256dh && s.auth && !endpointsSeen.has(s.endpoint)) {
                    endpointsSeen.add(s.endpoint);
                    subs.push(s);
                }
            }

            if (subs.length === 0) {
                return res.status(200).json({
                    success: true,
                    sentCount: 0,
                    message: 'Aucun appareil enregistré en veille pour ce marchand.',
                });
            }

            // Valeurs certifiées issues de la base de données
            const verifiedTotal = orderRows.reduce((sum, r) => sum + (Number(r.price) || 0), 0);
            const buyer =
                (firstOrder.buyer_name || '').trim() ||
                `${firstOrder.client_prenom || ''} ${firstOrder.client_nom || ''}`.trim() ||
                'Un étudiant';
            const priceStr = verifiedTotal > 0 ? `${verifiedTotal.toLocaleString('fr-FR')} FCFA` : '';
            const loc =
                (firstOrder.delivery_address || '').trim() ||
                [firstOrder.pavillon, firstOrder.chambre].filter(Boolean).join(' - ') ||
                'Campus UIDT';

            const payload = JSON.stringify({
                title: '🛍️ Nouvelle commande - Campus Market',
                body: `Commande de ${buyer}${priceStr ? ` (${priceStr})` : ''} au ${loc}`,
                icon: '/assets/logo-192x192.png',
                badge: '/assets/logo-192x192.png',
                url: '/#seller',
                reference: orderReference,
                timestamp: Date.now(),
            });

            const staleSellerSubIds = [];
            const staleGlobalSubIds = [];
            let successCount = 0;

            await Promise.all(
                subs.map(async (sub) => {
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
                        console.warn('[PushAPI] Échec envoi push:', sub.endpoint, err?.statusCode, err?.body || err?.message);
                        if (err.statusCode === 404 || err.statusCode === 410) {
                            staleSellerSubIds.push(sub.id);
                            staleGlobalSubIds.push(sub.id);
                        }
                    }
                })
            );

            if (staleSellerSubIds.length > 0) {
                await Promise.allSettled([
                    supabase.from('seller_push_subscriptions').delete().in('id', staleSellerSubIds),
                    supabase.from('push_subscriptions').delete().in('id', staleGlobalSubIds),
                ]);
            }

            if (dedupMap.size >= 500) {
                dedupMap.clear();
            }
            dedupMap.set(dedupKey, Date.now());

            return res.status(200).json({
                success: true,
                totalDevices: subs.length,
                sentCount: successCount,
                cleanedStaleCount: staleSellerSubIds.length,
            });
        } catch (err) {
            console.error('[PushAPI] Erreur globale:', err);
            return res.status(500).json({ error: err.message || 'Erreur serveur lors de l’envoi push.' });
        }
    };
}

export default createSendOrderPushHandler();
