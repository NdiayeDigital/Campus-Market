/**
 * Script de sauvegarde logique complète de la base Supabase (T1).
 * Exporte l'intégralité des tables métier par pagination de 1 000 lignes
 * afin d'éviter toute troncature silencieuse.
 *
 * Usage :
 *   node scripts/backup-db.js
 *   node scripts/backup-db.js --out=backups/pre-t2.json
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { loadEnvMap, getCliArg } from './lib/env-loader.js';

export const BACKUP_TABLES_ORDER = [
    'profiles',
    'delivery_locations',
    'products',
    'orders',
    'reviews',
    'seller_payments',
    'advertisements',
    'student_announcements',
    'carousel_slides',
    'partners',
    'push_subscriptions',
    'seller_push_subscriptions',
    'push_broadcasts',
    'audit_logs',
    'feature_flags',
    'feature_flag_overrides',
    'ambassador_payouts',
    'daily_site_visits',
    'amicale_housings',
    'campus_events',
    'event_registrations',
    'campus_donations',
    'donation_pledges',
    'promo_popups',
];

/**
 * Valide la présence stricte de l'URL et de la clé Service Role Supabase.
 * @param {Record<string, string>} env
 * @returns {{ supabaseUrl: string, serviceRoleKey: string }}
 */
export function assertBackupEnv(env = {}) {
    const supabaseUrl = env.VITE_SUPABASE_URL || env.SUPABASE_URL || '';
    const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || '';

    if (!supabaseUrl) {
        throw new Error('Variable manquante : VITE_SUPABASE_URL (ou SUPABASE_URL).');
    }
    if (!serviceRoleKey) {
        throw new Error(
            'Variable obligatoire manquante : SUPABASE_SERVICE_ROLE_KEY. ' +
            'La clé anon ne suffit pas pour sauvegarder les tables protégées par RLS (orders, audit_logs, seller_payments).'
        );
    }

    return { supabaseUrl, serviceRoleKey };
}

/**
 * Calcule l'empreinte SHA-256 hexadécimale d'une chaîne JSON.
 * @param {string} content
 * @returns {string}
 */
export function computeSha256(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
}

async function fetchAllRowsPaginated(supabase, tableName, pageSize = 1000) {
    const rows = [];
    const orderColumn =
        tableName === 'feature_flags'
            ? 'key'
            : tableName === 'daily_site_visits'
                ? 'visit_date'
                : 'id';
    let from = 0;

    while (true) {
        const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .order(orderColumn, { ascending: true })
            .range(from, from + pageSize - 1);

        if (error) {
            if (
                error.code === '42P01' ||
                error.code === 'PGRST205' ||
                error.message?.includes('does not exist') ||
                error.message?.includes('schema cache')
            ) {
                return { rows: [], skipped: true, reason: error.message };
            }
            throw new Error(`Échec lecture table "${tableName}": ${error.message}`);
        }

        const batch = data || [];
        rows.push(...batch);
        if (batch.length < pageSize) break;
        from += pageSize;
    }

    return { rows, skipped: false };
}

/**
 * Exécute la sauvegarde complète et écrit le snapshot JSON chiffré par empreinte.
 * @param {Object} [options]
 * @returns {Promise<{ outputFile: string, counts: Record<string, number>, sha256: string }>}
 */
export async function runFullBackup({ outPath = null, env = loadEnvMap() } = {}) {
    const { supabaseUrl, serviceRoleKey } = assertBackupEnv(env);
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false },
    });

    console.log('📦 Démarrage de la sauvegarde complète Campus Market...');
    const tables = {};
    const counts = {};
    const skippedTables = [];

    for (const table of BACKUP_TABLES_ORDER) {
        const { rows, skipped, reason } = await fetchAllRowsPaginated(supabase, table);
        tables[table] = rows;
        counts[table] = rows.length;
        if (skipped) {
            skippedTables.push({ table, reason });
            console.warn(`   ⚠️  ${table} ignorée (absente en base) : ${reason}`);
        } else {
            console.log(`   ✓ ${table} : ${rows.length} ligne(s)`);
        }
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const resolvedOut = outPath
        ? path.resolve(process.cwd(), outPath)
        : path.resolve(process.cwd(), 'backups', `backup_full_${timestamp}.json`);

    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });

    const sha256 = computeSha256(JSON.stringify(tables));
    const payload = {
        metadata: {
            version: 'v2-t1',
            createdAt: new Date().toISOString(),
            environment: 'production',
            sourceUrl: supabaseUrl,
            counts,
            skippedTables,
            sha256,
        },
        tables,
    };

    fs.writeFileSync(resolvedOut, JSON.stringify(payload, null, 2), 'utf8');
    console.log(`\n✅ Sauvegarde complète terminée : ${resolvedOut}`);
    console.log(`🔐 SHA-256 : ${sha256}`);

    return { outputFile: resolvedOut, counts, sha256 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const outPath = getCliArg('out');
    runFullBackup({ outPath }).catch((err) => {
        console.error('❌ Échec sauvegarde :', err.message);
        process.exit(1);
    });
}
