/**
 * Test automatisé d'hygiène Git et de prévention des fuites (PII / secrets / .env).
 * Exécuté dans `npm test` et en CI avant tout déploiement production.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT_DIR = process.cwd();
let failures = 0;

function assert(condition, label, details = '') {
    if (condition) {
        console.log(`  ✅ ${label}`);
    } else {
        console.error(`  ❌ ÉCHEC : ${label}${details ? ` (${details})` : ''}`);
        failures++;
    }
}

console.log('🔐 Vérification hygiène Git, .gitignore et absence de backups/secrets suivis...');

// 1. Contrôle des règles critiques dans .gitignore
const gitignorePath = path.join(ROOT_DIR, '.gitignore');
assert(fs.existsSync(gitignorePath), '.gitignore présent à la racine');

const gitignoreLines = fs
    .readFileSync(gitignorePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

const requiredIgnoreRules = [
    '.env',
    '.env.*',
    '!.env.example',
    'backups/',
    '*.backup.json',
    '*.backup.sql',
    '*.dump.json',
    '*.dump.sql',
    'database/mon_compte_superadmin.sql',
];

for (const rule of requiredIgnoreRules) {
    assert(gitignoreLines.includes(rule), `Règle .gitignore présente : ${rule}`);
}

// 2. Contrôle des fichiers suivis dans l'index Git
const hasGitDir = fs.existsSync(path.join(ROOT_DIR, '.git'));
let trackedFiles = [];

if (hasGitDir) {
    const rawList = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT_DIR, encoding: 'utf8' });
    trackedFiles = rawList.split('\0').filter(Boolean);

    const forbiddenTracked = trackedFiles.filter((filePath) => {
        const normalized = filePath.replace(/\\/g, '/');
        const base = path.posix.basename(normalized);

        if (normalized.startsWith('backups/')) return true;
        if (/\.(backup|dump)\.(json|sql)$/i.test(base) || /\.sql\.bak$/i.test(base)) return true;
        if (normalized === 'database/mon_compte_superadmin.sql') return true;
        if (/^\.env(\..+)?$/i.test(base) && normalized !== '.env.example') return true;

        return false;
    });

    assert(
        forbiddenTracked.length === 0,
        'Aucun backup PII, script superadmin personnel ni fichier .env secret suivi par Git',
        forbiddenTracked.join(', ')
    );

    // Vérifie aussi qu'aucun fichier suivi n'est en contradiction avec .gitignore
    const ignoredButTrackedRaw = execFileSync(
        'git',
        ['ls-files', '-i', '-c', '--exclude-standard', '-z'],
        { cwd: ROOT_DIR, encoding: 'utf8' }
    );
    const ignoredButTracked = ignoredButTrackedRaw.split('\0').filter(Boolean);

    assert(
        ignoredButTracked.length === 0,
        'Cohérence complète entre index Git et .gitignore',
        ignoredButTracked.join(', ')
    );
} else {
    console.log('  ⚠️ Répertoire .git absent : vérification d’index Git ignorée.');
}

// 3. Détection de jetons privés critiques codés en dur dans les fichiers suivis
const secretPatterns = [
    { name: 'Stripe Live/Test Secret', regex: new RegExp(`\\b${'sk_'}(?:live|test)_[A-Za-z0-9]{16,}`) },
    { name: 'GitHub PAT', regex: new RegExp(`\\b(?:${'ghp_'}|${'github_pat_'})[A-Za-z0-9_]{20,}`) },
    { name: 'Slack Token', regex: new RegExp(`\\b${'xox'}[bp]-[A-Za-z0-9-]{10,}`) },
    { name: 'AWS Access Key', regex: new RegExp(`\\b${'AKIA'}[0-9A-Z]{16}\\b`) },
    { name: 'JWT hardcodé', regex: /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/ },
];

const filesToScan = trackedFiles.filter((filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    return (
        filePath !== 'tests/test-git-hygiene.js' &&
        ['.js', '.mjs', '.cjs', '.ts', '.sql', '.json', '.html', '.yml', '.yaml', '.md', '.env'].includes(ext)
    );
});

const secretHits = [];
for (const relPath of filesToScan) {
    const absPath = path.join(ROOT_DIR, relPath);
    if (!fs.existsSync(absPath)) continue;
    const content = fs.readFileSync(absPath, 'utf8');
    for (const pattern of secretPatterns) {
        if (pattern.regex.test(content)) {
            secretHits.push(`${relPath} -> ${pattern.name}`);
        }
    }
}

assert(
    secretHits.length === 0,
    'Aucun secret ou jeton privé détecté dans les fichiers suivis',
    secretHits.join('; ')
);

if (failures > 0) {
    console.error(`\n❌ ${failures} contrôle(s) d'hygiène Git en échec.`);
    process.exit(1);
}

console.log('\n🎉 Hygiène Git et couverture .gitignore validées avec succès !');
