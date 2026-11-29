/**
 * API Serverless Endpoint : /api/create-subscription-checkout
 * Crée une session de paiement pour l'abonnement d'un vendeur (Pack Pro ou Pack Business)
 * via SasPay (Wave ou Orange Money).
 * SÉCURITÉ : Exige un jeton Bearer Supabase Auth valide correspondant au vendeur cible
 * (ou à un SuperAdmin).
 */

import { createClient } from '@supabase/supabase-js';
import { createServiceRoleClient, parseJsonBody, requireAuthenticatedUser } from './_lib/supabase-auth.js';

const PLAN_PRICES = {
    starter: {
        amount: '1000.00',
        maxProducts: 5,
        label: 'Pack Pro',
        period: 'mois',
        durationDays: 30,
        paymentLink: 'https://link.saspay.me/hgc4jifsarq',
    },
    pro: {
        amount: '2000.00',
        maxProducts: 10,
        label: 'Pack Business',
        period: 'mois',
        durationDays: 30,
        paymentLink: 'https://link.saspay.me/gxky6adwejc',
    },
};
PLAN_PRICES.business = PLAN_PRICES.pro;
PLAN_PRICES.pack_pro = PLAN_PRICES.starter;
PLAN_PRICES.pack_business = PLAN_PRICES.pro;

function getSafeOrigin(reqOrigin, bodyOrigin) {
    const candidate = bodyOrigin || reqOrigin;
    if (candidate) {
        try {
            const parsed = new URL(candidate);
            const host = parsed.hostname;
            if (
                host === 'campusmarket-uidt.com' ||
                host.endsWith('.campusmarket-uidt.com') ||
                host.endsWith('.vercel.app') ||
                host === 'localhost' ||
                host === '127.0.0.1'
            ) {
                return parsed.origin;
            }
        } catch {
            // Ignorer les formats d'URL invalides
        }
    }
    return 'https://campusmarket-uidt.com';
}

export function createSubscriptionCheckoutHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const fetchFn = deps.fetchFn || fetch;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const body = parseJsonBody(req);
            const { sellerId, plan = 'starter', operator = 'wave', sellerEmail, sellerName, origin } = body;

            if (!sellerId) {
                return res.status(400).json({ error: 'Identifiant du vendeur manquant.' });
            }

            // Vérification stricte de l'identité de l'appelant (Bearer Token)
            const authRes = await requireAuthenticatedUser(req, { createClientFn });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            if (authRes.userId !== sellerId && authRes.role !== 'superadmin') {
                return res.status(403).json({
                    error: 'Accès refusé : vous ne pouvez initier un paiement que pour votre propre boutique.',
                });
            }

            const planConfig = PLAN_PRICES[plan] || PLAN_PRICES.starter;
            const validOperator = operator === 'om' ? 'om' : 'wave';
            const saspaySecretKey = process.env.SASPAY_SECRET_KEY;
            const effectiveOrigin = getSafeOrigin(req.headers?.origin, origin);

            // 1. Mode API SasPay (si clé secrète configurée dans l'environnement)
            if (saspaySecretKey && saspaySecretKey.startsWith('sk_')) {
                try {
                    const saspayRes = await fetchFn('https://api.saspay.me/api/v1/checkout-sessions/', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${saspaySecretKey}`,
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            amount: planConfig.amount,
                            currency: 'XOF',
                            description: `Campus Market UIDT - Abonnement ${planConfig.label}`,
                            customer_email: sellerEmail || authRes.user?.email || 'etudiant@univ-thies.sn',
                            customer_name: sellerName || 'Vendeur Campus',
                            payment_method: validOperator === 'wave' ? 'wave_sn' : 'orange_money_sn',
                            return_url: `${effectiveOrigin}/#seller?payment=success&plan=${plan}&op=${validOperator}&session_id={CHECKOUT_SESSION_ID}`,
                            cancel_url: `${effectiveOrigin}/#seller?payment=cancelled`,
                            metadata: {
                                seller_id: sellerId,
                                plan,
                                operator: validOperator,
                            },
                        }),
                    });

                    if (saspayRes.ok) {
                        const saspayData = await saspayRes.json();
                        const liveSessionId = saspayData.id || saspayData.session_id;

                        try {
                            const serviceRes = createServiceRoleClient(createClientFn);
                            if (serviceRes.ok) {
                                const normalizedPlan =
                                    plan === 'business' || plan === 'pack_business' || plan === 'pro' ? 'pro' : 'starter';
                                await serviceRes.client.from('seller_payments').insert({
                                    seller_id: sellerId,
                                    amount: Number(planConfig.amount),
                                    currency: 'XOF',
                                    plan: normalizedPlan,
                                    operator: validOperator,
                                    provider: 'saspay',
                                    provider_session_id: liveSessionId,
                                    status: 'pending',
                                    metadata: {
                                        initiated_at: new Date().toISOString(),
                                        mode: 'checkout_session',
                                    },
                                });
                            }
                        } catch {}

                        return res.status(200).json({
                            mode: 'live',
                            checkoutUrl: saspayData.checkout_url || saspayData.url,
                            sessionId: liveSessionId,
                            plan,
                            operator: validOperator,
                            amount: planConfig.amount,
                        });
                    } else {
                        const errorText = await saspayRes.text();
                        console.warn('[SasPay API] Erreur retournée:', errorText);
                    }
                } catch (apiErr) {
                    console.warn('[SasPay API] Exception réseau:', apiErr.message);
                }
            }

            // 2. Mode Lien Direct SasPay
            const directSessionId = `saspay_link_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            return res.status(200).json({
                mode: 'direct_link',
                sessionId: directSessionId,
                plan,
                operator: validOperator,
                amount: planConfig.amount,
                planLabel: planConfig.label,
                maxProducts: planConfig.maxProducts,
                priceFormatted: `${Number(planConfig.amount).toLocaleString('fr-FR')} FCFA / ${planConfig.period || 'mois'}`,
                period: planConfig.period || 'mois',
                durationDays: planConfig.durationDays || 30,
                operatorLabel: validOperator === 'wave' ? 'Wave Sénégal' : 'Orange Money Sénégal',
                checkoutUrl: planConfig.paymentLink,
                paymentLink: planConfig.paymentLink,
            });
        } catch (err) {
            console.error('[CreateCheckout] Erreur:', err);
            return res.status(500).json({ error: err.message || 'Erreur interne du serveur.' });
        }
    };
}

export default createSubscriptionCheckoutHandler();
