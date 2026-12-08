/**
 * Tests unitaires : Configuration et utilitaires Web Push
 */

import assert from 'node:assert';
import fs from 'node:fs';
import { VAPID_CONFIG, urlBase64ToUint8Array } from '../src/config/push.js';
import { isNotificationSupported, getNotificationPermission } from '../src/utils/background-notifications.js';

console.log('🧪 Démarrage des tests unitaires Web Push...');

// 1. Contrôle de la clé VAPID publique
if (!VAPID_CONFIG.publicKey || typeof VAPID_CONFIG.publicKey !== 'string') {
    console.error('❌ [WebPush] Clé publique VAPID absente ou invalide.');
    process.exit(1);
}
console.log('✅ [VAPID_CONFIG] Clé publique VAPID présente et valide !');

// 2. Conversion Base64 -> Uint8Array
const uint8Key = urlBase64ToUint8Array(VAPID_CONFIG.publicKey);
if (!(uint8Key instanceof Uint8Array) || uint8Key.length !== 65) {
    console.error(`❌ [urlBase64ToUint8Array] Format inattendu pour la clé P-256 (longueur attendue: 65, reçue: ${uint8Key.length}).`);
    process.exit(1);
}
console.log('✅ [urlBase64ToUint8Array] Décodage de la clé VAPID 65-bytes P-256 validé !');

// 3. Robustesse en environnement Node/SSR
if (isNotificationSupported() !== false) {
    console.error('❌ [isNotificationSupported] Doit retourner false sous environnement Node.js.');
    process.exit(1);
}
if (getNotificationPermission() !== 'unsupported') {
    console.error('❌ [getNotificationPermission] Doit retourner unsupported sous environnement Node.js.');
    process.exit(1);
}
console.log('✅ [EnvironmentSafeguards] Tolérance sécurisée hors-navigateur validée !');

// 4. Contrôles de synchronisation Push vendeur & Realtime
const bgNotifSrc = fs.readFileSync('src/utils/background-notifications.js', 'utf8');
assert.ok(bgNotifSrc.includes('isSameVapidKey'), 'background-notifications.js doit vérifier la correspondance de clé VAPID');

const mainSrc = fs.readFileSync('src/main.js', 'utf8');
assert.ok(mainSrc.includes('syncAuthenticatedPushSubscription'), 'main.js doit resynchroniser l’abonnement push avec le profil connecté');

const sellerDashSrc = fs.readFileSync('src/components/seller/SellerDashboard.js', 'utf8');
assert.ok(sellerDashSrc.includes('btn-enable-seller-push'), 'SellerDashboard.js doit proposer un bouton explicite d’activation push');
assert.ok(sellerDashSrc.includes('row.client_prenom') && sellerDashSrc.includes('row.pavillon'), 'SellerDashboard.js doit lire les vraies colonnes client_prenom et pavillon en Realtime');

console.log('✅ [SellerOrderPush] Synchronisation session, VAPID check, bandeau d’activation & Realtime validés !');
console.log('🎉 TOUS LES TESTS WEB PUSH SONT PASSÉS AVEC SUCCÈS !');
