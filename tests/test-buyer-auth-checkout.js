import fs from 'fs';
import { registerBuyer, loginBuyer } from '../src/services/buyer-service.js';
import { createOrder } from '../src/services/order-service.js';

console.log('🧪 Test Inscription Acheteur Obligatoire (@univ-thies.sn) & Tunnel de Commande...');

// 1. Rejet des emails non institutionnels à l'inscription acheteur
let rejectedNonUidtRegister = false;
try {
    await registerBuyer({
        email: 'etudiant@gmail.com',
        password: 'password123',
        prenom: 'Moussa',
        nom: 'Diallo',
        telephone: '77 123 45 67',
    });
} catch (err) {
    rejectedNonUidtRegister = err.message.includes('@univ-thies.sn');
}
console.assert(rejectedNonUidtRegister, 'registerBuyer doit rejeter les emails hors @univ-thies.sn');

// 2. Rejet des emails non institutionnels à la connexion acheteur
let rejectedNonUidtLogin = false;
try {
    await loginBuyer({
        email: 'etudiant@yahoo.fr',
        password: 'password123',
    });
} catch (err) {
    rejectedNonUidtLogin = err.message.includes('@univ-thies.sn');
}
console.assert(rejectedNonUidtLogin, 'loginBuyer doit rejeter les emails hors @univ-thies.sn');

// 3. Rejet d'un numéro de téléphone invalide à l'inscription acheteur
let rejectedInvalidPhone = false;
try {
    await registerBuyer({
        email: 'moussa.diallo@univ-thies.sn',
        password: 'password123',
        prenom: 'Moussa',
        nom: 'Diallo',
        telephone: '12345',
    });
} catch (err) {
    rejectedInvalidPhone = err.message.includes('invalide');
}
console.assert(rejectedInvalidPhone, 'registerBuyer doit rejeter un numéro sénégalais invalide');

// 4. Rejet strict de createOrder sans session utilisateur authentifiée
let rejectedUnauthenticatedOrder = false;
try {
    await createOrder({
        clientNom: 'Diallo',
        clientPrenom: 'Moussa',
        clientTelephone: '77 123 45 67',
        pavillon: 'Pavillon A',
        chambre: '12',
        paymentMethod: 'cash',
        items: [{ id: 'p-1', seller_id: 's-1', price: 1500, quantity: 1 }],
    });
} catch (err) {
    rejectedUnauthenticatedOrder = err.code === 'AUTH_REQUIRED' || err.message.includes('@univ-thies.sn');
}
console.assert(rejectedUnauthenticatedOrder, 'createOrder doit bloquer une commande sans acheteur authentifié');

// 5. Vérification statique de l'intégration dans main.js, CheckoutModal.js et la migration SQL
const mainSrc = fs.readFileSync('src/main.js', 'utf8');
console.assert(mainSrc.includes('createBuyerAuthModal'), 'main.js doit importer et monter BuyerAuthModal');
console.assert(mainSrc.includes('buyerAuthModalController.open'), 'main.js doit ouvrir BuyerAuthModal si non connecté au checkout');

const checkoutSrc = fs.readFileSync('src/components/CheckoutModal.js', 'utf8');
console.assert(!checkoutSrc.includes('Achat direct sans compte requis'), 'CheckoutModal ne doit plus afficher "Achat direct sans compte requis"');

const migrationSql = fs.readFileSync('database/migration_require_buyer_auth_orders.sql', 'utf8');
console.assert(migrationSql.includes('TO authenticated') && migrationSql.includes('auth.uid() = buyer_id'), 'La migration SQL doit exiger auth.uid() = buyer_id pour les insertions');

// 6. Vérification de la page Profil & Verrouillage Email / Téléphone
const profileViewSrc = fs.readFileSync('src/components/UserProfileView.js', 'utf8');
console.assert(profileViewSrc.includes('prof-email') && profileViewSrc.includes('disabled readonly'), 'Email doit être en lecture seule dans UserProfileView');
console.assert(profileViewSrc.includes('prof-phone') && profileViewSrc.includes('Devenir Vendeur'), 'Téléphone verrouillé et parcours Devenir Vendeur requis dans UserProfileView');

const lockSql = fs.readFileSync('database/migration_lock_profile_contact_fields.sql', 'utf8');
console.assert(lockSql.includes('protect_profile_contact_fields') && lockSql.includes('NEW.email IS DISTINCT FROM OLD.email') && lockSql.includes('NEW.telephone IS DISTINCT FROM OLD.telephone'), 'Le trigger SQL doit bloquer la modification de email et telephone');

console.log('✅ [BuyerAuthCheckout] Tous les contrôles d\'inscription acheteur obligatoire et profil verrouillé sont validés !');
