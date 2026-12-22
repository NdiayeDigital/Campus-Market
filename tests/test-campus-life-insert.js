/**
 * Tests unitaires pour les insertions publiques Vie de Campus
 * (événements, logements étudiants, promesses de dons) :
 * - Aucun `.select()` post-insertion (évite le refus RLS SELECT pour les visiteurs `anon`)
 * - Repli défensif sur erreur FK `23503` (`user_id` / `submitted_by`)
 * - Conservation du message de doublon `23505` sur les inscriptions événements
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { supabase } from '../src/services/supabase.js';
import { isValidSenegalPhone } from '../src/utils/security.js';
import {
    registerForCampusEvent,
    submitStudentHousing,
    submitDonationPledge,
} from '../src/services/campus-life-service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const servicePath = path.resolve(__dirname, '../src/services/campus-life-service.js');
const serviceSrc = fs.readFileSync(servicePath, 'utf-8');

console.log('🧪 Démarrage des tests unitaires des insertions publiques Vie de Campus...');

// 1. Vérification statique : les 3 fonctions publiques passent par insertPublicRow et insertPublicRow n'appelle pas .select()
const insertPublicRowMatch = serviceSrc.match(/async function insertPublicRow\([\s\S]*?\n\}/);
assert.ok(insertPublicRowMatch, 'insertPublicRow doit exister');
assert.equal(
    /\.select\(/.test(insertPublicRowMatch[0]),
    false,
    'insertPublicRow ne doit pas appeler .select() après .insert()',
);
for (const fnName of ['submitStudentHousing', 'registerForCampusEvent', 'submitDonationPledge']) {
    const startIdx = serviceSrc.indexOf(`export async function ${fnName}`);
    assert.ok(startIdx !== -1, `${fnName} doit exister`);
    const nextFnIdx = serviceSrc.indexOf('export async function ', startIdx + 1);
    const fnBody = serviceSrc.slice(startIdx, nextFnIdx === -1 ? serviceSrc.length : nextFnIdx);
    assert.ok(fnBody.includes('insertPublicRow('), `${fnName} doit utiliser insertPublicRow`);
}

const originalGetUser = supabase.auth.getUser.bind(supabase.auth);
const originalFrom = supabase.from.bind(supabase);

try {
    // 2. Test inscription événement anonyme : pas de .select(), retour de la référence et du nom
    let selectCalled = false;
    let insertedRows = [];
    supabase.auth.getUser = async () => ({ data: { user: null } });
    supabase.from = (table) => {
        assert.equal(table, 'event_registrations');
        return {
            insert(rows) {
                insertedRows.push(...rows);
                const result = { error: null };
                result.select = () => {
                    selectCalled = true;
                    return result;
                };
                return result;
            },
        };
    };

    const createdEvt = await registerForCampusEvent({
        eventId: 'evt-123',
        studentName: 'Fatou Ndiaye',
        studentPhone: '77 123 45 67',
        pavilionOrAddress: 'Pavillon B',
        isPaid: false,
    });

    assert.equal(selectCalled, false, 'registerForCampusEvent ne doit pas appeler .select()');
    assert.equal(insertedRows.length, 1);
    assert.equal(createdEvt.student_name, 'Fatou Ndiaye');
    assert.match(createdEvt.reference, /^EVT-[A-Z0-9]{6}$/);
    assert.equal(createdEvt.status, 'confirmed');
    assert.equal(createdEvt.user_id, null);

    // 3. Test repli FK 23503 si user_id n'existe pas encore dans public.profiles
    const fkAttempts = [];
    supabase.auth.getUser = async () => ({ data: { user: { id: 'orphan-auth-uuid' } } });
    supabase.from = () => ({
        insert(rows) {
            fkAttempts.push(rows[0].user_id);
            if (fkAttempts.length === 1) {
                return { error: { code: '23503', message: 'violates foreign key constraint' } };
            }
            return { error: null };
        },
    });

    const retriedEvt = await registerForCampusEvent({
        eventId: 'evt-123',
        studentName: 'Moussa Diop',
        studentPhone: '78 000 00 00',
        isPaid: true,
    });
    assert.deepEqual(fkAttempts, ['orphan-auth-uuid', null]);
    assert.equal(retriedEvt.user_id, null);
    assert.equal(retriedEvt.status, 'pending_payment');

    // 4. Test erreur doublon 23505 conservée
    supabase.from = () => ({
        insert() {
            return { error: { code: '23505', message: 'duplicate key value' } };
        },
    });
    await assert.rejects(
        () => registerForCampusEvent({
            eventId: 'evt-123',
            studentName: 'Fatou Ndiaye',
            studentPhone: '77 123 45 67',
        }),
        /déjà inscrit à cet événement/,
    );

    // 5. Test soumission logement étudiant & promesse de don sans .select()
    supabase.auth.getUser = async () => ({ data: { user: null } });
    supabase.from = () => ({
        insert(rows) {
            return { error: null, rows };
        },
    });

    const housing = await submitStudentHousing({
        title: 'Chambre VCN',
        neighborhood: 'VCN',
        contact_phone: '77 111 22 33',
        housing_type: 'chambre',
        description: 'Ne doit pas être transmis',
    });
    assert.equal(housing.status, 'pending');
    assert.equal(housing.title, 'Chambre VCN');
    assert.equal('description' in housing, false, 'submitStudentHousing ne doit plus transmettre le champ description');

    // Validation stricte du numéro de téléphone (pas de lettres)
    assert.equal(isValidSenegalPhone('77 111 22 33'), true);
    assert.equal(isValidSenegalPhone('+221 78 123 45 67'), true);
    assert.equal(isValidSenegalPhone('77 111 22 ab'), false, 'isValidSenegalPhone doit rejeter les lettres');
    assert.equal(isValidSenegalPhone('77a1112233'), false, 'isValidSenegalPhone doit rejeter les lettres intégrées');
    assert.equal(isValidSenegalPhone('abcdefghi'), false, 'isValidSenegalPhone doit rejeter une chaîne alphabétique');
    await assert.rejects(
        () => submitStudentHousing({
            title: 'Chambre VCN',
            neighborhood: 'VCN',
            contact_phone: '77 111 22 ab',
            housing_type: 'chambre',
        }),
        /chiffres|lettres/,
    );

    const pledge = await submitDonationPledge({
        donationId: 'don-123',
        donorName: 'Awa Fall',
        donorPhone: '77 444 55 66',
        amountFcfa: 2000,
    });
    assert.match(pledge.reference, /^DON-[A-Z0-9]+$/);
    assert.equal(pledge.donor_name, 'Awa Fall');
    assert.equal(pledge.status, 'pending');

    console.log('✅ Tous les tests d\'insertions publiques Vie de Campus ont réussi !');
} finally {
    supabase.auth.getUser = originalGetUser;
    supabase.from = originalFrom;
}
