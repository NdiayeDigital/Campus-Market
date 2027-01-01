/**
 * Suite de tests de sécurité (Durcissement P0 / P1 / P2) - Campus Market UIDT
 * Vérifie :
 * - P0 : Verrouillage RLS Web Push + anti-spam /api/send-order-push avec preuve de commande DB
 * - P1 : Auth Bearer + propriété sur checkout/verify, R2 anti-XSS SVG + rôle + casse dossier,
 *        admin-reset-password fail-closed + audit_logs, admin-broadcast-push validation URL + fail-fast
 * - P2 : CSP Report-Only dans vercel.json et rel="noopener noreferrer" sur tous les liens target="_blank"
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createSendOrderPushHandler } from '../server-api/send-order-push.js';
import { createSubscriptionCheckoutHandler } from '../server-api/create-subscription-checkout.js';
import { createVerifyPaymentHandler } from '../server-api/verify-payment.js';
import { createGetR2UploadUrlHandler } from '../server-api/get-r2-upload-url.js';
import { createAdminResetPasswordHandler, generateTemporaryPassword } from '../server-api/admin-reset-password.js';
import { createAdminBroadcastPushHandler, sanitizeBroadcastUrl } from '../server-api/admin-broadcast-push.js';
import { validatePasswordStrength, sanitizeSafeUrl } from '../src/utils/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function createMockReqRes({ method = 'POST', body = {}, headers = {} } = {}) {
    let statusCode = 200;
    let jsonBody = null;
    const res = {
        setHeader() {},
        status(code) {
            statusCode = code;
            return this;
        },
        json(data) {
            jsonBody = data;
            return this;
        },
    };
    return { req: { method, body, headers }, res, getStatus: () => statusCode, getBody: () => jsonBody };
}

function createMockSupabase(initial = {}) {
    const db = {
        profiles: [...(initial.profiles || [])],
        orders: [...(initial.orders || [])],
        seller_payments: [...(initial.seller_payments || [])],
        advertisements: [...(initial.advertisements || [])],
        seller_push_subscriptions: [...(initial.seller_push_subscriptions || [])],
        push_subscriptions: [...(initial.push_subscriptions || [])],
        push_broadcasts: [...(initial.push_broadcasts || [])],
        audit_logs: [...(initial.audit_logs || [])],
    };

    const usersByToken = initial.usersByToken || {};
    const adminPasswordUpdates = [];

    const makeClient = (_url, _key, opts = {}) => {
        const authHeader = opts?.global?.headers?.Authorization || '';
        const clientToken = authHeader.replace(/^Bearer\s+/i, '').trim();

        return {
            db,
            adminPasswordUpdates,
            auth: {
                async getUser(t) {
                    const user = usersByToken[t || clientToken];
                    return user ? { data: { user }, error: null } : { data: { user: null }, error: { message: 'Invalid' } };
                },
                admin: {
                    async updateUserById(uid, attrs) {
                        adminPasswordUpdates.push({ uid, attrs });
                        return { data: { user: { id: uid } }, error: null };
                    },
                },
            },
            from(table) {
                const filters = [];
                const apply = () => {
                    let rows = db[table] || [];
                    for (const f of filters) {
                        rows = rows.filter((r) => r[f.col] === f.val);
                    }
                    return rows;
                };
                const q = {
                    select() { return q; },
                    eq(col, val) { filters.push({ col, val }); return q; },
                    or() { return q; },
                    order() { return q; },
                    limit() { return q; },
                    in() { return q; },
                    async maybeSingle() {
                        const rows = apply();
                        return { data: rows[0] || null, error: null };
                    },
                    then(resolve) {
                        return Promise.resolve({ data: apply(), error: null }).then(resolve);
                    },
                    insert(payload) {
                        const rows = Array.isArray(payload) ? payload : [payload];
                        const inserted = rows.map((r, idx) => {
                            const row = { id: r.id || `row_${db[table].length + idx + 1}`, ...r };
                            db[table].push(row);
                            return row;
                        });
                        return {
                            select() { return Promise.resolve({ data: inserted, error: null }); },
                            then(resolve) { return Promise.resolve({ data: inserted, error: null }).then(resolve); },
                        };
                    },
                    upsert(payload) {
                        const row = { id: `ups_${db[table].length + 1}`, ...payload };
                        db[table].push(row);
                        return Promise.resolve({ data: [row], error: null });
                    },
                    update(patch) {
                        return {
                            eq(col, val) {
                                for (const row of db[table]) {
                                    if (row[col] === val) Object.assign(row, patch);
                                }
                                return Promise.resolve({ data: null, error: null });
                            },
                        };
                    },
                    delete() {
                        return {
                            in() { return Promise.resolve({ data: null, error: null }); },
                        };
                    },
                };
                return q;
            },
        };
    };

    return { db, adminPasswordUpdates, makeClient };
}

const prevEnv = {
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
};

console.log('🛡️ Démarrage des tests de durcissement sécurité (P0 / P1 / P2)...\n');

// ---------------------------------------------------------------------------
// 1. P0 : Anti-spam /api/send-order-push (preuve commande DB + fail-fast)
// ---------------------------------------------------------------------------
const recentIso = new Date().toISOString();
const oldIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
const pushMock = createMockSupabase({
    orders: [
        {
            id: 'ord-1',
            reference: 'CMD-REAL-01',
            seller_id: 'seller-A',
            price: 2500,
            buyer_name: 'Awa Diop',
            delivery_address: 'Pavillon C, Chambre 12',
            status: 'pending',
            created_at: recentIso,
        },
        {
            id: 'ord-old',
            reference: 'CMD-OLD-01',
            seller_id: 'seller-A',
            price: 1000,
            status: 'pending',
            created_at: oldIso,
        },
    ],
    seller_push_subscriptions: [
        { id: 'sp-1', seller_id: 'seller-A', endpoint: 'https://push.test/seller-a', p256dh: 'p', auth: 'a' },
    ],
});
const deliveredOrderPushes = [];
const orderPushHandler = createSendOrderPushHandler({
    createClientFn: pushMock.makeClient,
    ensureVapid: () => true,
    sendNotification: async (_cfg, payload) => {
        deliveredOrderPushes.push(JSON.parse(payload));
    },
});

// 1a. Rejet 400 sans orderReference
const noRef = createMockReqRes({ body: { sellerId: 'seller-A' } });
await orderPushHandler(noRef.req, noRef.res);
assert.equal(noRef.getStatus(), 400, 'send-order-push doit exiger orderReference');

// 1b. Fail-fast 500 sans SUPABASE_SERVICE_ROLE_KEY
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
const noKeyPush = createMockReqRes({ body: { sellerId: 'seller-A', orderReference: 'CMD-REAL-01' } });
await orderPushHandler(noKeyPush.req, noKeyPush.res);
assert.equal(noKeyPush.getStatus(), 500, 'send-order-push doit échouer en 500 sans service_role');

// 1c. Rejet 403 si fausse commande (anti-spam)
process.env.SUPABASE_SERVICE_ROLE_KEY = 'dummy_service_key';
const fakeOrderPush = createMockReqRes({
    body: { sellerId: 'seller-A', orderReference: 'CMD-FAKE-999', buyerName: 'Spammer', totalPrice: 999999 },
});
await orderPushHandler(fakeOrderPush.req, fakeOrderPush.res);
assert.equal(fakeOrderPush.getStatus(), 403, 'send-order-push doit rejeter une référence de commande inexistante');

// 1d. Rejet 403 si commande trop ancienne
const oldOrderPush = createMockReqRes({ body: { sellerId: 'seller-A', orderReference: 'CMD-OLD-01' } });
await orderPushHandler(oldOrderPush.req, oldOrderPush.res);
assert.equal(oldOrderPush.getStatus(), 403, 'send-order-push doit rejeter une commande expirée (> 1h)');

// 1e. Succès avec valeurs réelles issues de DB (ignore les champs falsifiés)
const realOrderPush = createMockReqRes({
    body: { sellerId: 'seller-A', orderReference: 'CMD-REAL-01', buyerName: 'Spoofed', totalPrice: 1 },
});
await orderPushHandler(realOrderPush.req, realOrderPush.res);
assert.equal(realOrderPush.getStatus(), 200);
assert.equal(deliveredOrderPushes.length, 1);
assert.ok(deliveredOrderPushes[0].body.includes('Awa Diop'), 'Le push doit utiliser le vrai client en DB');
assert.ok(deliveredOrderPushes[0].body.includes('2 500') || deliveredOrderPushes[0].body.includes('2 500'), 'Le push doit utiliser le vrai montant DB');
console.log('✅ [P0] /api/send-order-push bloqué contre le spam et validé par preuve de commande DB');

// ---------------------------------------------------------------------------
// 2. P1 : Auth Bearer + propriété sur checkout et verify-payment
// ---------------------------------------------------------------------------
const authMock = createMockSupabase({
    usersByToken: {
        tok_seller_a: { id: 'seller-A', email: 'a@univ-thies.sn' },
        tok_buyer: { id: 'buyer-1', email: 'b@univ-thies.sn' },
        tok_admin: { id: 'admin-1', email: 'admin@univ-thies.sn' },
    },
    profiles: [
        { id: 'seller-A', role: 'vendeur' },
        { id: 'seller-B', role: 'vendeur' },
        { id: 'buyer-1', role: 'acheteur' },
        { id: 'admin-1', role: 'superadmin' },
    ],
    seller_payments: [{ id: 'sp-ok', provider_session_id: 'sess_ok', status: 'success' }],
});

const checkoutHandler = createSubscriptionCheckoutHandler({ createClientFn: authMock.makeClient });
const verifyHandler = createVerifyPaymentHandler({ createClientFn: authMock.makeClient });

const unauthCheckout = createMockReqRes({ body: { sellerId: 'seller-A', plan: 'starter' } });
await checkoutHandler(unauthCheckout.req, unauthCheckout.res);
assert.equal(unauthCheckout.getStatus(), 401, 'checkout sans Bearer doit renvoyer 401');

const foreignCheckout = createMockReqRes({
    body: { sellerId: 'seller-B', plan: 'starter' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await checkoutHandler(foreignCheckout.req, foreignCheckout.res);
assert.equal(foreignCheckout.getStatus(), 403, 'checkout pour une autre boutique doit renvoyer 403');

const ownCheckout = createMockReqRes({
    body: { sellerId: 'seller-A', plan: 'starter' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await checkoutHandler(ownCheckout.req, ownCheckout.res);
assert.equal(ownCheckout.getStatus(), 200);

const unauthVerify = createMockReqRes({ body: { sessionId: 'sess_ok', sellerId: 'seller-A' } });
await verifyHandler(unauthVerify.req, unauthVerify.res);
assert.equal(unauthVerify.getStatus(), 401, 'verify-payment sans Bearer doit renvoyer 401');

const foreignVerify = createMockReqRes({
    body: { sessionId: 'sess_ok', sellerId: 'seller-B' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await verifyHandler(foreignVerify.req, foreignVerify.res);
assert.equal(foreignVerify.getStatus(), 403, 'verify-payment pour une autre boutique doit renvoyer 403');
console.log('✅ [P1] Auth Bearer & contrôle propriétaire validés sur checkout et verify-payment');

// ---------------------------------------------------------------------------
// 3. P1 : Durcissement R2 (rôle vendeur, blocage SVG vendeur, casse dossier)
// ---------------------------------------------------------------------------
process.env.R2_ACCOUNT_ID = 'acc';
process.env.R2_ACCESS_KEY_ID = 'key';
process.env.R2_SECRET_ACCESS_KEY = 'sec';
process.env.R2_PUBLIC_URL = 'https://cdn.example.com';

const r2Handler = createGetR2UploadUrlHandler({
    createClientFn: authMock.makeClient,
    getS3ClientFn: () => ({}),
    signUrlFn: async () => 'https://signed.example.com/put',
});

const buyerR2 = createMockReqRes({
    body: { filename: 'img', contentType: 'image/webp', folder: 'products' },
    headers: { authorization: 'Bearer tok_buyer' },
});
await r2Handler(buyerR2.req, buyerR2.res);
assert.equal(buyerR2.getStatus(), 403, 'Un compte acheteur ne peut pas obtenir d’URL R2');

const svgSellerR2 = createMockReqRes({
    body: { filename: 'xss', contentType: 'image/svg+xml', folder: 'products' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await svgSellerR2.req;
await r2Handler(svgSellerR2.req, svgSellerR2.res);
assert.equal(svgSellerR2.getStatus(), 400, 'Un vendeur ne doit pas pouvoir uploader de SVG (anti-XSS)');

const caseBypassR2 = createMockReqRes({
    body: { filename: 'banner', contentType: 'image/webp', folder: 'Carousel/hack' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await r2Handler(caseBypassR2.req, caseBypassR2.res);
assert.equal(caseBypassR2.getStatus(), 403, 'Contournement de dossier par majuscules Carousel bloqué');

const validSellerR2 = createMockReqRes({
    body: { filename: 'plat', contentType: 'image/webp', folder: 'products' },
    headers: { authorization: 'Bearer tok_seller_a' },
});
await r2Handler(validSellerR2.req, validSellerR2.res);
assert.equal(validSellerR2.getStatus(), 200);
console.log('✅ [P1] Upload R2 durci (rôle vendeur, blocage SVG, casse dossier)');

// ---------------------------------------------------------------------------
// 4. P1 : admin-reset-password fail-closed + audit & broadcast URL sanitization
// ---------------------------------------------------------------------------
const adminMock = createMockSupabase({
    usersByToken: {
        tok_admin: { id: 'admin-1', email: 'admin@univ-thies.sn' },
        tok_seller_a: { id: 'seller-A', email: 'a@univ-thies.sn' },
    },
    profiles: [
        { id: 'admin-1', role: 'superadmin' },
        { id: 'admin-2', role: 'superadmin' },
        { id: 'seller-A', role: 'vendeur' },
    ],
});
const resetHandler = createAdminResetPasswordHandler({ createClientFn: adminMock.makeClient });

const resetSuperAdmin = createMockReqRes({
    body: { sellerId: 'admin-2' },
    headers: { authorization: 'Bearer tok_admin' },
});
await resetHandler(resetSuperAdmin.req, resetSuperAdmin.res);
assert.equal(resetSuperAdmin.getStatus(), 403, 'Immunité mutuelle SuperAdmin imposée via service_role');

const resetUnknown = createMockReqRes({
    body: { sellerId: 'unknown-uuid' },
    headers: { authorization: 'Bearer tok_admin' },
});
await resetHandler(resetUnknown.req, resetUnknown.res);
assert.equal(resetUnknown.getStatus(), 404, 'Cible introuvable rejetée en 404 fail-closed');

const resetOk = createMockReqRes({
    body: { sellerId: 'seller-A' },
    headers: { authorization: 'Bearer tok_admin' },
});
await resetHandler(resetOk.req, resetOk.res);
assert.equal(resetOk.getStatus(), 200);
assert.ok(
    typeof resetOk.getBody().temporaryPassword === 'string' &&
        resetOk.getBody().temporaryPassword.length >= 12 &&
        resetOk.getBody().temporaryPassword !== 'campus1234!',
    'Reset password doit retourner un mot de passe temporaire aléatoire fort (>= 12 car.)'
);
assert.equal(adminMock.db.audit_logs.length, 1, 'Reset password doit écrire dans audit_logs');
assert.equal(adminMock.db.audit_logs[0].action, 'ADMIN_RESET_SELLER_PASSWORD');

assert.equal(sanitizeBroadcastUrl('https://evil.example.com/phish'), null);
assert.equal(sanitizeBroadcastUrl('javascript:alert(1)'), null);
assert.equal(sanitizeBroadcastUrl('//evil.com'), null);
assert.equal(sanitizeBroadcastUrl('/#catalogue'), '/#catalogue');
assert.equal(sanitizeBroadcastUrl('https://campusmarket-uidt.com/#shop/123'), 'https://campusmarket-uidt.com/#shop/123');

const broadcastHandler = createAdminBroadcastPushHandler({
    createClientFn: adminMock.makeClient,
    ensureVapid: () => true,
});
const badUrlBroadcast = createMockReqRes({
    body: { title: 'Promo Campus', body: 'Nouvelle offre disponible', url: 'https://evil.com' },
    headers: { authorization: 'Bearer tok_admin' },
});
await broadcastHandler(badUrlBroadcast.req, badUrlBroadcast.res);
assert.equal(badUrlBroadcast.getStatus(), 400, 'admin-broadcast-push doit rejeter les URLs externes');
console.log('✅ [P1] Admin reset fail-closed/audit & validation URL broadcast validés');

// ---------------------------------------------------------------------------
// 5. P0 SQL + P2 CSP & liens target="_blank"
// ---------------------------------------------------------------------------
const sqlPath = path.join(rootDir, 'database', 'migration_security_hardening_rls_and_push.sql');
assert.ok(fs.existsSync(sqlPath), 'Migration RLS push doit exister');
const sqlText = fs.readFileSync(sqlPath, 'utf8');
assert.ok(sqlText.includes('upsert_push_subscription'), 'Migration doit définir la RPC upsert_push_subscription');
assert.ok(sqlText.includes('is_super_admin(auth.uid())'), 'Migration doit limiter la lecture globale au SuperAdmin');

const vercelCfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
const globalHeaders = vercelCfg.headers.find((h) => h.source === '/(.*)')?.headers || [];
assert.ok(
    globalHeaders.some((h) => h.key === 'Content-Security-Policy'),
    'vercel.json doit inclure Content-Security-Policy (mode bloquant)'
);

const missingNoopener = [];
function walkComponents(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkComponents(full);
        else if (entry.name.endsWith('.js')) {
            const content = fs.readFileSync(full, 'utf8');
            const matches = content.match(/<a\b[^>]*target=["']_blank["'][^>]*>/gi) || [];
            for (const tag of matches) {
                if (!/rel=["'][^"']*noopener/i.test(tag)) {
                    missingNoopener.push(`${path.relative(rootDir, full)}: ${tag}`);
                }
            }
        }
    }
}
walkComponents(path.join(rootDir, 'src', 'components'));
assert.equal(missingNoopener.length, 0, `Liens target="_blank" sans rel="noopener": ${missingNoopener.join('; ')}`);
console.log('✅ [P0/P2] Migration SQL RLS, CSP Report-Only et rel="noopener" sur tous les liens validés');

// ---------------------------------------------------------------------------
// 6. Audit CM-01 à CM-07 : Éradication campus1234!, auto-promotion, politique MDP, PII
// ---------------------------------------------------------------------------
function collectJsFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...collectJsFiles(full));
        else if (entry.name.endsWith('.js')) out.push(full);
    }
    return out;
}

const appJsFiles = [
    ...collectJsFiles(path.join(rootDir, 'src')),
    ...collectJsFiles(path.join(rootDir, 'server-api')),
];

for (const file of appJsFiles) {
    const rel = path.relative(rootDir, file).replace(/\\/g, '/');
    const src = fs.readFileSync(file, 'utf8');
    if (rel !== 'src/utils/security.js') {
        assert.ok(!src.includes('campus1234!'), `CM-03 : campus1234! interdit dans ${rel}`);
    }
    assert.ok(!src.includes('admin@univ-thies.sn'), `CM-05 : email admin codé en dur interdit dans ${rel}`);
    assert.ok(!/minlength=["']6["']/i.test(src), `CM-04 : minlength="6" interdit dans ${rel}`);
}

const adminSvcSrc = fs.readFileSync(path.join(rootDir, 'src', 'services', 'admin-service.js'), 'utf8');
assert.ok(
    !adminSvcSrc.includes("role: 'superadmin'") && !adminSvcSrc.includes('role:"superadmin"'),
    'CM-02 : aucune auto-promotion role: superadmin dans admin-service.js'
);
assert.ok(
    adminSvcSrc.includes('admin_update_user_role') &&
        adminSvcSrc.includes('admin_set_seller_suspension') &&
        adminSvcSrc.includes('admin_grant_trial_extension') &&
        adminSvcSrc.includes('admin_activate_subscription'),
    'CM-01 : mutations admin critiques routées vers RPC serveur SECURITY DEFINER'
);

// CM-03 : unicité des mots de passe temporaires générés
const genA = generateTemporaryPassword();
const genB = generateTemporaryPassword();
assert.ok(genA.length >= 12 && genA !== genB && validatePasswordStrength(genA).valid, 'CM-03 : mots de passe temporaires aléatoires forts');

// CM-04 : politique de mot de passe robuste
assert.equal(validatePasswordStrength('123456').valid, false);
assert.equal(validatePasswordStrength('abcdefgh').valid, false);
assert.equal(validatePasswordStrength('campus1234!').valid, false);
assert.equal(validatePasswordStrength('Campus2026!').valid, true);

// CM-07 : Verrouillage PII publiques
const auditSqlPath = path.join(rootDir, 'database', 'migration_security_audit_fixes.sql');
assert.ok(fs.existsSync(auditSqlPath), 'CM-07/CM-01 : migration_security_audit_fixes.sql doit exister');
const auditSql = fs.readFileSync(auditSqlPath, 'utf8');
assert.ok(
    auditSql.includes('CREATE VIEW public.public_seller_profiles') &&
        auditSql.includes('CREATE OR REPLACE FUNCTION public.get_seller_contact') &&
        auditSql.includes('TO authenticated') &&
        auditSql.includes('auth.uid() = id'),
    'CM-07 : migration SQL verrouille profiles et expose public_seller_profiles sans PII'
);
const catalogSvcSrc = fs.readFileSync(path.join(rootDir, 'src', 'services', 'catalog-service.js'), 'utf8');
assert.ok(
    catalogSvcSrc.includes('public_seller_profiles') && catalogSvcSrc.includes('stripSensitiveSellerFields'),
    'CM-07 : catalog-service.js utilise public_seller_profiles et assainit les champs vendeurs'
);
console.log('✅ [CM-01..CM-07] Tous les correctifs du rapport d’audit de vulnérabilités sont validés !');

// ---------------------------------------------------------------------------
// 6. STRIDE : sanitizeSafeUrl, anti-rejeu send-order-push & batch/audit broadcast
// ---------------------------------------------------------------------------
assert.equal(sanitizeSafeUrl('/#catalog'), '/#catalog');
assert.equal(sanitizeSafeUrl('#orders'), '#orders');
assert.equal(sanitizeSafeUrl('https://campusmarket-uidt.com/assets/logo.webp'), 'https://campusmarket-uidt.com/assets/logo.webp');
assert.equal(sanitizeSafeUrl('javascript:alert(1)', '/'), '/');
assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>', '/'), '/');
assert.equal(sanitizeSafeUrl('//evil.com/phish', '/'), '/');

const dedupCache = new Map();
const replayMock = createMockSupabase({
    orders: [
        {
            id: 'ord-replay-1',
            reference: 'CMD-REPLAY-1',
            seller_id: 'seller-A',
            price: 1500,
            status: 'pending',
            created_at: new Date().toISOString(),
        },
    ],
    seller_push_subscriptions: [
        { id: 'sub-r1', seller_id: 'seller-A', endpoint: 'https://push.example/r1', p256dh: 'k', auth: 'a' },
    ],
});
let replayPushCalls = 0;
const replayHandler = createSendOrderPushHandler({
    createClientFn: replayMock.makeClient,
    ensureVapid: () => true,
    dedupMap: dedupCache,
    sendNotification: async () => {
        replayPushCalls++;
    },
});
const replayReq1 = createMockReqRes({ body: { sellerId: 'seller-A', orderReference: 'CMD-REPLAY-1' } });
await replayHandler(replayReq1.req, replayReq1.res);
assert.equal(replayReq1.getStatus(), 200);
assert.equal(replayPushCalls, 1);

const replayReq2 = createMockReqRes({ body: { sellerId: 'seller-A', orderReference: 'CMD-REPLAY-1' } });
await replayHandler(replayReq2.req, replayReq2.res);
assert.equal(replayReq2.getStatus(), 200);
assert.equal(replayReq2.getBody()?.deduplicated, true, 'Le rejeu immédiat sur send-order-push doit être dédupliqué');
assert.equal(replayPushCalls, 1, 'Aucune seconde notification ne doit être envoyée lors du rejeu');

const broadcastSrc = fs.readFileSync(path.join(rootDir, 'server-api', 'admin-broadcast-push.js'), 'utf8');
assert.ok(broadcastSrc.includes('PUSH_BATCH_SIZE') && broadcastSrc.includes('Promise.allSettled'), 'Broadcast push doit envoyer par lots');
assert.ok(broadcastSrc.includes("from('audit_logs').insert"), 'Broadcast push doit tracer dans audit_logs');
console.log('✅ [STRIDE] sanitizeSafeUrl, anti-rejeu send-order-push, batching & audit_logs broadcast validés !');

// Restauration env
for (const [k, v] of Object.entries(prevEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
}

console.log('\n🎉 TOUS LES TESTS DE DURCISSEMENT SÉCURITÉ SONT VALIDÉS AVEC SUCCÈS !');
