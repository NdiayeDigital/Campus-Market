import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAdminCreateAccountHandler } from '../server-api/admin-create-account.js';

console.log('🧪 Démarrage des tests sécurité : Création de compte Admin & Suspension...');

function createMockRes() {
    return {
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) { this.headers[k] = v; },
        status(code) { this.statusCode = code; return this; },
        json(payload) { this.body = payload; return this; },
    };
}

const prevEnv = {
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
};

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = 'anon-key-test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test';

function makeMockCreateClient({ callerRole = 'superadmin', createdId = 'new-user-1' } = {}) {
    return (url, key) => {
        if (key === 'anon-key-test') {
            return {
                auth: {
                    getUser: async (token) => token === 'valid-token'
                        ? { data: { user: { id: 'admin-1', email: 'admin@univ-thies.sn' } }, error: null }
                        : { data: { user: null }, error: { message: 'Invalid token' } },
                },
                from: () => ({
                    select: () => ({
                        eq: () => ({
                            maybeSingle: async () => ({ data: { id: 'admin-1', role: callerRole }, error: null }),
                        }),
                    }),
                }),
            };
        }
        return {
            auth: {
                admin: {
                    createUser: async ({ email }) => ({
                        data: { user: { id: createdId, email } },
                        error: null,
                    }),
                },
            },
            from: (table) => {
                if (table === 'profiles') {
                    return {
                        select: () => ({
                            eq: () => ({
                                maybeSingle: async () => ({ data: { id: 'admin-1', role: callerRole }, error: null }),
                            }),
                        }),
                        upsert: (payload) => ({
                            select: () => ({
                                single: async () => ({ data: payload, error: null }),
                            }),
                        }),
                    };
                }
                return { insert: async () => ({ error: null }) };
            },
        };
    };
}

try {
    // 1. Rejet si méthode != POST
    const handler = createAdminCreateAccountHandler({ createClientFn: makeMockCreateClient() });
    const resMethod = createMockRes();
    await handler({ method: 'GET', headers: {} }, resMethod);
    assert.equal(resMethod.statusCode, 405);

    // 2. Rejet si non-superadmin
    const nonAdminHandler = createAdminCreateAccountHandler({ createClientFn: makeMockCreateClient({ callerRole: 'acheteur' }) });
    const resForbidden = createMockRes();
    await nonAdminHandler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-token' },
        body: { email: 'moussa@univ-thies.sn', prenom: 'Moussa', nom: 'Diallo', telephone: '771234567', role: 'acheteur' },
    }, resForbidden);
    assert.equal(resForbidden.statusCode, 403);

    // 3. Rejet formel de création d'un compte superadmin depuis le web
    const resSuperAdmin = createMockRes();
    await handler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-token' },
        body: { email: 'moussa@univ-thies.sn', prenom: 'Moussa', nom: 'Diallo', telephone: '771234567', role: 'superadmin' },
    }, resSuperAdmin);
    assert.equal(resSuperAdmin.statusCode, 403);

    // 4. Rejet email hors @univ-thies.sn
    const resEmail = createMockRes();
    await handler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-token' },
        body: { email: 'moussa@gmail.com', prenom: 'Moussa', nom: 'Diallo', telephone: '771234567', role: 'acheteur' },
    }, resEmail);
    assert.equal(resEmail.statusCode, 400);

    // 5. Création réussie d'un vendeur avec mot de passe temporaire généré
    const resOk = createMockRes();
    await handler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-token' },
        body: {
            email: 'fatou.ndiaye@univ-thies.sn',
            prenom: 'Fatou',
            nom: 'Ndiaye',
            telephone: '77 123 45 67',
            role: 'vendeur',
            shopName: 'Fatou Shop',
        },
    }, resOk);
    assert.equal(resOk.statusCode, 201);
    assert.equal(resOk.body.success, true);
    assert.equal(resOk.body.profile.role, 'vendeur');
    assert.ok(typeof resOk.body.temporaryPassword === 'string' && resOk.body.temporaryPassword.length >= 12);

    // 6. Fail-closed si SUPABASE_SERVICE_ROLE_KEY absente
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resNoKey = createMockRes();
    await handler({
        method: 'POST',
        headers: { authorization: 'Bearer valid-token' },
        body: { email: 'moussa@univ-thies.sn', prenom: 'Moussa', nom: 'Diallo', telephone: '771234567', role: 'acheteur' },
    }, resNoKey);
    assert.equal(resNoKey.statusCode, 500);

    // 7. Contrôles statiques SQL & UI
    const sqlSrc = fs.readFileSync('database/migration_admin_accounts_and_suspension.sql', 'utf8');
    assert.ok(
        sqlSrc.includes('profiles_role_check') &&
            sqlSrc.includes("'vendeur_desactive'") &&
            sqlSrc.includes("'suspendu'") &&
            sqlSrc.includes('admin_set_seller_suspension') &&
            sqlSrc.includes('is_super_admin')
    );

    const dashSrc = fs.readFileSync('src/components/admin/SuperAdminDashboard.js', 'utf8');
    assert.ok(
        dashSrc.includes('btn-open-create-account-modal') &&
            dashSrc.includes('admin-create-account-modal') &&
            dashSrc.includes('adminCreateAccount')
    );

    console.log('✅ Tous les tests de création de compte Admin & Suspension sont validés !');
} finally {
    for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    }
}
