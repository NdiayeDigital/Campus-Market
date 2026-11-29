/**
 * API Serverless Endpoint : /api/webhook-saspay
 * Reçoit les notifications asynchrones en temps réel de SasPay (Wave / Orange Money).
 * Valide cryptographiquement la signature et active automatiquement l'abonnement du vendeur dans Supabase.
 */

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://fqulqgdjusfzhcjpvyay.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const SASPAY_WEBHOOK_SECRET = process.env.SASPAY_WEBHOOK_SECRET || process.env.SASPAY_SECRET_KEY || '';

/**
 * Correspondances et alias commerciaux vers les clés techniques en base.
 * Clé technique 'starter' = Pack Pro (1 500 FCFA / 30 jours)
 * Clé technique 'pro'     = Pack Business (2 500 FCFA / 30 jours)
 * Alias : pro -> starter (1 500 F), business -> pro (2 500 F).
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
    starter: { maxProducts: 5, durationDays: 30, maxOrders: null, maxSales: null },
    pro: { maxProducts: 10, durationDays: 30, maxOrders: null, maxSales: null },
    premium: { maxProducts: 20, durationDays: 30 },
};

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
    }

    try {
        let rawBody = req.body;
        let payload = rawBody;

        if (typeof rawBody === 'string') {
            try {
                payload = JSON.parse(rawBody);
            } catch {
                payload = {};
            }
        }

        // 1. Vérification cryptographique stricte de la signature HMAC SasPay
        const webhookSecret = process.env.SASPAY_WEBHOOK_SECRET || process.env.SASPAY_SECRET_KEY || '';
        const signature = req.headers['x-webhook-signature'] || req.headers['x-saspay-signature'];
        const timestamp = req.headers['x-webhook-timestamp'] || '';
        const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';

        if (isProduction && !webhookSecret) {
            console.error('[SasPay Webhook] Erreur critique : SASPAY_WEBHOOK_SECRET non configuré en production.');
            return res.status(500).json({ error: 'Configuration serveur incomplète : secret webhook manquant.' });
        }

        if (webhookSecret) {
            if (!signature) {
                console.warn('[SasPay Webhook] Rejet : signature manquante.');
                return res.status(401).json({ error: 'Signature de webhook requise (x-webhook-signature).' });
            }

            try {
                const bodyStr = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
                const toSign = timestamp ? `${timestamp}.${bodyStr}` : bodyStr;
                const expectedSignature = crypto
                    .createHmac('sha256', webhookSecret)
                    .update(toSign)
                    .digest('hex');

                const sigBuf = Buffer.from(signature, 'utf8');
                const expBuf = Buffer.from(expectedSignature, 'utf8');

                if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
                    console.warn('[SasPay Webhook] Signature invalide détectée.');
                    return res.status(401).json({ error: 'Signature de webhook invalide.' });
                }
            } catch (sigErr) {
                console.error('[SasPay Webhook] Erreur vérification signature:', sigErr);
                return res.status(401).json({ error: 'Échec de validation de la signature.' });
            }
        } else if (isProduction) {
            return res.status(401).json({ error: 'Signature non vérifiable en production.' });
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

        // 2. Extraction des informations vendeur
        const metadata = transactionData.metadata || payload.metadata || {};
        const isAdPayment = metadata.type === 'advertisement' || 
                            metadata.type === 'annonce' || 
                            metadata.plan === 'annonce' || 
                            metadata.ad_id || 
                            metadata.adId || 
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

        // 3. Mise à jour automatique de la base Supabase
        if (!SUPABASE_SERVICE_ROLE_KEY) {
            console.error('[SasPay Webhook] Clé SUPABASE_SERVICE_ROLE_KEY manquante dans l\'environnement.');
            return res.status(500).json({ error: 'Configuration serveur incomplète (SUPABASE_SERVICE_ROLE_KEY manquant).' });
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
            auth: { persistSession: false },
        });

        const nowIso = new Date().toISOString();
        const transactionId = transactionData.id || transactionData.reference || `saspay_${Date.now()}`;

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

                if (adErr) {
                    console.error('[SasPay Webhook] Erreur publication annonce :', adErr.message);
                } else {
                    console.log(`[SasPay Webhook] 📢 Annonce ${targetAdId} activée et publiée automatiquement pour 7 jours.`);
                }

                // Journalisation dans audit_logs (FR-15)
                try {
                    await supabase.from('audit_logs').insert({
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
                } catch (logErr) {
                    console.warn('[SasPay Webhook] Erreur journal audit annonce :', logErr.message);
                }
            }

            // Enregistrement de la trace dans seller_payments
            try {
                await supabase.from('seller_payments').insert({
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
            } catch (payErr) {
                console.warn('[SasPay Webhook] Note trace seller_payments annonce :', payErr.message);
            }

            return res.status(200).json({
                received: true,
                success: true,
                type: 'advertisement',
                adId: targetAdId,
                status: 'publiee',
                published: true,
            });
        }

        const durationDays = planConfig.durationDays || 30;
        const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();

        // Activation de la boutique du vendeur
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

        // Enregistrement de la trace de paiement certifiée
        try {
            await supabase.from('seller_payments').insert({
                seller_id: sellerId,
                amount: Number(transactionData.amount) || (validPlan === 'pro' ? 2500 : 1500),
                currency: 'XOF',
                plan: validPlan,
                operator: transactionData.payment_method?.includes('wave') ? 'wave' : 'om',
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
        } catch (payErr) {
            console.warn('[SasPay Webhook] Note trace seller_payments :', payErr.message);
        }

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
}
