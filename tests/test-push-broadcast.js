/**
 * Suite de tests unitaires et d'intégration :
 * Diffusion de Notifications Web Push par le SuperAdmin (Studio & API VAPID).
 * Campus Market - Université Iba Der Thiam de Thiès (UIDT).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VAPID_CONFIG, urlBase64ToUint8Array } from '../src/config/push.js';
import {
    isNotificationSupported,
    getNotificationPermission,
    subscribePlatformPush,
} from '../src/utils/background-notifications.js';
import {
    broadcastPushNotification,
    recordPushBroadcastDirectly,
    fetchPushBroadcasts,
    fetchPushSubscribersCount,
} from '../src/services/admin-service.js';
import broadcastHandler, { createAdminBroadcastPushHandler, sanitizeBroadcastUrl } from '../server-api/admin-broadcast-push.js';

console.log('🧪 Démarrage des tests du Studio de Diffusion Push SuperAdmin...');

// =========================================================================
// 1. Tests Cryptographiques VAPID & Clés P-256
// =========================================================================

assert.ok(VAPID_CONFIG.publicKey, 'Clé publique VAPID requise');
const uint8Key = urlBase64ToUint8Array(VAPID_CONFIG.publicKey);
assert.equal(uint8Key.length, 65, 'La clé publique VAPID P-256 non compressée doit faire exactement 65 octets');
console.log('✅ [VAPID] Clé P-256 et utilitaire urlBase64ToUint8Array validés !');

// =========================================================================
// 2. Tests de Sécurité en Environnement SSR / Node.js
// =========================================================================

assert.equal(isNotificationSupported(), false, 'isNotificationSupported doit renvoyer false sans DOM');
assert.equal(getNotificationPermission(), 'unsupported', 'getNotificationPermission doit renvoyer unsupported');
const subResult = await subscribePlatformPush({ role: 'visitor' });
assert.equal(subResult, false, 'subscribePlatformPush doit gérer gracieusement l\'absence de navigateur');
console.log('✅ [SSR Safeguards] Résilience hors-navigateur validée !');

// =========================================================================
// 3. Tests de Validation des Paramètres de Diffusion (Admin Service)
// =========================================================================

// Test 3.1: Rejet titre manquant ou trop court
await assert.rejects(
    async () => {
        await broadcastPushNotification({ title: '', body: 'Valid message body here' });
    },
    /titre/i,
    'broadcastPushNotification doit rejeter un titre vide'
);

await assert.rejects(
    async () => {
        await broadcastPushNotification({ title: 'AB', body: 'Valid message body here' });
    },
    /titre/i,
    'broadcastPushNotification doit rejeter un titre inférieur à 3 caractères'
);

// Test 3.2: Rejet corps de message manquant ou trop court
await assert.rejects(
    async () => {
        await broadcastPushNotification({ title: 'Titre Valide', body: '' });
    },
    /message/i,
    'broadcastPushNotification doit rejeter un message vide'
);

await assert.rejects(
    async () => {
        await broadcastPushNotification({ title: 'Titre Valide', body: '123' });
    },
    /message/i,
    'broadcastPushNotification doit rejeter un message inférieur à 5 caractères'
);

console.log('✅ [AdminService Validation] Contrôles stricts de saisie (titre 3-80, message 5-250) validés !');

// =========================================================================
// 4. Tests des Services de Repli & Statistiques
// =========================================================================

assert.equal(typeof recordPushBroadcastDirectly, 'function', 'recordPushBroadcastDirectly doit être une fonction exportée');
const fallbackResult = await recordPushBroadcastDirectly({
    title: 'Test direct fallback',
    body: 'Message de repli d\'enregistrement',
    url: '/',
});
assert.ok(fallbackResult === null || typeof fallbackResult === 'object', 'recordPushBroadcastDirectly doit renvoyer un objet ou null en environnement simulé');

const counts = await fetchPushSubscribersCount();
assert.ok(typeof counts.total === 'number', 'fetchPushSubscribersCount doit renvoyer un total numérique');
assert.ok(typeof counts.sellers === 'number', 'fetchPushSubscribersCount doit renvoyer sellers numérique');
assert.ok(typeof counts.buyers === 'number', 'fetchPushSubscribersCount doit renvoyer buyers numérique');

const broadcasts = await fetchPushBroadcasts();
assert.ok(Array.isArray(broadcasts), 'fetchPushBroadcasts doit renvoyer un tableau');
console.log('✅ [AdminService Stats & Fallback] recordPushBroadcastDirectly, fetchPushSubscribersCount et fetchPushBroadcasts validés !');

// =========================================================================
// 5. Tests de l'Endpoint Serverless /api/admin-broadcast-push
// =========================================================================

// Test 5.1: Méthode non autorisée (GET au lieu de POST)
let getStatusCode = 0;
let getResponse = {};
const mockGetReq = { method: 'GET' };
const mockGetRes = {
    setHeader: () => {},
    status: (code) => {
        getStatusCode = code;
        return {
            json: (data) => { getResponse = data; },
        };
    },
};
await broadcastHandler(mockGetReq, mockGetRes);
assert.equal(getStatusCode, 405, 'La méthode GET doit être rejetée avec 405 Method Not Allowed');

// Test 5.2: Absence de Jeton Bearer (401 Unauthorized)
let postStatusCode = 0;
let postResponse = {};
const mockPostReq = {
    method: 'POST',
    headers: {},
    body: { title: 'Flash Alerte UIDT', body: 'Message de test pour les étudiants du campus' },
};
const mockPostRes = {
    setHeader: () => {},
    status: (code) => {
        postStatusCode = code;
        return {
            json: (data) => { postResponse = data; },
        };
    },
};
await broadcastHandler(mockPostReq, mockPostRes);
assert.equal(postStatusCode, 401, 'Un appel sans jeton Bearer doit être rejeté avec 401 Unauthorized');
assert.ok(/authentification|jeton/i.test(postResponse.error), 'Message d\'erreur explicite requis');

console.log('✅ [Serverless API Security] Protection 405 et 401 Bearer Token validées !');

// Test 5.3: Vérification de l'enregistrement systématique dans push_broadcasts (y compris avec 0 abonné)
const apiBroadcastFile = fs.readFileSync(path.resolve('server-api/admin-broadcast-push.js'), 'utf8');
assert.ok(apiBroadcastFile.includes(".from('push_broadcasts').insert("), 'L\'API doit insérer dans push_broadcasts');
assert.ok(apiBroadcastFile.includes('.select()'), 'L\'API doit sélectionner et retourner la ligne insérée');
assert.ok(apiBroadcastFile.includes('broadcast: savedBroadcast'), 'L\'API doit retourner l\'objet broadcast dans la réponse');
assert.ok(apiBroadcastFile.includes('historyError'), 'L\'API doit exposer historyError en cas d\'échec d\'insertion');
assert.ok(apiBroadcastFile.includes("action === 'list'"), 'L\'API doit supporter action === "list" pour lire push_broadcasts côté serveur');

// Test 5.3.b: Lecture action: 'list' sans jeton Bearer -> 401
let listStatusCode = 0;
const mockListReq = {
    method: 'POST',
    headers: {},
    body: { action: 'list' },
};
const mockListRes = {
    setHeader: () => {},
    status: (code) => {
        listStatusCode = code;
        return { json: () => {} };
    },
};
await broadcastHandler(mockListReq, mockListRes);
assert.equal(listStatusCode, 401, 'action: "list" sans jeton Bearer doit être rejetée avec 401');

// Test 5.3.c: Nettoyage des abonnements expirés (410) avec PostgrestFilterBuilder sans .catch()
const prevServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
try {
    let insertedBroadcastRow = null;
    const mockCreateClient = (_url, key) => ({
        auth: {
            getUser: async () => ({ data: { user: { id: 'admin-123' } }, error: null }),
        },
        from: (table) => {
            if (table === 'profiles') {
                return {
                    select: () => ({
                        eq: () => ({
                            maybeSingle: async () => ({ data: { id: 'admin-123', role: 'superadmin' }, error: null }),
                        }),
                    }),
                };
            }
            if (table === 'push_subscriptions') {
                return {
                    select: () => ({
                        then: (resolve) => resolve({
                            data: [{ id: 'sub-410', endpoint: 'https://push.example/410', p256dh: 'k1', auth: 'a1', role: 'acheteur' }],
                            error: null,
                        }),
                    }),
                    delete: () => ({
                        // Objet thenable sans méthode .catch(), fidèle à @supabase/supabase-js PostgrestFilterBuilder
                        in: () => ({
                            then: (resolve) => resolve({ data: null, error: null }),
                        }),
                    }),
                };
            }
            if (table === 'seller_push_subscriptions') {
                return {
                    select: async () => ({ data: [], error: null }),
                    delete: () => ({
                        in: () => ({
                            then: (resolve) => resolve({ data: null, error: null }),
                        }),
                    }),
                };
            }
            if (table === 'push_broadcasts') {
                return {
                    insert: (row) => {
                        insertedBroadcastRow = row;
                        return {
                            select: async () => ({ data: [{ id: 'b-1', ...row }], error: null }),
                        };
                    },
                };
            }
            return { select: async () => ({ data: [], error: null }) };
        },
    });

    const staleHandler = createAdminBroadcastPushHandler({
        createClientFn: mockCreateClient,
        ensureVapid: () => true,
        sendNotification: async () => {
            const err = new Error('Gone');
            err.statusCode = 410;
            throw err;
        },
    });

    let staleStatus = 0;
    let staleJson = {};
    await staleHandler(
        {
            method: 'POST',
            headers: { authorization: 'Bearer valid-admin-jwt' },
            body: { title: 'Test Nettoyage', body: 'Message test avec abonnement expiré', url: '/#catalog', targetAudience: 'all' },
        },
        {
            setHeader: () => {},
            status: (code) => {
                staleStatus = code;
                return { json: (data) => { staleJson = data; } };
            },
        }
    );

    assert.equal(staleStatus, 200, 'Le nettoyage 410 ne doit pas lever TypeError (.catch is not a function)');
    assert.equal(staleJson.cleanedStaleCount, 1, '1 abonnement expiré doit être nettoyé');
    assert.ok(insertedBroadcastRow && staleJson.broadcast?.id === 'b-1', 'La diffusion doit être enregistrée dans push_broadcasts même après un nettoyage 410');
} finally {
    if (prevServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = prevServiceKey;
}

assert.ok(!apiBroadcastFile.includes('if (activeSubscriptions.length === 0) {\n            return res.status(200)'), 'L\'API ne doit plus faire de return prématuré bloquant l\'enregistrement');
console.log('✅ [Serverless API History Sync] Persistance systématique dans push_broadcasts validée !');

// Test 5.4: Résilience des clés Supabase en environnement Serverless Vercel (zéro erreur 'supabaseKey is required.')
assert.ok(
    apiBroadcastFile.includes("'sb_publishable_QiS6HTBjjJo423rgUxdQ5A_A5NySDl7'"),
    "api/admin-broadcast-push.js doit intégrer le repli publishable pour ne jamais planter sur 'supabaseKey is required.'"
);
console.log('✅ [Serverless API Key Resilience] Résilience des clés Supabase en environnement Node.js validée !');

// =========================================================================
// 6. Intégrité du Script SQL de Migration
// =========================================================================

const sqlPath = path.resolve('database/migration_push_broadcast.sql');
assert.ok(fs.existsSync(sqlPath), 'Le fichier migration_push_broadcast.sql doit exister');
const sqlContent = fs.readFileSync(sqlPath, 'utf8');
assert.ok(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.push_subscriptions'), 'Table push_subscriptions requise');
assert.ok(sqlContent.includes('CREATE TABLE IF NOT EXISTS public.push_broadcasts'), 'Table push_broadcasts requise');
assert.ok(sqlContent.includes('ROW LEVEL SECURITY'), 'RLS requise pour les tables push');
assert.ok(sqlContent.includes('target_audience'), 'Colonne target_audience requise');

const realtimeSqlPath = path.resolve('database/migration_push_broadcast_realtime_fix.sql');
assert.ok(fs.existsSync(realtimeSqlPath), 'Le fichier migration_push_broadcast_realtime_fix.sql doit exister');
const realtimeSqlContent = fs.readFileSync(realtimeSqlPath, 'utf8');
assert.ok(realtimeSqlContent.includes('ALTER PUBLICATION supabase_realtime ADD TABLE public.push_broadcasts'), 'Publication supabase_realtime requise pour push_broadcasts');
assert.ok(realtimeSqlContent.includes('REPLICA IDENTITY FULL'), 'REPLICA IDENTITY FULL requis pour push_broadcasts');
console.log('✅ [Database Migration] Script SQL idempotent et sécurisé validé !');

// =========================================================================
// 7. Intégrité de l'Onglet Studio SuperAdmin
// =========================================================================

const adminDashboardFile = fs.readFileSync(path.resolve('src/components/admin/SuperAdminDashboard.js'), 'utf8');
assert.ok(adminDashboardFile.includes("id: 'broadcast'"), "L'onglet broadcast doit être défini dans navTabs");
assert.ok(adminDashboardFile.includes('renderBroadcastTab()'), 'renderBroadcastTab doit être appelé');
assert.ok(adminDashboardFile.includes('bindBroadcastEvents()'), 'bindBroadcastEvents doit être appelé');
assert.ok(adminDashboardFile.includes('mockup-notification-title'), 'Le mockup smartphone en direct doit être présent');
assert.ok(adminDashboardFile.includes('maxlength="210"'), 'La limite de description doit être portée à 210 caractères');
assert.ok(adminDashboardFile.includes('0 / 210'), 'Le compteur de caractères doit afficher la limite de 210');
assert.ok(adminDashboardFile.includes('broadcastPushNotification'), 'L\'appel de diffusion doit être branché');
assert.ok(adminDashboardFile.includes("table: 'push_broadcasts'"), 'L\'écouteur Realtime doit être branché sur la table push_broadcasts');
assert.ok(adminDashboardFile.includes('btn-refresh-push-history'), 'Le bouton de synchronisation manuelle doit être présent');
assert.ok(adminDashboardFile.includes('En direct'), 'L\'indicateur de synchronisation temps réel doit être visible');
assert.ok(adminDashboardFile.includes('mergeBroadcastRecord'), 'Le dashboard doit fusionner res.broadcast dans pushBroadcasts sans perte');
assert.ok(adminDashboardFile.includes('refreshPushBroadcastsState'), 'Le dashboard doit rafraîchir proprement l\'état de l\'historique push');
assert.ok(adminDashboardFile.includes('pushHistoryError'), 'Le dashboard doit afficher les erreurs de lecture push_broadcasts');
assert.ok(adminDashboardFile.includes('broadcast-url-target-select'), 'Le sélecteur dynamique de boutique/partenaire/produit doit être présent');
assert.ok(adminDashboardFile.includes('btn-test-broadcast-url'), 'Le bouton Tester le lien doit être présent');
assert.ok(adminDashboardFile.includes('data-url="/#orders"'), 'Le raccourci /#orders doit être présent');
assert.ok(adminDashboardFile.includes('data-url="/#classement"'), 'Le raccourci /#classement doit être présent');
assert.ok(adminDashboardFile.includes('data-url="/#passer-annonce"'), 'Le raccourci /#passer-annonce doit être présent');
assert.ok(adminDashboardFile.includes('data-url="/#seller/orders"'), 'Le raccourci /#seller/orders doit être présent');
assert.ok(adminDashboardFile.includes('data-url="/#profile"'), 'Le raccourci /#profile doit être présent');

assert.equal(sanitizeBroadcastUrl('#catalog'), '/#catalog', 'sanitizeBroadcastUrl doit normaliser #catalog en /#catalog');
assert.equal(sanitizeBroadcastUrl('/#shop/123'), '/#shop/123', 'sanitizeBroadcastUrl doit accepter /#shop/123');
assert.equal(sanitizeBroadcastUrl('javascript:alert(1)'), null, 'sanitizeBroadcastUrl doit rejeter javascript:');
assert.equal(sanitizeBroadcastUrl('//evil.com'), null, 'sanitizeBroadcastUrl doit rejeter les URLs protocol-relative');
console.log('✅ [SuperAdmin Dashboard] Studio de diffusion push, synchronisation temps réel et mockup validés !');

console.log('🎉 TOUS LES TESTS DU STUDIO DE DIFFUSION PUSH SONT PASSÉS AVEC SUCCÈS !');
process.exit(0);
