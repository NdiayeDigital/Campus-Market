/**
 * API Serverless Endpoint : /api/verify-payment
 * Vérifie l'état réel d'un paiement SasPay (Wave / OM).
 * SÉCURITÉ : Exige un jeton Bearer Supabase Auth valide correspondant au vendeur cible
 * (ou à un SuperAdmin).
 */

import { createClient } from '@supabase/supabase-js';
import { createServiceRoleClient, parseJsonBody, requireAuthenticatedUser } from './_lib/supabase-auth.js';

const PLAN_ALIASES = {
    starter: 'starter',
    pro: 'starter',
    business: 'pro',
    pack_pro: 'starter',
    pack_business: 'pro',
    pack_starter: 'starter',
};

function resolvePlanKey(rawPlan, amount) {
    if (amount !== undefined && amount !== null && !isNaN(Number(amount))) {
        const num = Number(amount);
        if (num >= 2000) return 'pro';
        if (num >= 1000) return 'starter';
    }
    if (!rawPlan) return 'starter';
    const clean = String(rawPlan).trim().toLowerCase();
    if (clean === 'business' || clean === 'pack_business') return 'pro';
    if (clean === 'starter' || clean === 'pack_starter') return 'starter';
    if (clean === 'pro' || clean === 'pack_pro') return 'starter';
    return PLAN_ALIASES[clean] || 'starter';
}

const PLAN_QUOTAS = {
    starter: { maxProducts: 5, durationDays: 30 },
    pro: { maxProducts: 10, durationDays: 30 },
    premium: { maxProducts: 20, durationDays: 30 },
};

export function createVerifyPaymentHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const fetchFn = deps.fetchFn || fetch;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const body = parseJsonBody(req);
            const { sessionId, sellerId, plan = 'starter', operator = 'wave', type, adId, ad_id } = body;

            if (!sessionId || (!sellerId && !adId && !ad_id)) {
                return res.status(400).json({ error: 'Identifiant de session et référence vendeur/annonce obligatoires.' });
            }

            // Vérification stricte de l'identité de l'appelant (Bearer Token)
            const authRes = await requireAuthenticatedUser(req, { createClientFn });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            if (sellerId && authRes.userId !== sellerId && authRes.role !== 'superadmin') {
                return res.status(403).json({
                    error: 'Accès refusé : vérification autorisée uniquement pour votre propre compte.',
                });
            }

            const targetSellerId = sellerId || authRes.userId;
            const isAdPayment = plan === 'annonce' || type === 'advertisement' || type === 'annonce' || Boolean(adId || ad_id);
            const targetAdId = adId || ad_id;

            const resolvedKey = isAdPayment ? 'annonce' : resolvePlanKey(plan, body?.amount);
            const validPlan = PLAN_QUOTAS[resolvedKey] ? resolvedKey : 'starter';
            const planDetails = PLAN_QUOTAS[validPlan] || PLAN_QUOTAS.starter;
            const maxProducts = planDetails.maxProducts;
            const durationDays = isAdPayment ? 7 : planDetails.durationDays;
            const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
            const nowIso = new Date().toISOString();

            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                console.error('[Verify Payment] Clé SUPABASE_SERVICE_ROLE_KEY manquante.');
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const supabase = serviceRes.client;
            const saspaySecretKey = process.env.SASPAY_SECRET_KEY;

            // 1. Vérifier si le paiement a déjà été validé (par le Webhook SasPay ou une vérification antérieure)
            const { data: existingPayment } = await supabase
                .from('seller_payments')
                .select('*')
                .or(`provider_session_id.eq."${sessionId}",id.eq."${sessionId}"`)
                .maybeSingle();

            if (existingPayment && existingPayment.status === 'success') {
                // Vérification d'appartenance (anti-IDOR)
                if (
                    existingPayment.seller_id &&
                    existingPayment.seller_id !== targetSellerId &&
                    authRes.role !== 'superadmin'
                ) {
                    return res.status(403).json({
                        error: 'Accès refusé : ce paiement ne correspond pas à votre boutique.',
                    });
                }

                if (isAdPayment) {
                    let finalAdId = targetAdId;
                    if (!finalAdId && targetSellerId) {
                        const { data: pendingAd } = await supabase
                            .from('advertisements')
                            .select('id')
                            .eq('seller_id', targetSellerId)
                            .eq('status', 'paiement_en_attente')
                            .order('created_at', { ascending: false })
                            .limit(1)
                            .maybeSingle();
                        if (pendingAd) finalAdId = pendingAd.id;
                    }

                    if (finalAdId) {
                        await supabase
                            .from('advertisements')
                            .update({
                                status: 'publiee',
                                validated_at: nowIso,
                                expires_at: expiresAt,
                                transaction_ref: sessionId,
                                rejection_reason: null,
                                updated_at: nowIso,
                            })
                            .eq('id', finalAdId);
                    }

                    return res.status(200).json({
                        success: true,
                        verified: true,
                        mode: 'database_confirmed',
                        type: 'advertisement',
                        adId: finalAdId,
                        status: 'publiee',
                        expiresAt,
                        message: 'Paiement confirmé. Votre annonce campus est désormais publiée.',
                    });
                }

                // Utiliser la formule et le montant enregistrés côté serveur (jamais body.plan / body.amount)
                const confirmedPlanKey = resolvePlanKey(existingPayment.plan, existingPayment.amount);
                const confirmedPlan = PLAN_QUOTAS[confirmedPlanKey] ? confirmedPlanKey : 'starter';
                const confirmedDetails = PLAN_QUOTAS[confirmedPlan] || PLAN_QUOTAS.starter;

                // Idempotence stricte : ne JAMAIS prolonger subscription_expires_at si le paiement est déjà confirmé
                const { data: sellerProf } = await supabase
                    .from('profiles')
                    .select('subscription_expires_at, subscription_status, pack_actuel')
                    .eq('id', targetSellerId)
                    .maybeSingle();

                const shouldSyncProfile =
                    !sellerProf?.subscription_expires_at ||
                    new Date(sellerProf.subscription_expires_at).getTime() <= Date.now() ||
                    sellerProf?.pack_actuel !== confirmedPlan;

                const finalExpiry = shouldSyncProfile
                    ? expiresAt
                    : sellerProf.subscription_expires_at;

                if (shouldSyncProfile) {
                    await supabase
                        .from('profiles')
                        .update({
                            subscription_status: 'active',
                            subscription_plan: confirmedPlan,
                            pack_actuel: confirmedPlan,
                            max_products: confirmedDetails.maxProducts,
                            subscription_expires_at: finalExpiry,
                            last_payment_date: nowIso,
                            last_payment_id: sessionId,
                            is_open: true,
                        })
                        .eq('id', targetSellerId);
                }

                return res.status(200).json({
                    success: true,
                    verified: true,
                    mode: 'database_confirmed',
                    sessionId,
                    plan: confirmedPlan,
                    operator: existingPayment.operator || operator,
                    maxProducts: confirmedDetails.maxProducts,
                    durationDays: confirmedDetails.durationDays,
                    expiresAt: finalExpiry,
                    subscriptionStatus: 'active',
                    message: 'Paiement confirmé avec succès.',
                });
            }

            // 2. Interrogation directe de l'API SasPay en temps réel
            if (saspaySecretKey && saspaySecretKey.startsWith('sk_')) {
                try {
                    const saspayRes = await fetchFn(
                        `https://api.saspay.me/api/v1/payments/${encodeURIComponent(sessionId)}/verify/`,
                        {
                            headers: {
                                'Authorization': `Bearer ${saspaySecretKey}`,
                            },
                        }
                    );

                    if (saspayRes.ok) {
                        const data = await saspayRes.json();
                        const status = (data.status || data.state || '').toUpperCase();
                        const isPaid = status === 'SUCCESS' || status === 'PAID' || data.paid === true;

                        if (isPaid) {
                            if (isAdPayment) {
                                let finalAdId = targetAdId;
                                if (!finalAdId && targetSellerId) {
                                    const { data: pendingAd } = await supabase
                                        .from('advertisements')
                                        .select('id')
                                        .eq('seller_id', targetSellerId)
                                        .eq('status', 'paiement_en_attente')
                                        .order('created_at', { ascending: false })
                                        .limit(1)
                                        .maybeSingle();
                                    if (pendingAd) finalAdId = pendingAd.id;
                                }

                                if (finalAdId) {
                                    await supabase
                                        .from('advertisements')
                                        .update({
                                            status: 'publiee',
                                            validated_at: nowIso,
                                            expires_at: expiresAt,
                                            transaction_ref: sessionId,
                                            rejection_reason: null,
                                            updated_at: nowIso,
                                        })
                                        .eq('id', finalAdId);

                                    try {
                                        await supabase.from('audit_logs').insert({
                                            user_id: targetSellerId || null,
                                            action: 'PUBLICATION_ANNONCE_SASPAY_AUTO',
                                            entity_type: 'advertisements',
                                            entity_id: String(finalAdId),
                                            details: {
                                                amount: 250,
                                                provider: 'saspay',
                                                transaction_id: sessionId,
                                                auto_published: true,
                                                expires_at: expiresAt,
                                            },
                                        });
                                    } catch {}
                                }

                                try {
                                    await supabase.from('seller_payments').upsert(
                                        {
                                            seller_id: targetSellerId,
                                            amount: 250,
                                            currency: 'XOF',
                                            plan: 'starter',
                                            operator: operator === 'om' ? 'om' : 'wave',
                                            provider: 'saspay',
                                            provider_session_id: sessionId,
                                            status: 'success',
                                            metadata: {
                                                verified_at: nowIso,
                                                mode: 'api_realtime',
                                                type: 'advertisement',
                                                ad_id: finalAdId,
                                                saspay_response: data,
                                            },
                                        },
                                        { onConflict: 'provider_session_id' }
                                    );
                                } catch {}

                                return res.status(200).json({
                                    success: true,
                                    verified: true,
                                    mode: 'live_api',
                                    type: 'advertisement',
                                    adId: finalAdId,
                                    status: 'publiee',
                                    expiresAt,
                                    message: 'Paiement SasPay validé. Annonce publiée immédiatement pour 7 jours.',
                                });
                            }

                            await supabase
                                .from('profiles')
                                .update({
                                    subscription_status: 'active',
                                    subscription_plan: validPlan,
                                    max_products: maxProducts,
                                    subscription_expires_at: expiresAt,
                                    last_payment_date: nowIso,
                                    last_payment_id: sessionId,
                                    is_open: true,
                                })
                                .eq('id', targetSellerId);

                            await supabase.from('seller_payments').upsert(
                                {
                                    seller_id: targetSellerId,
                                    amount: validPlan === 'pro' ? 2000 : 1000,
                                    currency: 'XOF',
                                    plan: validPlan,
                                    operator: operator === 'om' ? 'om' : 'wave',
                                    provider: 'saspay',
                                    provider_session_id: sessionId,
                                    status: 'success',
                                    metadata: {
                                        verified_at: nowIso,
                                        mode: 'api_realtime',
                                        saspay_response: data,
                                    },
                                },
                                { onConflict: 'provider_session_id' }
                            );

                            return res.status(200).json({
                                success: true,
                                verified: true,
                                mode: 'live_api',
                                sessionId,
                                plan: validPlan,
                                operator,
                                maxProducts,
                                durationDays,
                                subscriptionStatus: 'active',
                                expiresAt,
                                message: `Paiement SasPay confirmé (${operator === 'om' ? 'Orange Money' : 'Wave'}). Abonnement activé pour 30 jours.`,
                            });
                        }
                    }
                } catch (err) {
                    console.warn('[VerifyPayment] Exception interrogation SasPay:', err.message);
                }
            }

            // 3. Refus strict si non confirmé
            return res.status(400).json({
                success: false,
                verified: false,
                status: 'pending_or_unpaid',
                sessionId,
                error: "Le paiement n'a pas encore été confirmé par Wave / Orange Money. Veuillez finaliser la transaction sur votre téléphone.",
            });
        } catch (err) {
            console.error('[VerifyPayment] Erreur interne:', err);
            return res.status(500).json({ error: err.message || 'Erreur lors de la vérification.' });
        }
    };
}

export default createVerifyPaymentHandler();
