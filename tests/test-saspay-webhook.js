/**
 * Tests unitaires : Sécurité, Idempotence & Automatisation Webhook SasPay + Scan Anti-Secrets
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebhookHandler } from '../server-api/webhook-saspay.js';
import { createSubscriptionCheckoutHandler } from '../server-api/create-subscription-checkout.js';
import { scanContentForSecrets, runSecretScan } from '../scripts/verify-no-secrets.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function createMockReqRes({ method = 'POST', body = {}, headers = {} } = {}) {
    let statusCode = 200;
    let jsonBody = null;
    const allowedHeaders = {};

    const res = {
        setHeader(k, v) {
            allowedHeaders[k] = v;
        },
        status(code) {
            statusCode = code;
            return this;
        },
        json(data) {
            jsonBody = data;
            return this;
        },
    };

    const req = { method, body, headers };
    return { req, res, getStatus: () => statusCode, getBody: () => jsonBody, allowedHeaders };
}

function createMockSupabase(initialTables = {}) {
    const db = {
        seller_payments: [...(initialTables.seller_payments || [])],
        profiles: [...(initialTables.profiles || [])],
        advertisements: [...(initialTables.advertisements || [])],
        audit_logs: [...(initialTables.audit_logs || [])],
        seller_push_subscriptions: [...(initialTables.seller_push_subscriptions || [])],
        push_subscriptions: [...(initialTables.push_subscriptions || [])],
    };

    return {
        db,
        from(table) {
            const state = { filters: [], orderBy: null, limitVal: null };

            const applyFilters = () => {
                let rows = db[table] || [];
                for (const f of state.filters) {
                    rows = rows.filter((r) => r[f.col] === f.val);
                }
                if (state.orderBy) {
                    const { col, asc } = state.orderBy;
                    rows = [...rows].sort((a, b) => {
                        if (a[col] === b[col]) return 0;
                        return asc ? (a[col] > b[col] ? 1 : -1) : (a[col] < b[col] ? 1 : -1);
                    });
                }
                if (state.limitVal !== null) {
                    rows = rows.slice(0, state.limitVal);
                }
                return rows;
            };

            const queryBuilder = {
                select() {
                    return queryBuilder;
                },
                eq(col, val) {
                    state.filters.push({ col, val });
                    return queryBuilder;
                },
                order(col, opts = {}) {
                    state.orderBy = { col, asc: opts.ascending !== false };
                    return queryBuilder;
                },
                limit(n) {
                    state.limitVal = n;
                    return queryBuilder;
                },
                async maybeSingle() {
                    const rows = applyFilters();
                    return { data: rows[0] || null, error: null };
                },
                then(resolve) {
                    return Promise.resolve({ data: applyFilters(), error: null }).then(resolve);
                },
                insert(payload) {
                    const rows = Array.isArray(payload) ? payload : [payload];
                    for (const row of rows) {
                        db[table].push({ id: row.id || `row_${db[table].length + 1}`, ...row });
                    }
                    return Promise.resolve({ data: rows, error: null });
                },
                update(patch) {
                    return {
                        eq(col, val) {
                            for (const row of db[table]) {
                                if (row[col] === val) {
                                    Object.assign(row, patch);
                                }
                            }
                            return Promise.resolve({ data: null, error: null });
                        },
                    };
                },
                delete() {
                    return {
                        in(col, vals) {
                            db[table] = db[table].filter((r) => !vals.includes(r[col]));
                            return Promise.resolve({ data: null, error: null });
                        },
                    };
                },
            };
            return queryBuilder;
        },
    };
}

console.log('🧪 Démarrage des tests Webhook SasPay & Scan Anti-Secrets...\n');

// 1. Scan anti-secrets
const fakeLeak = "const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'super_secret_fallback_value';";
const leakFindings = scanContentForSecrets(fakeLeak, 'api/fake.js');
assert.equal(leakFindings.length, 1, 'Le scanner doit détecter un fallback secret interdit');

const fakeSbSecret = "const key = '" + "sb_secret_" + "1234567890abcdef123456';";
const sbLeakFindings = scanContentForSecrets(fakeSbSecret, 'api/fake.js');
assert.equal(sbLeakFindings.length, 1, 'Le scanner doit détecter une clé sb_secret_ en dur');

const cleanScan = runSecretScan();
assert.equal(cleanScan.violations.length, 0, 'Le dépôt suivi par Git ne doit contenir aucune fuite ni fichier sensible');
console.log(`✅ [AntiSecrets] Scanner validé (${cleanScan.scannedCount} fichiers suivis propres)`);

// 2. Configuration vercel.json : routage Next.js natif (sans capture de /api/) ou exclusion explicite SPA
const vercelJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
const hasApiExclusionRewrite = vercelJson.rewrites?.some((r) => r.source.includes('(?!api/)'));
const hasCatchAllRewrite = vercelJson.rewrites?.some((r) => r.source === '/(.*)' || r.source === '/:path*');
const isSafeNextJsRouting = vercelJson.framework === 'nextjs' && !hasCatchAllRewrite;
assert.ok(isSafeNextJsRouting || hasApiExclusionRewrite, 'vercel.json doit utiliser Next.js sans intercepter /api/* ou exclure /api/ du rewrite SPA');
console.log(isSafeNextJsRouting ? '✅ [Vercel] Routage Next.js natif (/api/* préservé)' : '✅ [Vercel] Rewrite SPA exclut bien /api/*');

// 3. Tarifs alignés dans create-subscription-checkout.js (1000 / 2000 FCFA)
const prevSaspaySecret = process.env.SASPAY_SECRET_KEY;
delete process.env.SASPAY_SECRET_KEY;
const checkoutAuthDb = {
    profiles: [{ id: 'seller-1', role: 'vendeur' }],
};
const checkoutHandlerWithAuth = createSubscriptionCheckoutHandler({
    createClientFn: () => ({
        auth: {
            async getUser(token) {
                if (token === 'valid_seller_token') {
                    return { data: { user: { id: 'seller-1', email: 'vendeur@univ-thies.sn' } }, error: null };
                }
                return { data: { user: null }, error: { message: 'Invalid token' } };
            },
        },
        from(table) {
            return {
                select() { return this; },
                eq(col, val) { this._val = val; this._col = col; return this; },
                async maybeSingle() {
                    const row = (checkoutAuthDb[table] || []).find((r) => r[this._col] === this._val) || null;
                    return { data: row, error: null };
                },
            };
        },
    }),
});
const checkoutPro = createMockReqRes({
    body: { sellerId: 'seller-1', plan: 'starter', operator: 'wave' },
    headers: { authorization: 'Bearer valid_seller_token' },
});
await checkoutHandlerWithAuth(checkoutPro.req, checkoutPro.res);
assert.equal(checkoutPro.getStatus(), 200);
assert.equal(checkoutPro.getBody().amount, '1000.00', 'Pack Pro doit coûter 1000.00 FCFA');

const checkoutBiz = createMockReqRes({
    body: { sellerId: 'seller-1', plan: 'business', operator: 'om' },
    headers: { authorization: 'Bearer valid_seller_token' },
});
await checkoutHandlerWithAuth(checkoutBiz.req, checkoutBiz.res);
assert.equal(checkoutBiz.getStatus(), 200);
assert.equal(checkoutBiz.getBody().amount, '2000.00', 'Pack Business doit coûter 2000.00 FCFA');
if (prevSaspaySecret !== undefined) process.env.SASPAY_SECRET_KEY = prevSaspaySecret;
console.log('✅ [Checkout] Tarifs 1 000 FCFA / 2 000 FCFA alignés');

// 4. Tests Webhook SasPay (405, 401, fail-fast 500, activation + audit + push, idempotence)
const prevEnv = {
    SASPAY_WEBHOOK_SECRET: process.env.SASPAY_WEBHOOK_SECRET,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    NODE_ENV: process.env.NODE_ENV,
};

const webhookSecret = 'test_saspay_webhook_secret_unit';
process.env.SASPAY_WEBHOOK_SECRET = webhookSecret;
process.env.NODE_ENV = 'production';

const mockDb = createMockSupabase({
    profiles: [{ id: 'seller-1', subscription_status: 'inactive', subscription_plan: 'decouverte', max_products: 1 }],
    seller_payments: [
        {
            id: 'pay-pending-1',
            seller_id: 'seller-1',
            provider_session_id: 'sess_unit_1000',
            status: 'pending',
            metadata: { mode: 'checkout_session' },
        },
    ],
    advertisements: [{ id: 'ad-1', seller_id: 'seller-1', status: 'paiement_en_attente' }],
    seller_push_subscriptions: [
        {
            id: 'sub-1',
            seller_id: 'seller-1',
            endpoint: 'https://push.example.com/sub-1',
            p256dh: 'BOp8dummykey',
            auth: 'authsecret',
        },
    ],
});

const sentPushes = [];
const handler = createWebhookHandler({
    createSupabaseClient: () => mockDb,
    sendNotification: async (cfg, payload) => {
        sentPushes.push({ cfg, payload: JSON.parse(payload) });
    },
});

// 4a. GET rejeté en 405
const getCtx = createMockReqRes({ method: 'GET' });
await handler(getCtx.req, getCtx.res);
assert.equal(getCtx.getStatus(), 405, 'GET sur webhook doit renvoyer 405');

// 4b. Signature absente / invalide rejetée en 401
const payloadSub = {
    event: 'transaction.success',
    data: {
        id: 'tx_unit_1000',
        session_id: 'sess_unit_1000',
        status: 'SUCCESS',
        amount: 1000,
        payment_method: 'wave_sn',
        metadata: { seller_id: 'seller-1', plan: 'starter' },
    },
};
const noSigCtx = createMockReqRes({ body: payloadSub });
await handler(noSigCtx.req, noSigCtx.res);
assert.equal(noSigCtx.getStatus(), 401, 'Requête sans signature doit être rejetée en 401');

// 4c. Fail-fast 500 si SUPABASE_SERVICE_ROLE_KEY absent
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const rawSub = JSON.stringify(payloadSub);
const sigSub = crypto.createHmac('sha256', webhookSecret).update(rawSub).digest('hex');
const noKeyCtx = createMockReqRes({ body: rawSub, headers: { 'x-webhook-signature': sigSub } });
await handler(noKeyCtx.req, noKeyCtx.res);
assert.equal(noKeyCtx.getStatus(), 500, 'Absence de SUPABASE_SERVICE_ROLE_KEY doit échouer en 500 (fail-fast)');

// 4d. Activation abonnement + update pending -> success + audit_logs + Web Push vendeur
process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy_service_role_for_mock';
const validP256Public = 'BHqBPmVryy2hCYhoRicHjMK-mKP7d211SBwUOVaVxnXBU52ljxIAPCNGuw9fMJjqqC9O_iaBvhNgpoyALrci3w4';
const testVapidKeys = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
process.env.VAPID_PUBLIC_KEY = validP256Public;
process.env.VAPID_PRIVATE_KEY = testVapidKeys.privateKey.export({ type: 'pkcs8', format: 'der' }).subarray(-32).toString('base64url');

const okCtx = createMockReqRes({ body: rawSub, headers: { 'x-webhook-signature': sigSub } });
await handler(okCtx.req, okCtx.res);
assert.equal(okCtx.getStatus(), 200);
assert.equal(okCtx.getBody().activated, true);
assert.equal(mockDb.db.profiles[0].subscription_status, 'active');
assert.equal(mockDb.db.profiles[0].max_products, 5);
assert.equal(mockDb.db.seller_payments.length, 1, 'La ligne pending existante doit être mise à jour sans doublon');
assert.equal(mockDb.db.seller_payments[0].status, 'success');
assert.equal(mockDb.db.audit_logs.length, 1, 'L’activation abonnement doit être tracée dans audit_logs');
assert.equal(mockDb.db.audit_logs[0].action, 'ABONNEMENT_SASPAY_AUTO');
assert.equal(sentPushes.length, 1, 'Une notification push vendeur doit être envoyée');

// 4e. Idempotence : 2e envoi identique ignoré proprement
const dupCtx = createMockReqRes({ body: rawSub, headers: { 'x-webhook-signature': sigSub } });
await handler(dupCtx.req, dupCtx.res);
assert.equal(dupCtx.getStatus(), 200);
assert.equal(dupCtx.getBody().already_processed, true, 'Le 2e webhook identique doit retourner already_processed');
assert.equal(mockDb.db.audit_logs.length, 1, 'Aucun doublon audit_logs en cas de retry');
assert.equal(sentPushes.length, 1, 'Aucun doublon de notification push en cas de retry');

// 4f. Publication automatique Annonce (250 FCFA) avec timestamp signé
const payloadAd = {
    event: 'transaction.success',
    data: {
        id: 'tx_unit_ad_250',
        status: 'SUCCESS',
        amount: 250,
        metadata: { seller_id: 'seller-1', type: 'advertisement', ad_id: 'ad-1' },
    },
};
const ts = '1732840000';
const rawAd = JSON.stringify(payloadAd);
const sigAd = crypto.createHmac('sha256', webhookSecret).update(`${ts}.${rawAd}`).digest('hex');
const adCtx = createMockReqRes({
    body: rawAd,
    headers: { 'x-webhook-signature': sigAd, 'x-webhook-timestamp': ts },
});
await handler(adCtx.req, adCtx.res);
assert.equal(adCtx.getStatus(), 200);
assert.equal(adCtx.getBody().published, true);
assert.equal(mockDb.db.advertisements[0].status, 'publiee');
assert.equal(sentPushes.length, 2, 'Le vendeur doit être notifié de la publication de son annonce');

// Restauration env
for (const [k, v] of Object.entries(prevEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
}

console.log('✅ [Webhook] HMAC, fail-fast, idempotence, audit_logs, annonce 250F & push vendeur validés');
console.log('\n🎉 TOUS LES TESTS WEBHOOK SASPAY & ANTI-SECRETS ONT RÉUSSI !');
