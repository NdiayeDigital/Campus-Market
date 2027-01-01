/**
 * Helpers serveur mutualisés pour les endpoints Vercel (/api/*).
 * Garantit une vérification stricte des jetons Bearer Supabase Auth
 * et le principe fail-fast pour SUPABASE_SERVICE_ROLE_KEY.
 */

import { createClient } from '@supabase/supabase-js';

export const DEFAULT_SUPABASE_URL = 'https://fqulqgdjusfzhcjpvyay.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_QiS6HTBjjJo423rgUxdQ5A_A5NySDl7';

export function getSupabaseEnv() {
    return {
        supabaseUrl: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL,
        anonKey: process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY,
        serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    };
}

export function parseJsonBody(req) {
    let body = req.body;
    if (typeof body === 'string') {
        try {
            body = JSON.parse(body);
        } catch {
            body = {};
        }
    }
    return body || {};
}

export function createServiceRoleClient(createClientFn = createClient) {
    const { supabaseUrl, serviceRoleKey } = getSupabaseEnv();
    if (!serviceRoleKey) {
        return {
            ok: false,
            status: 500,
            error: 'Configuration serveur incomplète (SUPABASE_SERVICE_ROLE_KEY manquant).',
        };
    }
    const client = createClientFn(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false },
    });
    return { ok: true, client };
}

/**
 * Authentifie l'appelant via son Bearer token Supabase et résout son rôle réel dans profiles.
 */
export async function requireAuthenticatedUser(req, options = {}) {
    const {
        createClientFn = createClient,
        allowedRoles = null,
        forbiddenMessage = null,
    } = options;

    const authHeader = req.headers?.authorization || req.headers?.Authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return { ok: false, status: 401, error: 'Authentification requise. Jeton Bearer manquant.' };
    }

    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
        return { ok: false, status: 401, error: 'Authentification requise. Jeton Bearer manquant.' };
    }

    const { supabaseUrl, anonKey, serviceRoleKey } = getSupabaseEnv();
    const authClient = createClientFn(supabaseUrl, anonKey, {
        auth: { persistSession: false },
        global: {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    });

    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData?.user) {
        return { ok: false, status: 401, error: 'Jeton de session invalide ou expiré.' };
    }

    const user = userData.user;
    let profile = null;

    if (serviceRoleKey) {
        const serviceClient = createClientFn(supabaseUrl, serviceRoleKey, {
            auth: { persistSession: false },
        });
        const { data: sProfile } = await serviceClient
            .from('profiles')
            .select('id, role')
            .eq('id', user.id)
            .maybeSingle();
        if (sProfile) profile = sProfile;
    }

    if (!profile) {
        const { data: aProfile } = await authClient
            .from('profiles')
            .select('id, role')
            .eq('id', user.id)
            .maybeSingle();
        if (aProfile) profile = aProfile;
    }

    const role = profile?.role || null;
    if (Array.isArray(allowedRoles) && !allowedRoles.includes(role)) {
        const defaultForbidden =
            allowedRoles.length === 1 && allowedRoles[0] === 'superadmin'
                ? 'Accès refusé. Privilèges Super Administrateur requis.'
                : 'Accès refusé. Privilèges insuffisants.';
        return {
            ok: false,
            status: 403,
            error: forbiddenMessage || defaultForbidden,
        };
    }

    return {
        ok: true,
        token,
        user,
        userId: user.id,
        role,
        authClient,
    };
}
