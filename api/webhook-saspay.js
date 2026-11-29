/**
 * API Serverless Endpoint : /api/webhook-saspay
 * Reçoit les notifications asynchrones en temps réel de SasPay (Wave / Orange Money).
 * Valide cryptographiquement la signature HMAC SHA-256, garantit l'idempotence,
 * active automatiquement l'abonnement ou l'annonce dans Supabase, journalise dans audit_logs
 * et envoie une notification Web Push au vendeur (best-effort).
 */

import crypto from 'node:crypto';
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://fqulqgdjusfzhcjpvyay.supabase.co';

/**
 * Correspondances et alias commerciaux vers les clés techniques en base.
 * Clé technique 'starter' = Pack Pro (1 000 FCFA / 30 jours, ancien prix 1 500)
 * Clé technique 'pro'     = Pack Business (2 000 FCFA / 30 jours, ancien prix 2 500)
 */
const PLAN_ALIASES = {
    starter: 'starter',
    pro: 'starter',          // Alias commercial Pack Pro -> clé technique starter (1 000 F)
    business: 'pro',         // Alias commercial Pack Business -> clé technique pro (2 000 F)
    pack_pro: 'starter',
    pack_business: 'pro',
    pack_starter: 'starter',
};

function resolvePlanKey(rawPlan, amount) {
    if (amount !== undefined && amount !== null && !isNaN(Number(amount))) {
        const num = Number(amount);
        if (num >= 2000) return 'pro';      // Pack Business (2 000 FCFA, compatible ancien 2 500)
        if (num >= 1000) return 'starter';  // Pack Pro (1 000 FCFA, compatible ancien 1 500)
    }
    if (!rawPlan) return 'starter';
    const clean = String(rawPlan).trim().toLowerCase();
    if (clean === 'business' || clean === 'pack_business') return 'pro';
    if (clean === 'starter' || clean === 'pack_starter') return 'starter';
    if (clean === 'pro' || clean === 'pack_pro') return 'starter';
    return PLAN_ALIASES[clean] || 'starter';
}

const PLAN_QUOTAS = {
    starter: { maxProducts: 5, durationDays: 30, label: 'Pack Pro', defaultAmount: 1000 },
    pro: { maxProducts: 10, durationDays: 30, label: 'Pack Business', defaultAmount: 2000 },
    premium: { maxProducts: 20, durationDays: 30, label: 'Pack Premium', defaultAmount: 2000 },
};

/**
 * Vérifie cryptographiquement la signature HMAC SHA-256 de SasPay.
 */
function verifySaspaySignature({ rawBody, headers, webhookSecret, isProduction }) {
    const signature = headers['x-webhook-signature'] || headers['x-saspay-signature'];
    const timestamp = headers['x-webhook-timestamp'] || '';

    if (isProduction && !webhookSecret) {
        return {
            ok: false,
            status: 500,
            error: 'Configuration serveur incomplète : secret webhook manquant.',
        };
    }

    if (!webhookSecret) {
        return isProduction
            ? { ok: false, status: 401, error: 'Signature non vérifiable en production.' }
            : { ok: true };
    }

    if (!signature) {
        return { ok: false, status: 401, error: 'Signature de webhook requise (x-webhook-signature).' };
    }

    try {
        const bodyStr = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
        const toSign = timestamp ? `${timestamp}.${bodyStr}` : bodyStr;
        const expectedSignature = crypto
            .createHmac('sha256', webhookSecret)
            .update(toSign)
            .digest('hex');

        const sigBuf = Buffer.from(String(signature), 'utf8');
        const expBuf = Buffer.from(expectedSignature, 'utf8');

        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
            return { ok: false, status: 401, error: 'Signature de webhook invalide.' };
        }

        return { ok: true };
    } catch {
        return { ok: false, status: 401, error: 'Échec de validation de la signature.' };
    }
}

/**
 * Recherche un enregistrement existant dans seller_payments pour garantir l'idempotence.
 */
async function findExistingPayment(supabase, lookupIds) {
    for (const ref of lookupIds) {
        try {
            const { data } = await supabase
                .from('seller_payments')
                .select('id, status, metadata')
                .eq('provider_session_id', ref)
                .maybeSingle();
            if (data) return data;
        } catch {
            // Continuer la recherche sur la référence suivante
        }
    }
    return null;
}

/**
 * Met à jour une intention de paiement 'pending' ou insère une trace 'success'.
 */
async function recordSuccessPayment(supabase, existingPending, paymentRow) {
    try {
        if (existingPending?.id) {
            await supabase
                .from('seller_payments')
                .update({
                    amount: paymentRow.amount,
                    plan: paymentRow.plan,
                    operator: paymentRow.operator,
                    provider_payment_id: paymentRow.provider_payment_id,
                    status: 'success',
                    metadata: {
                        ...(existingPending.metadata || {}),
                        ...(paymentRow.metadata || {}),
                    },
                    updated_at: new Date().toISOString(),
                })
                .eq('id', existingPending.id);
        } else {
            await supabase.from('seller_payments').insert(paymentRow);
        }
    } catch (payErr) {
        console.warn('[SasPay Webhook] Note trace seller_payments :', payErr.message);
    }
}

/**
 * Enregistre une trace non bloquante dans audit_logs (FR-15).
 */
async function insertAuditLog(supabase, entry) {
    try {
        await supabase.from('audit_logs').insert(entry);
    } catch (logErr) {
        console.warn('[SasPay Webhook] Erreur journal audit :', logErr.message);
    }
}

/**
 * Envoie une notification Web Push au vendeur après validation (best-effort, non bloquant).
 */
async function notifySellerPush(supabase, sellerId, messagePayload, sendNotificationFn) {
    if (!sellerId) return 0;

    const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:assistance@campusmarket-uidt.com';

    if (!publicKey || !privateKey) {
        return 0;
    }

    try {
        webpush.setVapidDetails(subject, publicKey, privateKey);
    } catch {
        return 0;
    }

    try {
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

        const seen = new Set();
        const subs = [];
        for (const s of [...(resSellerSubs?.data || []), ...(resGlobalSubs?.data || [])]) {
            if (s && s.endpoint && s.p256dh && s.auth && !seen.has(s.endpoint)) {
                seen.add(s.endpoint);
                subs.push(s);
            }
        }

        if (subs.length === 0) return 0;

        const payloadStr = JSON.stringify({
            icon: '/assets/logo-192x192.png',
            badge: '/assets/logo-192x192.png',
            timestamp: Date.now(),
            ...messagePayload,
        });

        let sentCount = 0;
        const staleIds = [];

        await Promise.all(
            subs.map(async (sub) => {
                try {
                    await sendNotificationFn(
                        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                        payloadStr,
                        { TTL: 60 * 60 * 24, urgency: 'high' }
                    );
                    sentCount++;
                } catch (err) {
                    if (err?.statusCode === 404 || err?.statusCode === 410) {
                        staleIds.push(sub.id);
                    }
                }
            })
        );

        if (staleIds.length > 0) {
            await Promise.allSettled([
                supabase.from('seller_push_subscriptions').delete().in('id', staleIds),
                supabase.from('push_subscriptions').delete().in('id', staleIds),
            ]);
        }

        return sentCount;
    } catch (err) {
        console.warn('[SasPay Webhook] Notification push vendeur ignorée :', err.message);
        return 0;
    }
}

/**
 * Fabrique du handler webhook (permet l'injection de dépendances en tests unitaires).
 */
export function createWebhookHandler(deps = {}) {
    const createSupabaseClient =
        deps.createSupabaseClient ||
        ((url, key) => createClient(url, key, { auth: { persistSession: false } }));
    const sendNotificationFn =
        deps.sendNotification ||
        ((config, payload, opts) => webpush.sendNotification(config, payload, opts));

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const rawBody = req.body;
            let payload = rawBody;
            if (typeof rawBody === 'string') {
                try {
                    payload = JSON.parse(rawBody);
                } catch {
                    payload = {};
                }
            }

<<<<<<< HEAD
            if (targetAdId) {
                // 1. Vérifier si c'est une annonce étudiante (student_announcements) -> passe à 'a_valider' + 'paid' pour lancement carrousel par l'admin
                try {
                    const { data: studentAd } = await supabase
                        .from('student_announcements')
                        .select('id')
                        .eq('id', targetAdId)
                        .maybeSingle();

                    if (studentAd?.id) {
                        await supabase
                            .from('student_announcements')
                            .update({
                                status: 'a_valider',
                                payment_status: 'paid',
                                txn_ref: transactionId,
                                payment_operator: 'SasPay',
                                paid_at: nowIso,
                                updated_at: nowIso,
                            })
                            .eq('id', studentAd.id);
                    }
                } catch {}

                // 2. Compatibilité advertisements
                const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                const { error: adErr } = await supabase
                    .from('advertisements')
                    .update({
                        status: 'publiee',
                        validated_at: nowIso,
                        expires_at: expiresAt,
                        transaction_ref: transactionId,
                        rejection_reason: null,
                        updated_at: nowIso,
                    })
                    .eq('id', targetAdId);
=======
            // 1. Vérification cryptographique stricte de la signature HMAC SasPay
            const webhookSecret = process.env.SASPAY_WEBHOOK_SECRET || process.env.SASPAY_SECRET_KEY || '';
            const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
>>>>>>> 58e53bfdf4ca43737416e346ffc0e077e0cb3123

            const sigCheck = verifySaspaySignature({
                rawBody,
                headers: req.headers || {},
                webhookSecret,
                isProduction,
            });
            if (!sigCheck.ok) {
                console.warn(`[SasPay Webhook] Rejet (${sigCheck.status}) : ${sigCheck.error}`);
                return res.status(sigCheck.status).json({ error: sigCheck.error });
            }

            console.log('[SasPay Webhook] Notification reçue :', payload);

            const eventType = payload.event || payload.type || '';
            const transactionData = payload.data || payload.transaction || payload;
            const status = (transactionData.status || transactionData.state || '').toUpperCase();

            const isSuccess = eventType === 'transaction.success' || status === 'SUCCESS' || transactionData.paid === true;
            if (!isSuccess) {
                console.log(`[SasPay Webhook] Événement ignoré (statut non concluant) : ${eventType} / ${status}`);
                return res.status(200).json({ received: true, status: 'ignored' });
            }

            // 2. Extraction des informations vendeur / annonce
            const metadata = transactionData.metadata || payload.metadata || {};
            const isAdPayment =
                metadata.type === 'advertisement' ||
                metadata.type === 'annonce' ||
                metadata.plan === 'annonce' ||
                Boolean(metadata.ad_id || metadata.adId) ||
                Number(transactionData.amount) === 250;

            const sellerId = metadata.seller_id || metadata.sellerId || transactionData.customer_id;
            const adId = metadata.ad_id || metadata.adId;
            const rawPlan = metadata.plan || (isAdPayment ? 'annonce' : 'starter');
            const resolvedPlanKey = isAdPayment ? 'annonce' : resolvePlanKey(rawPlan, transactionData.amount);
            const validPlan = PLAN_QUOTAS[resolvedPlanKey] ? resolvedPlanKey : 'starter';
            const planConfig = PLAN_QUOTAS[validPlan];

            if (!sellerId && !adId) {
                console.warn('[SasPay Webhook] Aucun seller_id ni ad_id trouvé dans les métadonnées de transaction.');
                return res.status(200).json({ received: true, warning: 'missing_seller_id' });
            }

            // 3. Client Supabase serveur (fail-fast strict si SUPABASE_SERVICE_ROLE_KEY manquant)
            const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
            const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
            if (!serviceRoleKey) {
                console.error('[SasPay Webhook] Clé SUPABASE_SERVICE_ROLE_KEY manquante dans l\'environnement.');
                return res.status(500).json({ error: 'Configuration serveur incomplète (SUPABASE_SERVICE_ROLE_KEY manquant).' });
            }

            const supabase = createSupabaseClient(supabaseUrl, serviceRoleKey);
            const nowIso = new Date().toISOString();
            const sessionRef = transactionData.session_id || metadata.session_id || null;
            const transactionId = transactionData.id || transactionData.reference || sessionRef || `saspay_${Date.now()}`;
            const lookupIds = Array.from(new Set([transactionId, sessionRef].filter(Boolean)));

            // 4. Idempotence : éviter toute double activation si SasPay réessaie le webhook
            const existingPayment = await findExistingPayment(supabase, lookupIds);
            if (existingPayment?.status === 'success') {
                console.log(`[SasPay Webhook] Transaction ${transactionId} déjà traitée (idempotence).`);
                return res.status(200).json({
                    received: true,
                    success: true,
                    already_processed: true,
                    transactionId,
                });
            }

            // Cas A : Paiement d'une Annonce Campus (250 FCFA) -> Publication automatique immédiate
            if (isAdPayment) {
                let targetAdId = adId;
                if (!targetAdId && sellerId) {
                    const { data: pendingAd } = await supabase
                        .from('advertisements')
                        .select('id')
                        .eq('seller_id', sellerId)
                        .eq('status', 'paiement_en_attente')
                        .order('created_at', { ascending: false })
                        .limit(1)
                        .maybeSingle();
                    if (pendingAd) targetAdId = pendingAd.id;
                }

                if (targetAdId) {
                    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                    const { error: adErr } = await supabase
                        .from('advertisements')
                        .update({
                            status: 'publiee',
                            validated_at: nowIso,
                            expires_at: expiresAt,
                            transaction_ref: transactionId,
                            rejection_reason: null,
                            updated_at: nowIso,
                        })
                        .eq('id', targetAdId);

                    if (adErr) {
                        console.error('[SasPay Webhook] Erreur publication annonce :', adErr.message);
                    } else {
                        console.log(`[SasPay Webhook] 📢 Annonce ${targetAdId} activée et publiée automatiquement pour 7 jours.`);
                    }

                    await insertAuditLog(supabase, {
                        user_id: sellerId || null,
                        action: 'PUBLICATION_ANNONCE_SASPAY_AUTO',
                        entity_type: 'advertisements',
                        entity_id: String(targetAdId),
                        details: {
                            amount: 250,
                            provider: 'saspay',
                            transaction_id: transactionId,
                            auto_published: true,
                            expires_at: expiresAt,
                        },
                    });
                }

                await recordSuccessPayment(supabase, existingPayment, {
                    seller_id: sellerId,
                    amount: Number(transactionData.amount) || 250,
                    currency: 'XOF',
                    plan: 'starter',
                    operator: transactionData.payment_method?.includes('om') ? 'om' : 'wave',
                    provider: 'saspay',
                    provider_session_id: transactionId,
                    provider_payment_id: transactionData.payment_id || transactionId,
                    status: 'success',
                    metadata: {
                        type: 'advertisement',
                        ad_id: targetAdId,
                        webhook_received_at: nowIso,
                        event_type: eventType,
                        raw_data: transactionData,
                        mode: 'automatic_webhook',
                    },
                });

                await notifySellerPush(
                    supabase,
                    sellerId,
                    {
                        title: '📢 Annonce publiée - Campus Market',
                        body: 'Votre annonce campus est maintenant en ligne pour 7 jours !',
                        url: '/',
                    },
                    sendNotificationFn
                );

                return res.status(200).json({
                    received: true,
                    success: true,
                    type: 'advertisement',
                    adId: targetAdId,
                    status: 'publiee',
                    published: true,
                });
            }

            // Cas B : Abonnement boutique (Pack Pro 1 000 F / Pack Business 2 000 F)
            const durationDays = planConfig.durationDays || 30;
            const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
            const resolvedAmount = Number(transactionData.amount) || planConfig.defaultAmount;

            const { error: profError } = await supabase
                .from('profiles')
                .update({
                    subscription_status: 'active',
                    subscription_plan: validPlan,
                    max_products: planConfig.maxProducts,
                    subscription_expires_at: expiresAt,
                    last_payment_date: nowIso,
                    last_payment_id: transactionId,
                    is_open: true,
                })
                .eq('id', sellerId);

            if (profError) {
                console.error('[SasPay Webhook] Erreur mise à jour profil :', profError.message);
            } else {
                console.log(`[SasPay Webhook] 🎉 Abonnement activé automatiquement pour le vendeur ${sellerId} (${validPlan})`);
            }

            await recordSuccessPayment(supabase, existingPayment, {
                seller_id: sellerId,
                amount: resolvedAmount,
                currency: 'XOF',
                plan: validPlan,
                operator: transactionData.payment_method?.includes('om') ? 'om' : 'wave',
                provider: 'saspay',
                provider_session_id: transactionId,
                provider_payment_id: transactionData.payment_id || transactionId,
                status: 'success',
                metadata: {
                    webhook_received_at: nowIso,
                    event_type: eventType,
                    raw_data: transactionData,
                    mode: 'automatic_webhook',
                },
            });

            await insertAuditLog(supabase, {
                user_id: sellerId || null,
                action: 'ABONNEMENT_SASPAY_AUTO',
                entity_type: 'profiles',
                entity_id: String(sellerId),
                details: {
                    plan: validPlan,
                    plan_label: planConfig.label,
                    amount: resolvedAmount,
                    max_products: planConfig.maxProducts,
                    provider: 'saspay',
                    transaction_id: transactionId,
                    expires_at: expiresAt,
                },
            });

            await notifySellerPush(
                supabase,
                sellerId,
                {
                    title: '🎉 Abonnement activé - Campus Market',
                    body: `Votre ${planConfig.label} est actif pour ${durationDays} jours (${planConfig.maxProducts} articles max).`,
                    url: '/#seller',
                },
                sendNotificationFn
            );

            return res.status(200).json({
                received: true,
                success: true,
                status: 'processed',
                sellerId,
                plan: validPlan,
                activated: true,
            });
        } catch (err) {
            console.error('[SasPay Webhook] Exception non gérée :', err);
            return res.status(500).json({ error: err.message });
        }
    };
}

export default createWebhookHandler();
