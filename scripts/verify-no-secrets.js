/**
 * Garde-fou anti-secrets et anti-fuites pour Campus Market (UIDT).
 * Analyse les fichiers suivis par Git (ou fournis en argument pour test)
 * afin de bloquer tout secret serveur, clé privée, fallback interdit ou fichier sensible.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SERVER_SECRET_VARS = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'VAPID_PRIVATE_KEY',
    'SASPAY_SECRET_KEY',
    'SASPAY_WEBHOOK_SECRET',
    'R2_SECRET_ACCESS_KEY',
    'VERCEL_TOKEN',
];

const FORBIDDEN_TRACKED_PATHS = [
    /^\.env($|\.(?!example$).*)/i,
    /^backups\//i,
    /^database\/mon_compte_superadmin\.sql$/i,
];

const SCAN_EXTENSIONS = new Set([
    '.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx',
    '.json', '.sql', '.yml', '.yaml', '.html', '.css', '.sh',
]);

const SKIP_CONTENT_PATHS = [
    /^node_modules\//,
    /^dist\//,
    /^tests\//,
    /^docs\//,
    /^Documentation\//,
    /^\.env\.example$/,
    /^scripts\/verify-no-secrets\.js$/,
    /^package-lock\.json$/,
];

const SECRET_PATTERNS = [
    {
        name: 'Clé privée PEM détectée',
        regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/,
    },
    {
        name: 'Fallback de secret serveur interdit (process.env.SECRET || "...")',
        regex: new RegExp(
            `process\\.env\\.(?:${SERVER_SECRET_VARS.join('|')})\\s*\\|\\|\\s*['"\`][^'"\`\\s]{4,}['"\`]`,
        ),
    },
    {
        name: 'Assignation directe d’un secret serveur en clair',
        regex: new RegExp(
            `(?:const|let|var|export)\\s+(?:${SERVER_SECRET_VARS.join('|')})\\s*=\\s*['"\`](?!your_|remplacez|test_)[A-Za-z0-9_/+=-]{16,}['"\`]`,
        ),
    },
    {
        name: 'Clé API SasPay live/test en clair (sk_live_/sk_test_)',
        regex: /['"`]sk_(?:live|test)_[A-Za-z0-9_-]{12,}['"`]/,
    },
    {
        name: 'Clé secrète Supabase (sb_secret_) en clair',
        regex: /['"`]sb_secret_[A-Za-z0-9_-]{16,}['"`]/,
    },
    {
        name: 'Jeton JWT suspect en dur (eyJ...)',
        regex: /['"`]eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}['"`]/,
    },
];

/**
 * Analyse un contenu texte à la recherche de motifs secrets interdits.
 * Exporté pour les tests automatisés.
 * @param {string} content
 * @param {string} [relPath='unknown']
 * @returns {Array<{file: string, line: number, rule: string}>}
 */
export function scanContentForSecrets(content, relPath = 'unknown') {
    const findings = [];
    if (!content) return findings;
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        for (const pattern of SECRET_PATTERNS) {
            if (pattern.regex.test(line)) {
                findings.push({
                    file: relPath,
                    line: i + 1,
                    rule: pattern.name,
                });
            }
        }
    }
    return findings;
}

function getProjectFiles() {
    const raw = execSync('git ls-files --cached --others --exclude-standard', {
        cwd: rootDir,
        encoding: 'utf8',
    });
    return raw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
}

export function runSecretScan() {
    const projectFiles = getProjectFiles();
    const violations = [];

    for (const relPath of projectFiles) {
        const normalized = relPath.replace(/\\/g, '/');

        for (const forbiddenRe of FORBIDDEN_TRACKED_PATHS) {
            if (forbiddenRe.test(normalized)) {
                violations.push({
                    file: normalized,
                    line: 0,
                    rule: 'Fichier sensible suivi par Git (doit rester non suivi / ignoré)',
                });
            }
        }

        if (SKIP_CONTENT_PATHS.some((re) => re.test(normalized))) {
            continue;
        }

        const ext = path.extname(normalized).toLowerCase();
        if (!SCAN_EXTENSIONS.has(ext)) {
            continue;
        }

        const absPath = path.join(rootDir, normalized);
        if (!fs.existsSync(absPath)) continue;

        const content = fs.readFileSync(absPath, 'utf8');
        violations.push(...scanContentForSecrets(content, normalized));
    }

    return {
        scannedCount: projectFiles.length,
        violations,
    };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
    const { scannedCount, violations } = runSecretScan();
    if (violations.length > 0) {
        console.error(`❌ Échec scan anti-secrets (${violations.length} alerte(s) sur ${scannedCount} fichiers suivis) :`);
        for (const v of violations) {
            const loc = v.line > 0 ? `${v.file}:${v.line}` : v.file;
            console.error(`   - [${loc}] ${v.rule}`);
        }
        process.exit(1);
    }
    console.log(`✅ Scan anti-secrets OK (${scannedCount} fichiers suivis vérifiés, 0 fuite détectée).`);
}
