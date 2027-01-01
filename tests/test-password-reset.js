/**
 * Suite de tests pour la réinitialisation et le changement obligatoire de mot de passe vendeur.
 */

import { SUPPORT_CONFIG } from '../src/config/support.js';
import { changeSellerPassword } from '../src/services/seller-service.js';
import { adminResetSellerPassword } from '../src/services/admin-service.js';
import { createForcePasswordChangeModal } from '../src/components/seller/ForcePasswordChangeModal.js';
import { generateTemporaryPassword } from '../server-api/admin-reset-password.js';

console.log('🧪 Démarrage des tests de réinitialisation de mot de passe vendeur...\n');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`  ✅ ${message}`);
        passCount++;
    } else {
        console.error(`  ❌ ÉCHEC: ${message}`);
        failCount++;
    }
}

// =========================================================================
// 1. VÉRIFICATION DE LA CONFIGURATION SUPPORT & ASSISTANCE
// =========================================================================
console.log('📞 1. Configuration du Support & Récupération de mot de passe...');

assert(
    SUPPORT_CONFIG.email === 'assistance@campusmarket-uidt.com',
    `L'adresse email d'assistance est bien 'assistance@campusmarket-uidt.com' (trouvé: ${SUPPORT_CONFIG.email})`
);

assert(
    typeof SUPPORT_CONFIG.whatsappResetUrl === 'string' &&
    SUPPORT_CONFIG.whatsappResetUrl.includes('221776064596') &&
    SUPPORT_CONFIG.whatsappResetUrl.includes('mot%20de%20passe'),
    "L'URL WhatsApp de réinitialisation est correctement pré-remplie avec le numéro de support et le sujet"
);

assert(
    typeof SUPPORT_CONFIG.mailResetUrl === 'string' &&
    SUPPORT_CONFIG.mailResetUrl.startsWith('mailto:assistance@campusmarket-uidt.com') &&
    SUPPORT_CONFIG.mailResetUrl.includes('mot%20de%20passe'),
    "L'URL Mailto de réinitialisation est correctement pré-remplie vers l'assistance officielle"
);

// =========================================================================
// 2. VÉRIFICATION DES RÈGLES DE SÉCURITÉ DE CHANGEMENT DE MOT DE PASSE
// =========================================================================
console.log('\n🔒 2. Validation stricte du changement de mot de passe...');

// Règle A : Rejet si nouveau mot de passe est un mot de passe interdit/faible (ex: "campus1234!")
let rejectedCampus1234 = false;
try {
    await changeSellerPassword({
        newPassword: 'campus1234!',
        confirmPassword: 'campus1234!',
    });
} catch (err) {
    rejectedCampus1234 = err.message.includes('courant') || err.message.includes('interdit');
}
assert(
    rejectedCampus1234 === true,
    'Interdiction formelle d\'utiliser l\'ancien mot de passe faible "campus1234!"'
);

// Règle B : Rejet si mots de passe différents
let rejectedMismatch = false;
try {
    await changeSellerPassword({
        newPassword: 'NouveauMotDePasse123!',
        confirmPassword: 'AutreMotDePasse999!',
    });
} catch (err) {
    rejectedMismatch = err.message.includes('correspondent pas');
}
assert(
    rejectedMismatch === true,
    'Rejet lorsque la confirmation ne correspond pas au nouveau mot de passe'
);

// Règle C : Rejet si longueur inférieure à 8 caractères
let rejectedTooShort = false;
try {
    await changeSellerPassword({
        newPassword: 'Abc12',
        confirmPassword: 'Abc12',
    });
} catch (err) {
    rejectedTooShort = err.message.includes('8 caractères');
}
assert(
    rejectedTooShort === true,
    'Rejet si le mot de passe comporte moins de 8 caractères'
);

// Règle C2 : Rejet si complexité insuffisante (sans majuscule/chiffre)
let rejectedWeakComplexity = false;
try {
    await changeSellerPassword({
        newPassword: 'motdepassesanschiffre',
        confirmPassword: 'motdepassesanschiffre',
    });
} catch (err) {
    rejectedWeakComplexity = err.message.includes('majuscule') || err.message.includes('chiffre');
}
assert(
    rejectedWeakComplexity === true,
    'Rejet si le mot de passe ne contient pas majuscule, minuscule et chiffre'
);

// Règle D : Rejet si champs vides
let rejectedEmpty = false;
try {
    await changeSellerPassword({
        newPassword: '',
        confirmPassword: '',
    });
} catch (err) {
    rejectedEmpty = true;
}
assert(
    rejectedEmpty === true,
    'Rejet lorsque les champs sont vides'
);

// =========================================================================
// 3. VÉRIFICATION DE LA FONCTION ADMIN DE RÉINITIALISATION
// =========================================================================
console.log('\n🔑 3. Fonction SuperAdmin de réinitialisation de mot de passe...');

// Règle A : ID vendeur obligatoire
let rejectedMissingId = false;
try {
    await adminResetSellerPassword(null);
} catch (err) {
    rejectedMissingId = err.message.includes('ID');
}
assert(
    rejectedMissingId === true,
    'Rejet si aucun ID vendeur n\'est transmis pour la réinitialisation'
);

// Règle B : Génération d'un mot de passe temporaire aléatoire unique (jamais statique)
const pwd1 = generateTemporaryPassword();
const pwd2 = generateTemporaryPassword();
assert(
    typeof pwd1 === 'string' && pwd1.length >= 12 && pwd1 !== 'campus1234!' && pwd1 !== pwd2,
    'generateTemporaryPassword génère des secrets aléatoires uniques (>= 12 car.) différents à chaque appel'
);
assert(typeof adminResetSellerPassword === 'function', 'adminResetSellerPassword est définie et exportée');

// =========================================================================
// 4. VÉRIFICATION DU MODAL BLOQUANT DE CHANGEMENT OBLIGATOIRE
// =========================================================================
console.log('\n🛡️ 4. Composant ForcePasswordChangeModal...');

assert(
    typeof createForcePasswordChangeModal === 'function',
    'createForcePasswordChangeModal est un composant correctement exporté'
);

// Simulation dans un environnement sans DOM complet si nécessaire
if (typeof document !== 'undefined') {
    const controller = createForcePasswordChangeModal();
    assert(
        controller && typeof controller.open === 'function' && typeof controller.close === 'function',
        'Le contrôleur ForcePasswordChangeModal fournit les méthodes open() et close()'
    );
    assert(
        controller.element && controller.element.id === 'force-password-change-modal-overlay',
        'L\'élément overlay force-password-change-modal-overlay est présent'
    );
}

// =========================================================================
// BILAN DES TESTS
// =========================================================================
console.log('\n=======================================================');
console.log(`Résultats : ${passCount} tests réussis, ${failCount} échecs`);
console.log('=======================================================');

if (failCount > 0) {
    process.exit(1);
} else {
    console.log('🎉 Tous les tests de réinitialisation de mot de passe sont passés avec succès !\n');
}
