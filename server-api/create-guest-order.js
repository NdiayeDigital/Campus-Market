/**
 * Endpoint Serverless : /api/create-guest-order
 * Permet à un visiteur sans compte de passer commande sur Campus Market UIDT
 * sans ouvrir de faille INSERT anonyme dans les politiques RLS de public.orders.
 *
 * PROTECTIONS ANTI-SPAM & INTÉGRITÉ :
 * 1. Honeypot invisible (`website`) contre les bots.
 * 2. Validation stricte prénom, nom, téléphone sénégalais (9 chiffres), lieu, quantité (1..20, max 15 articles).
 * 3. Recalcul intégral des prix et vendeurs depuis public.products côté serveur (zéro confiance client).
 * 4. Anti-spam persistant DB : max 3 commandes invité / 15 min par téléphone + blocage doublon en attente sur la même boutique / 10 min.
 * 5. Rate-limit mémoire par IP (max 5 requêtes / 10 min).
 */

import { createClient } from '@supabase/supabase-js';
import { createServiceRoleClient, parseJsonBody } from './_lib/supabase-auth.js';
import { createSendOrderPushHandler } from './send-order-push.js';

const MAX_GUEST_ITEMS = 15;
const MAX_ITEM_QTY = 20;
const MAX_ORDERS_PER_PHONE_15M = 3;
const MAX_ORDERS_PER_IP_10M = 5;
const IP_WINDOW_MS = 10 * 60 * 1000;
const PHONE_WINDOW_MS = 15 * 60 * 1000;
const DUPLICATE_PENDING_WINDOW_MS = 10 * 60 * 1000;

const ipHitsMap = new Map();

function normalizeSenegalPhone9(phone) {
    const digits = String(phone || '').replace(/[^0-9]/g, '');
    if (digits.startsWith('221') && digits.length === 12) {
        return digits.slice(3);
    }
    return digits;
}

function isValidSenegalPhone(phone9) {
    return /^(77|78|76|70|75)\d{7}$/.test(phone9);
}

function generateOrderReference() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `#CM-${randomNum}`;
}

function getClientIp(req) {
    const fwd = req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || '';
    return String(fwd).split(',')[0].trim() || 'unknown';
}

function checkIpRateLimit(ip, map = ipHitsMap, now = Date.now()) {
    if (map.size > 1000) map.clear();
    const history = (map.get(ip) || []).filter((ts) => now - ts < IP_WINDOW_MS);
    if (history.length >= MAX_ORDERS_PER_IP_10M) {
        return false;
    }
    history.push(now);
    map.set(ip, history);
    return true;
}

export function createGuestOrderHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const ipMap = deps.ipMap || ipHitsMap;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        try {
            const body = parseJsonBody(req);

            // 1. Honeypot anti-bot
            if (typeof body.website === 'string' && body.website.trim().length > 0) {
                return res.status(400).json({ error: 'Requête refusée.' });
            }

            // 2. Rate-limit IP (anti-rafale)
            const clientIp = getClientIp(req);
            if (!checkIpRateLimit(clientIp, ipMap)) {
                return res.status(429).json({
                    error: 'Trop de commandes envoyées en peu de temps. Veuillez patienter quelques minutes.',
                });
            }

            // 3. Validation des champs acheteur
            const clientPrenom = String(body.clientPrenom || '').trim().slice(0, 60);
            const clientNom = String(body.clientNom || '').trim().slice(0, 60);
            const phone9 = normalizeSenegalPhone9(body.clientTelephone);
            const pavillon = String(body.pavillon || '').trim().slice(0, 80);
            const chambre = String(body.chambre || '').trim().slice(0, 60);
            const rawMethod = String(body.paymentMethod || 'cash').toLowerCase().trim();
            const paymentMethod = ['cash', 'wave', 'om'].includes(rawMethod) ? rawMethod : 'cash';
            const rawItems = Array.isArray(body.items) ? body.items : [];

            if (clientPrenom.length < 2 || clientNom.length < 2) {
                return res.status(400).json({ error: 'Veuillez renseigner votre prénom et votre nom.' });
            }
            if (!isValidSenegalPhone(phone9)) {
                return res.status(400).json({
                    error: 'Numéro de téléphone sénégalais invalide (9 chiffres : 77, 78, 76, 70 ou 75).',
                });
            }
            if (!pavillon || !chambre) {
                return res.status(400).json({ error: 'Veuillez préciser le lieu et la chambre de livraison.' });
            }
            if (rawItems.length === 0) {
                return res.status(400).json({ error: 'Votre panier est vide.' });
            }
            if (rawItems.length > MAX_GUEST_ITEMS) {
                return res.status(400).json({ error: `Maximum ${MAX_GUEST_ITEMS} articles par commande invité.` });
            }

            // 4. Connexion service_role (fail-closed)
            const serviceRes = createServiceRoleClient(createClientFn);
            if (!serviceRes.ok) {
                return res.status(serviceRes.status).json({ error: serviceRes.error });
            }
            const supabase = serviceRes.client;

            // 5. Anti-spam persistant en base par numéro de téléphone (max 3 / 15 min)
            const phoneCutoff = new Date(Date.now() - PHONE_WINDOW_MS).toISOString();
            const { data: recentPhoneOrders } = await supabase
                .from('orders')
                .select('id, seller_id, status, created_at, reference')
                .eq('buyer_phone', phone9)
                .is('buyer_id', null)
                .gte('created_at', phoneCutoff);

            const distinctRecentRefs = new Set(
                (recentPhoneOrders || []).map((o) => o.reference || o.id),
            );
            if (distinctRecentRefs.size >= MAX_ORDERS_PER_PHONE_15M) {
                return res.status(429).json({
                    error: 'Limite atteinte : maximum 3 commandes sans compte par tranche de 15 minutes. Connectez-vous ou patientez quelques minutes.',
                });
            }

            // 6. Vérification et recalcul intégral des prix depuis public.products
            const productIds = [
                ...new Set(
                    rawItems
                        .map((i) => String(i?.id || i?.product_id || '').trim())
                        .filter(Boolean),
                ),
            ];
            if (productIds.length === 0) {
                return res.status(400).json({ error: 'Articles du panier invalides.' });
            }

            const { data: dbProducts, error: prodErr } = await supabase
                .from('products')
                .select('id, title, price, seller_id, stock, is_active')
                .in('id', productIds);

            if (prodErr || !Array.isArray(dbProducts) || dbProducts.length === 0) {
                return res.status(400).json({ error: 'Impossible de vérifier les articles sélectionnés.' });
            }

            const productMap = new Map(dbProducts.map((p) => [String(p.id), p]));
            const buyerName = `${clientPrenom} ${clientNom}`.trim();
            const deliveryAddress = `${pavillon}, Chambre ${chambre}`.trim();
            const reference = generateOrderReference();
            const ordersToInsert = [];

            for (const item of rawItems) {
                const prodId = String(item?.id || item?.product_id || '').trim();
                const dbProd = productMap.get(prodId);
                if (!dbProd) {
                    return res.status(400).json({ error: 'Un article du panier n’existe plus.' });
                }
                if (dbProd.is_active === false || Number(dbProd.stock) === 0) {
                    return res.status(400).json({
                        error: `L’article "${dbProd.title || 'sélectionné'}" n’est plus disponible.`,
                    });
                }

                const quantity = Math.max(1, Math.min(MAX_ITEM_QTY, parseInt(item?.quantity, 10) || 1));
                if (Number(dbProd.stock) > 0 && quantity > Number(dbProd.stock)) {
                    return res.status(400).json({
                        error: `Stock insuffisant pour "${dbProd.title || 'cet article'}" (disponible : ${dbProd.stock}).`,
                    });
                }

                const unitPrice = Number(dbProd.price) || 0;
                if (unitPrice <= 0) {
                    return res.status(400).json({ error: 'Prix article invalide.' });
                }

                ordersToInsert.push({
                    buyer_name: buyerName,
                    buyer_phone: phone9,
                    delivery_address: deliveryAddress,
                    payment_method: paymentMethod,
                    seller_id: dbProd.seller_id,
                    product_id: dbProd.id,
                    price: unitPrice * quantity,
                    quantity,
                    status: 'pending',
                    buyer_id: null,
                    reference,
                });
            }

            // 7. Anti-doublon rapide : bloque le spam vers le même vendeur en moins de 10 min
            const dupCutoffMs = Date.now() - DUPLICATE_PENDING_WINDOW_MS;
            const targetSellerIds = [...new Set(ordersToInsert.map((o) => o.seller_id))];
            const hasPendingDup = (recentPhoneOrders || []).some(
                (o) =>
                    o.status === 'pending' &&
                    targetSellerIds.includes(o.seller_id) &&
                    o.created_at &&
                    new Date(o.created_at).getTime() >= dupCutoffMs,
            );
            if (hasPendingDup) {
                return res.status(429).json({
                    error: 'Vous avez déjà une commande en attente chez ce vendeur. Patientez quelques minutes avant de recommander.',
                });
            }

            // 8. Insertion sécurisée côté serveur
            let { error: insertErr } = await supabase.from('orders').insert(ordersToInsert);
            if (insertErr && insertErr.message?.includes('reference')) {
                const withoutRef = ordersToInsert.map(({ reference: _r, ...rest }) => rest);
                const retry = await supabase.from('orders').insert(withoutRef);
                insertErr = retry.error;
            }
            if (insertErr) {
                console.error('[GuestOrderAPI] Erreur insertion:', insertErr.message);
                return res.status(500).json({ error: 'Impossible d’enregistrer votre commande.' });
            }

            // 9. Notification Web Push vendeur (non bloquante)
            try {
                const pushHandler = createSendOrderPushHandler({ createClientFn });
                for (const sId of targetSellerIds) {
                    const noopRes = {
                        setHeader: () => noopRes,
                        status: () => noopRes,
                        json: () => noopRes,
                    };
                    await pushHandler(
                        {
                            method: 'POST',
                            body: { sellerId: sId, orderReference: reference },
                            headers: {},
                        },
                        noopRes,
                    ).catch(() => {});
                }
            } catch {
                // Push non bloquant
            }

            return res.status(201).json({
                success: true,
                reference,
                isGuest: true,
                isOffline: false,
            });
        } catch (err) {
            console.error('[GuestOrderAPI] Erreur globale:', err);
            return res.status(500).json({ error: err.message || 'Erreur serveur lors de la commande.' });
        }
    };
}

export default createGuestOrderHandler();
