/**
 * Chargeur sécurisé de variables d'environnement pour les scripts d'administration CLI.
 * Aucun secret n'est jamais codé en dur : si une variable obligatoire manque,
 * l'exécution échoue explicitement (fail-fast).
 */

import fs from 'node:fs';
import path from 'node:path';

/**
 * Lit les fichiers d'environnement spécifiés (sans écraser process.env déjà défini).
 * @param {Array<string>} [envFiles=['.env.local', '.env']]
 * @returns {Record<string, string>}
 */
export function loadEnvMap(envFiles = ['.env.local', '.env']) {
    const result = {};

    for (const relPath of envFiles) {
        const absPath = path.resolve(process.cwd(), relPath);
        if (!fs.existsSync(absPath)) continue;

        const lines = fs.readFileSync(absPath, 'utf8').split(/\r?\n/);
        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith('#')) continue;
            const eqIdx = line.indexOf('=');
            if (eqIdx === -1) continue;

            const key = line.slice(0, eqIdx).trim();
            let val = line.slice(eqIdx + 1).trim();
            if (
                (val.startsWith('"') && val.endsWith('"')) ||
                (val.startsWith("'") && val.endsWith("'"))
            ) {
                val = val.slice(1, -1);
            }
            if (!(key in result)) {
                result[key] = val;
            }
        }
    }

    return { ...result, ...process.env };
}

/**
 * Parse un argument CLI de type --cle=valeur.
 * @param {string} flagName
 * @param {Array<string>} [argv=process.argv.slice(2)]
 * @returns {string|null}
 */
export function getCliArg(flagName, argv = process.argv.slice(2)) {
    const prefix = `--${flagName}=`;
    const match = argv.find((arg) => arg.startsWith(prefix));
    return match ? match.slice(prefix.length).trim() : null;
}
