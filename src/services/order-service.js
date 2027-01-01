/**
 * Service de gestion des commandes Campus Market.
 *
 * RÈGLE MÉTIER & SÉCURITÉ :
 * Le compte acheteur est facultatif : un étudiant peut commander sans compte (invité, `buyer_id = null`)
 * ou avec son compte connecté (`buyer_id = auth.uid()`), conformément aux politiques RLS Supabase.
 */

import { supabase } from './supabase.js';
import { clearCart } from './cart-store.js';
import { submitReview } from './review-service.js';
import { isValidSenegalPhone } from '../utils/security.js';
import { checkAndReserveOrderQuota, confirmOrderReceiptByBuyer } from './quota-service.js';
import { fetchAuthenticatedSellerContact } from './catalog-service.js';

const OFFLINE_QUEUE_KEY = 'pending_sync_orders';

/**
 * Génère une référence lisible pour la commande (ex: #CM-4821).
 * @returns {string}
 */
export function generateOrderReference() {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `#CM-${randomSuffix}`;
}

/**
 * Récupère les commandes en attente de synchronisation hors-ligne.
 * @returns {Array}
 */
export function getPendingOfflineOrders() {
    try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.warn('[OrderService] Erreur lecture queue hors-ligne:', e);
        return [];
    }
}

/**
 * Enregistre des commandes dans la file d'attente hors-ligne du LocalStorage.
 * @param {Array} orders - Liste d'enregistrements à synchroniser plus tard
 */
export function savePendingOrdersLocally(orders) {
    try {
        const existing = getPendingOfflineOrders();
        const updated = [...existing, ...orders];
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updated));
    } catch (e) {
        console.error('[OrderService] Erreur sauvegarde locale des commandes:', e);
    }
}

/**
 * Vide ou met à jour la file d'attente locale.
 * @param {Array} [remaining=[]]
 */
export function clearPendingOfflineOrders(remaining = []) {
    if (remaining.length === 0) {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } else {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    }
}

/**
 * Synchronise les commandes locales en attente avec Supabase lorsque la connexion est rétablie.
 * @returns {Promise<{ syncedCount: number, error: any }>}
 */
export async function syncPendingOrders() {
    if (!navigator.onLine) {
        return { syncedCount: 0, error: 'Toujours hors-ligne' };
    }

    const pending = getPendingOfflineOrders();
    if (pending.length === 0) {
        return { syncedCount: 0, error: null };
    }

    try {
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData?.user?.id || null;

        const sanitizedPending = pending.map((ord) => ({
            ...ord,
            buyer_id: userId || null,
        }));

        const { error } = await supabase.from('orders').insert(sanitizedPending);
        if (error) throw error;

        const count = pending.length;
        clearPendingOfflineOrders();
        console.info(`✅ [OrderService] ${count} commande(s) hors-ligne synchronisée(s) avec succès.`);

        // Émission d'un événement global pour informer l'UI
        window.dispatchEvent(
            new CustomEvent('campus-market:orders-synced', {
                detail: { count },
            })
        );

        return { syncedCount: count, error: null };
    } catch (err) {
        console.error('[OrderService] Échec de synchronisation des commandes hors-ligne:', err);
        return { syncedCount: 0, error: err };
    }
}

// Écoute automatique du rétablissement de la connectivité réseau
if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
        syncPendingOrders();
    });
}

/**
 * Construit les enregistrements de commande strictement conformes aux colonnes réelles de la table `orders`.
 * Colonnes réelles vérifiées en base :
 * - buyer_name (concatène prénom et nom)
 * - buyer_phone
 * - delivery_address (concatène pavillon et chambre, ex: "Pavillon Jardin Social, Chambre hhdha")
 * - payment_method (wave | om | cash)
 * - seller_id (UUID du vendeur de l'article)
 * - product_id (UUID de l'article)
 * - price (prix unitaire ou total selon la logique du panier)
 * - quantity
 * - status ('pending')
 * - buyer_id (null si anonyme, ou user.id si connecté)
 *
 * @param {Object} params
 * @returns {Array<Object>}
 */
export function buildOrderPayload({
    clientNom,
    clientPrenom,
    clientTelephone,
    pavillon,
    chambre,
    paymentMethod = 'cash',
    items = [],
    buyerId = null,
}) {
    const buyerName = `${clientPrenom} ${clientNom}`.trim();
    const fullDeliveryAddress = `${pavillon}, Chambre ${chambre}`.trim();

    const validMethods = ['cash', 'wave', 'om'];
    const normalizedMethod = typeof paymentMethod === 'string' ? paymentMethod.toLowerCase().trim() : 'cash';
    const finalPaymentMethod = validMethods.includes(normalizedMethod) ? normalizedMethod : 'cash';

    return items.map((item) => {
        const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
        const unitPrice = Number(item.price) || 0;
        return {
            buyer_name: buyerName,
            buyer_phone: String(clientTelephone).trim(),
            delivery_address: fullDeliveryAddress,
            payment_method: finalPaymentMethod,
            seller_id: item.seller_id || item.seller?.id,
            product_id: item.id || item.product_id,
            price: unitPrice * quantity,
            quantity,
            status: 'pending',
            buyer_id: buyerId || null,
        };
    });
}

/**
 * Crée et enregistre une commande pour un panier d'articles.
 *
 * @param {Object} orderData
 * @param {string} orderData.clientNom - Nom de famille de l'étudiant
 * @param {string} orderData.clientPrenom - Prénom de l'étudiant
 * @param {string} orderData.clientTelephone - Numéro de contact (Wave/Orange Money/Appel)
 * @param {string} orderData.pavillon - Pavillon de livraison (ex: 'Pavillon A')
 * @param {string} orderData.chambre - Chambre ou précision de lieu
 * @param {('cash'|'wave'|'om')} [orderData.paymentMethod='cash'] - Méthode de paiement choisie
 * @param {Array} orderData.items - Articles du panier ({ id, seller_id, price, quantity, title })
 * @param {string} [orderData.website] - Champ honeypot anti-bot
 * @returns {Promise<{ success: boolean, reference: string, isOffline: boolean, error?: string }>}
 */
export async function createOrder({
    clientNom,
    clientPrenom,
    clientTelephone,
    pavillon,
    chambre,
    paymentMethod = 'cash',
    items = [],
    website = '',
}) {
    if (!items || items.length === 0) {
        throw new Error('Le panier est vide. Impossible de passer la commande.');
    }

    if (!clientPrenom || !clientNom || !clientTelephone) {
        throw new Error('Veuillez renseigner vos coordonnées (Prénom, Nom, Téléphone).');
    }

    if (!isValidSenegalPhone(clientTelephone)) {
        throw new Error('Numéro de téléphone invalide. Veuillez renseigner un numéro sénégalais valide à 9 chiffres (ex: 77 123 45 67).');
    }

    if (!pavillon || !chambre) {
        throw new Error('Veuillez indiquer votre lieu de livraison (Pavillon et Chambre).');
    }

    const reference = generateOrderReference();

    // Authentification étudiante obligatoire avant création de commande (RLS stricte auth.uid() = buyer_id)
    let buyerId = null;
    try {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user?.id) {
            buyerId = authData.user.id;
        }
    } catch {
        buyerId = null;
    }

    if (!buyerId) {
        if (typeof fetch === 'undefined') {
            const authErr = new Error('Connexion requise hors navigateur pour passer commande.');
            authErr.code = 'AUTH_REQUIRED';
            throw authErr;
        }
        const guestRes = await fetch('/api/create-guest-order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                clientNom,
                clientPrenom,
                clientTelephone,
                pavillon,
                chambre,
                paymentMethod,
                items,
                website,
            }),
        });
        const guestBody = await guestRes.json().catch(() => ({}));
        if (!guestRes.ok || !guestBody?.success) {
            throw new Error(
                guestBody?.error || 'Impossible d’enregistrer votre commande sans compte.',
            );
        }
        clearCart();
        return {
            success: true,
            reference: guestBody.reference,
            isGuest: true,
            isOffline: false,
        };
    }

    // Les comptes amicale (organisations) ne peuvent pas passer de commande sur la plateforme
    try {
        const { data: buyerProfile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', buyerId)
            .maybeSingle();

        if (buyerProfile?.role === 'amicale' || buyerProfile?.role === 'amicale_suspendue') {
            const roleErr = new Error('Les comptes amicale sont réservés à la gestion de votre organisation et ne peuvent pas passer de commande.');
            roleErr.code = 'AMICALE_CANNOT_BUY';
            throw roleErr;
        }
    } catch (roleCheckErr) {
        if (roleCheckErr?.code === 'AMICALE_CANNOT_BUY') {
            throw roleCheckErr;
        }
    }

        // 1. Vérification et rattachement dynamique de seller_id pour chaque article du panier
        for (const item of items) {
            if (!item.seller_id && !item.seller?.id && !item.sellerId) {
                const prodId = item.id || item.product_id;
                if (prodId) {
                    try {
                        const { data: prodData } = await supabase
                            .from('products')
                            .select('seller_id')
                            .eq('id', prodId)
                            .maybeSingle();

                        if (prodData?.seller_id) {
                            item.seller_id = prodData.seller_id;
                            const contact = await fetchAuthenticatedSellerContact(prodData.seller_id);
                            if (contact) {
                                item.seller = contact;
                                item.seller_name = `${contact.prenom || ''} ${contact.nom || ''}`.trim();
                                item.seller_phone = contact.telephone || '';
                                item.seller_pavillon = contact.pavillon || '';
                                item.seller_shop_name = contact.shop_name || '';
                            }
                        }
                    } catch (fetchErr) {
                        console.warn('[OrderService] Erreur récupération seller_id pour produit:', prodId, fetchErr);
                    }
                }
            }
        }

        const missingSeller = items.find((i) => !i.seller_id && !i.seller?.id && !i.sellerId);
        if (missingSeller) {
            throw new Error(`Impossible d'identifier le vendeur pour l'article "${missingSeller.title || 'sélectionné'}". Veuillez retirer cet article et réessayer.`);
        }

        // 1.5. Contrôle Anti-Fraude (FR-03, FR-04, FR-05) et Quotas Serveur (FR-17)
        const distinctSellerIds = [...new Set(items.map((i) => i.seller_id || i.seller?.id || i.sellerId).filter(Boolean))];
        const sameRoomMap = new Map();

        for (const sId of distinctSellerIds) {
            const quotaCheck = await checkAndReserveOrderQuota({
                sellerId: sId,
                buyerPhone: clientTelephone,
                buyerPavillon: pavillon,
                buyerChambre: chambre,
                buyerId,
            });
            if (quotaCheck?.isSameRoom) {
                sameRoomMap.set(sId, true);
            }
        }

        // 2. Préparation rigoureuse des lignes de commandes pour Supabase (strictement conformes aux 10 colonnes)
        const ordersToInsert = buildOrderPayload({
            clientNom,
            clientPrenom,
            clientTelephone,
            pavillon,
            chambre,
            paymentMethod,
            items,
            buyerId,
        });

        // Gestion du mode hors-ligne immédiat
        if (!navigator.onLine) {
            savePendingOrdersLocally(ordersToInsert);
            clearCart();
            return {
                success: true,
                reference,
                isOffline: true,
                message: 'Commande enregistrée hors-ligne. Elle sera expédiée dès le retour de votre connexion.',
            };
        }

        try {
            // Tentative d'insertion avec colonne reference et is_same_room
            const payloadWithRef = ordersToInsert.map((ord) => ({
                ...ord,
                reference,
                is_same_room: Boolean(sameRoomMap.get(ord.seller_id)),
            }));

            let insertError = null;
            // On effectue un insert SANS .select() pour utiliser "Prefer: return=minimal".
            // RÈGLE RLS CRUCIALE : Les acheteurs non-connectés (invités) ne disposent pas
            // de permission SELECT sur la table orders (pour protéger la vie privée des étudiants).
            // Par conséquent, un .select() ou RETURNING * déclenche une erreur RLS 42501 et annule l'insertion.
            // L'insertion sans .select() utilise Prefer: return=minimal et réussit toujours.
            const { error: errWithRef } = await supabase.from('orders').insert(payloadWithRef);

            if (errWithRef) {
                // Si la colonne 'is_same_room' manque mais que 'reference' existe, conserver 'reference'
                if (errWithRef.message && (errWithRef.message.includes('is_same_room') || errWithRef.message.includes('reference') || errWithRef.message.includes('column'))) {
                    const payloadOnlyRef = ordersToInsert.map((ord) => ({ ...ord, reference }));
                    const { error: errOnlyRef } = await supabase.from('orders').insert(payloadOnlyRef);
                    if (errOnlyRef) {
                        if (errOnlyRef.message && (errOnlyRef.message.includes('reference') || errOnlyRef.message.includes('column'))) {
                            const { error: errCore } = await supabase.from('orders').insert(ordersToInsert);
                            if (errCore) insertError = errCore;
                        } else {
                            insertError = errOnlyRef;
                        }
                    }
                } else {
                    insertError = errWithRef;
                }
            }

            if (insertError) {
                // En cas d'échec réseau imprévu, fallback dans la file hors-ligne
                if (insertError.message && (insertError.message.includes('fetch') || insertError.message.includes('network') || insertError.message.includes('Failed to fetch'))) {
                    savePendingOrdersLocally(ordersToInsert);
                    clearCart();
                    return {
                        success: true,
                        reference,
                        isOffline: true,
                        message: 'Réseau instable. Commande mise en file d’attente locale pour synchronisation.',
                    };
                }
                throw insertError;
            }

            // Succès : vidage automatique du panier
            clearCart();

            // Déclenchement asynchrone sécurisé de la notification Web Push vers le téléphone du marchand (en veille)
            try {
                const sellerIds = [...new Set(ordersToInsert.map((o) => o.seller_id).filter(Boolean))];
                const totalPrice = ordersToInsert.reduce((sum, o) => sum + (Number(o.price) || 0), 0);
                const deliveryLocation = `${pavillon || ''} - ${chambre || ''}`.trim();

                const pushPromises = sellerIds.map((sId) =>
                    fetch('/api/send-order-push', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        keepalive: true, // Crucial pour mobile : empêche le navigateur d'avorter la requête lors de la navigation
                        body: JSON.stringify({
                            sellerId: sId,
                            buyerName: `${clientPrenom} ${clientNom}`.trim(),
                            totalPrice,
                            deliveryLocation,
                            orderReference: reference,
                        }),
                    })
                        .then(async (res) => {
                            if (!res.ok) {
                                const errText = await res.text().catch(() => '');
                                console.warn(`[OrderService] /api/send-order-push HTTP ${res.status}:`, errText);
                                return;
                            }
                            const data = await res.json().catch(() => null);
                            if (data && data.sentCount === 0 && !data.deduplicated) {
                                console.warn('[OrderService] Notification push non délivrée au vendeur:', data.message || 'aucun appareil abonné');
                            }
                        })
                        .catch((pushErr) => {
                            console.warn('[OrderService] Push non-bloquant:', pushErr);
                        })
                );

                // Attente courte bornée (1500ms max) pour laisser le temps au navigateur mobile d'initier la requête
                await Promise.race([
                    Promise.allSettled(pushPromises),
                    new Promise((resolve) => setTimeout(resolve, 1500)),
                ]);
            } catch {
                // Envoi push non bloquant
            }

            const firstItem = items[0] || {};
            const firstSellerId = firstItem.seller_id || firstItem.seller?.id || firstItem.sellerId;
            let sellerContact = null;
            if (firstSellerId && (!firstItem.seller_phone && !firstItem.seller?.telephone)) {
                sellerContact = await fetchAuthenticatedSellerContact(firstSellerId);
            }

            const sellerName =
                firstItem.seller_name ||
                (sellerContact ? `${sellerContact.prenom || ''} ${sellerContact.nom || ''}`.trim() : '') ||
                (firstItem.seller ? `${firstItem.seller.prenom || ''} ${firstItem.seller.nom || ''}`.trim() : 'Vendeur UIDT');
            const sellerPhone = firstItem.seller_phone || firstItem.seller?.telephone || sellerContact?.telephone || '';
            const sellerPavillon = firstItem.seller_pavillon || firstItem.seller?.pavillon || sellerContact?.pavillon || '';
            const sellerChambre = firstItem.seller_chambre || firstItem.seller?.chambre || '';
            const sellerShopName = firstItem.seller_shop_name || firstItem.seller?.shop_name || sellerContact?.shop_name || '';

            return {
                success: true,
                reference,
                isOffline: false,
                orders: ordersToInsert,
                orderId: reference,
                sellerName,
                sellerPhone,
                sellerPavillon,
                sellerChambre,
                sellerShopName,
            };
        } catch (err) {
            console.error('[OrderService] Erreur lors de l’insertion de la commande:', err);
            throw new Error(err.message || 'Erreur lors de l’envoi de votre commande. Veuillez réessayer.');
        }
    }

/**
 * Récupère le statut en direct d'une commande via la fonction RPC sécurisée ou requête directe.
 * @param {Object} params
 * @param {string} [params.orderId]
 * @param {string} [params.reference]
 * @param {string} [params.phone]
 * @returns {Promise<Object|null>}
 */
export async function fetchLiveOrderStatus({ orderId, reference, phone } = {}) {
        if (!orderId && !reference) return null;

        try {
            const targetRef = reference || (orderId ? `#CMD-${orderId.slice(0, 6).toUpperCase()}` : '');

            // 1. Appel RPC sécurisé (track_order_secure)
            const { data: rpcData, error: rpcErr } = await supabase.rpc('track_order_secure', {
                p_reference: targetRef,
                p_phone: phone || '',
            });

            if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
                return rpcData[0];
            }

            // 2. Repli direct si utilisateur authentifié ou si RLS le permet
            const isUuid = typeof orderId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId.trim());
            const fallbackFilterCol = isUuid ? 'id' : 'reference';
            const fallbackFilterVal = isUuid ? orderId.trim() : (targetRef || String(orderId || '').trim());

            if (fallbackFilterVal) {
                const { data, error } = await supabase
                    .from('orders')
                    .select('id, status, price, quantity, delivery_address, created_at, seller_id')
                    .eq(fallbackFilterCol, fallbackFilterVal)
                    .limit(1)
                    .maybeSingle();

                if (!error && data) {
                    const contact = data.seller_id ? await fetchAuthenticatedSellerContact(data.seller_id) : null;
                    return {
                        ...data,
                        seller_name: contact ? `${contact.prenom || ''} ${contact.nom || ''}`.trim() : 'Vendeur UIDT',
                        seller_phone: contact?.telephone || '',
                        seller_pavillon: contact?.pavillon || '',
                        seller_chambre: '',
                        seller_shop_name: contact?.shop_name || '',
                    };
                }
            }

            return null;
        } catch (err) {
            console.warn('[OrderService] Erreur fetchLiveOrderStatus:', err);
            return null;
        }
    }

    /**
     * Récupère l'historique des commandes de l'acheteur actuellement connecté.
     * @returns {Promise<Array<Object>>}
     */
    export async function fetchBuyerOrders() {
        try {
            const { data: authData } = await supabase.auth.getUser();
            const userId = authData?.user?.id;
            if (!userId) return [];

            const { data, error } = await supabase
                .from('orders')
                .select('id, reference, buyer_name, buyer_phone, delivery_address, payment_method, price, quantity, status, created_at, seller_id, product_id, product:product_id(title, image_url)')
                .eq('buyer_id', userId)
                .order('created_at', { ascending: false })
                .limit(30);

            if (error || !Array.isArray(data)) return [];
            const sellerIds = [...new Set(data.map((r) => r.seller_id).filter(Boolean))];
            const contactMap = new Map();
            await Promise.all(
                sellerIds.map(async (sId) => {
                    const c = await fetchAuthenticatedSellerContact(sId);
                    if (c) contactMap.set(sId, c);
                })
            );

            return data.map((row) => {
                const contact = contactMap.get(row.seller_id) || null;
                return {
                    ...row,
                    orderId: row.id,
                    seller_name: contact ? `${contact.prenom || ''} ${contact.nom || ''}`.trim() : 'Vendeur UIDT',
                    seller_phone: contact?.telephone || '',
                    seller_pavillon: contact?.pavillon || '',
                    seller_chambre: '',
                    seller_shop_name: contact?.shop_name || '',
                    date: row.created_at,
                };
            });
        } catch {
            return [];
        }
    }

    /**
     * Permet à un étudiant d'annuler sa commande si elle est toujours en attente (pending).
     * Utilise la RPC sécurisée `cancel_order_by_buyer` (compatible acheteurs invités sans compte).
     * Supporte un UUID, une référence (#CMD-...) ou un objet { orderId, reference, phone }.
     * @param {Object|string} params
     * @returns {Promise<Object>}
     */
    export async function cancelOrderByBuyer(params) {
        const orderIdOrRef = typeof params === 'object' && params !== null
            ? (params.orderId || params.id || params.reference)
            : params;
        const phone = typeof params === 'object' && params !== null
            ? (params.phone || params.buyer_phone || params.telephone || '')
            : '';

        if (!orderIdOrRef) throw new Error('Identifiant ou référence de commande requis.');

        const cleanTarget = String(orderIdOrRef).trim();

        // 1. Tentative d'annulation via la fonction RPC sécurisée (gère acheteurs anonymes & validation 'pending')
        try {
            const { data: rpcData, error: rpcErr } = await supabase.rpc('cancel_order_by_buyer', {
                p_reference_or_id: cleanTarget,
                p_phone: phone ? String(phone).trim() : '',
            });

            if (!rpcErr && rpcData) {
                if (!rpcData.success) {
                    throw new Error(rpcData.message || 'Impossible d’annuler cette commande.');
                }
                return rpcData;
            }

            // Si la RPC a retourné une erreur métier explicite (autre que fonction inexistante)
            if (rpcErr && !rpcErr.message?.includes('function') && !rpcErr.message?.includes('does not exist')) {
                console.warn('[OrderService] Erreur RPC cancel_order_by_buyer:', rpcErr);
                throw new Error(rpcErr.message);
            }
        } catch (rpcEx) {
            if (!rpcEx.message?.includes('function') && !rpcEx.message?.includes('does not exist')) {
                throw rpcEx;
            }
        }

        // 2. Repli direct si utilisateur authentifié ou si RLS le permet
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanTarget);

        // Contrôle d'état préalable : l'annulation par le client n'est plus faisable si la commande est en livraison ou livrée
        try {
            let check = supabase.from('orders').select('id, status, seller_phone');
            if (isUUID) check = check.eq('id', cleanTarget);
            else check = check.eq('reference', cleanTarget);
            const { data: existingOrd } = await check.maybeSingle();
            if (existingOrd) {
                if (existingOrd.status === 'shipped') {
                    throw new Error("Cette commande est déjà en cours de livraison et ne peut plus être annulée. Veuillez contacter directement le vendeur.");
                }
                if (existingOrd.status === 'delivered') {
                    throw new Error("Cette commande a déjà été livrée et ne peut plus être annulée.");
                }
            }
        } catch (checkErr) {
            if (checkErr.message?.includes('livraison') || checkErr.message?.includes('livrée')) {
                throw checkErr;
            }
        }

        let updatePayload = { status: 'cancelled', cancelled_by: 'buyer' };
        let query = supabase.from('orders').update(updatePayload).in('status', ['pending', 'confirmed', 'processing']);

        if (isUUID) {
            query = query.eq('id', cleanTarget);
        } else {
            query = query.eq('reference', cleanTarget);
        }

        let { data, error } = await query.select();

        if (error) {
            // Fallback gracieux si la colonne cancelled_by n'existe pas encore en base distante
            if (error.message?.includes('cancelled_by') || error.code === '42703') {
                let fallbackQuery = supabase.from('orders').update({ status: 'cancelled' }).in('status', ['pending', 'confirmed', 'processing']);
                if (isUUID) {
                    fallbackQuery = fallbackQuery.eq('id', cleanTarget);
                } else {
                    fallbackQuery = fallbackQuery.eq('reference', cleanTarget);
                }
                const fallbackRes = await fallbackQuery.select();
                if (fallbackRes.error) {
                    throw new Error(`Échec d'annulation de la commande: ${fallbackRes.error.message}`);
                }
                data = fallbackRes.data;
            } else {
                throw new Error(`Échec d'annulation de la commande: ${error.message}`);
            }
        }

        if (!data || data.length === 0) {
            throw new Error("Cette commande ne peut plus être annulée (déjà en livraison, livrée ou annulée).");
        }

        return data[0];
    }

    /**
     * Enregistre l'avis et la note d'un étudiant pour un vendeur après livraison.
     * @param {Object} reviewData
     * @param {string} reviewData.sellerId - UUID du marchand
     * @param {string} [reviewData.orderId] - UUID de la commande
     * @param {number} reviewData.rating - Note de 1 à 5
     * @param {string} [reviewData.comment] - Commentaire libre
     * @param {string} [reviewData.buyerName] - Nom de l'acheteur
     * @returns {Promise<Object>}
     */
    export async function submitOrderReview({ sellerId, orderId = null, rating, comment = '', buyerName = '' }) {
        return submitReview({ sellerId, orderId, rating, comment, buyerName });
    }

    export { confirmOrderReceiptByBuyer };

    export default {
        createOrder,
        buildOrderPayload,
        generateOrderReference,
        syncPendingOrders,
        getPendingOfflineOrders,
        fetchLiveOrderStatus,
        fetchBuyerOrders,
        cancelOrderByBuyer,
        submitOrderReview,
        confirmOrderReceiptByBuyer,
    };
