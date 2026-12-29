import { createClient } from '@supabase/supabase-js';

const viteEnv = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : {};
const nodeEnv = (typeof process !== 'undefined' && process.env) ? process.env : {};

const SUPABASE_URL =
    nodeEnv.NEXT_PUBLIC_SUPABASE_URL ||
    viteEnv.VITE_SUPABASE_URL ||
    nodeEnv.VITE_SUPABASE_URL ||
    'https://fqulqgdjusfzhcjpvyay.supabase.co';
const SUPABASE_ANON_KEY =
    nodeEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    viteEnv.VITE_SUPABASE_ANON_KEY ||
    nodeEnv.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_QiS6HTBjjJo423rgUxdQ5A_A5NySDl7';

// Tolérance pour les environnements Node.js (tests, build, scripts) sans WebSocket natif
if (typeof WebSocket === 'undefined') {
    try {
        globalThis.WebSocket = class MockWebSocket {
            constructor() {}
            addEventListener() {}
            removeEventListener() {}
            send() {}
            close() {}
        };
    } catch (_) {}
}

/**
 * Client Supabase singleton configuré pour Campus Market.
 * Intègre un fallback direct pour garantir le fonctionnement du build et du runtime (Vercel, dev, tests).
 */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
    },
});

export default supabase;

