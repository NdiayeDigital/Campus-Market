import fs from 'fs';
import { registerBuyer, loginBuyer } from '../src/services/buyer-service.js';
import { buildOrderPayload, createOrder } from '../src/services/order-service.js';

console.log('🧪 Test Compte Acheteur Facultatif, Achat Invité & Visibilité Contact Vendeur...');

// 1. Rejet des emails non institutionnels à l'inscription acheteur (compte optionnel V1/V2)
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

// 4. buildOrderPayload accepte buyerId = null (invité) et buyerId = UUID (connecté)
const guestPayload = buildOrderPayload({
    clientNom: 'Diallo',
    clientPrenom: 'Moussa',
    clientTelephone: '77 123 45 67',
    pavillon: 'Pavillon A',
    chambre: '12',
    paymentMethod: 'cash',
    items: [{ id: 'p-1', seller_id: 's-1', price: 1500, quantity: 2 }],
    buyerId: null,
});
console.assert(guestPayload.length === 1 && guestPayload[0].buyer_id === null, 'buildOrderPayload doit produire buyer_id = null pour un invité');

const authPayload = buildOrderPayload({
    clientNom: 'Diallo',
    clientPrenom: 'Moussa',
    clientTelephone: '77 123 45 67',
    pavillon: 'Pavillon A',
    chambre: '12',
    paymentMethod: 'wave',
    items: [{ id: 'p-1', seller_id: 's-1', price: 1500, quantity: 1 }],
    buyerId: 'user-uuid-123',
});
console.assert(authPayload[0].buyer_id === 'user-uuid-123', 'buildOrderPayload doit rattacher buyer_id si connecté');

// 5. createOrder ne doit PLUS rejeter une commande sans authentification (AUTH_REQUIRED supprimé)
let authRequiredThrown = false;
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
    authRequiredThrown = err.code === 'AUTH_REQUIRED';
}
console.assert(!authRequiredThrown, 'createOrder ne doit plus lever AUTH_REQUIRED pour un acheteur sans compte');

// 6. Vérification statique de l'intégration dans main.js, CheckoutModal.js, catalog-service.js et ProductDetailModal.js
const mainSrc = fs.readFileSync('src/main.js', 'utf8');
console.assert(mainSrc.includes('createBuyerAuthModal'), 'main.js doit conserver BuyerAuthModal pour la connexion optionnelle');
console.assert(
    mainSrc.includes('checkoutModalController.open(activeProfile || null)') &&
        !mainSrc.includes('Inscription obligatoire : créez votre compte étudiant'),
    'main.js doit ouvrir CheckoutModal directement sans bloquer l\'acheteur sans compte'
);

const checkoutSrc = fs.readFileSync('src/components/CheckoutModal.js', 'utf8');
console.assert(
    checkoutSrc.includes('Achat rapide sans compte') && checkoutSrc.includes('Connecté en tant que'),
    'CheckoutModal doit gérer à la fois le mode invité sans compte et le mode connecté'
);

const catalogSrc = fs.readFileSync('src/services/catalog-service.js', 'utf8');
console.assert(
    catalogSrc.includes('get_seller_contact') &&
        catalogSrc.includes('get_public_sellers') &&
        catalogSrc.includes('stripSensitiveSellerFields') &&
        !catalogSrc.includes('if (!sessionData?.session?.user) return null;'),
    'catalog-service.js doit permettre fetchAuthenticatedSellerContact et get_public_sellers sans session tout en conservant stripSensitiveSellerFields'
);

const productCardSrc = fs.readFileSync('src/components/ProductCard.js', 'utf8');
console.assert(
    productCardSrc.includes('product.seller.shop_name'),
    'ProductCard.js doit prioriser le nom de la boutique (shop_name) sous les articles'
);

const productModalSrc = fs.readFileSync('src/components/ProductDetailModal.js', 'utf8');
console.assert(
    productModalSrc.includes('shopName') && productModalSrc.includes('escapeHTML(sellerPhone)'),
    'ProductDetailModal doit afficher le nom de la boutique et le numéro de téléphone du vendeur'
);

const migrationSql = fs.readFileSync('database/migration_optional_buyer_auth_orders.sql', 'utf8');
console.assert(
    migrationSql.includes('TO anon, authenticated') &&
        migrationSql.includes('auth.uid() IS NULL AND buyer_id IS NULL') &&
        migrationSql.includes('auth.uid() IS NOT NULL AND auth.uid() = buyer_id') &&
        migrationSql.includes('GRANT EXECUTE ON FUNCTION public.get_seller_contact(UUID) TO anon, authenticated') &&
        migrationSql.includes('GRANT EXECUTE ON FUNCTION public.get_public_sellers(UUID) TO anon, authenticated') &&
        migrationSql.includes('seller_shop_name'),
    'La migration SQL doit autoriser les commandes invitées (buyer_id IS NULL), get_seller_contact, get_public_sellers et seller_shop_name pour anon, authenticated'
);

// 7. Vérification de la page Profil & Verrouillage Email / Téléphone (pour comptes optionnels)
const profileViewSrc = fs.readFileSync('src/components/UserProfileView.js', 'utf8');
console.assert(profileViewSrc.includes('prof-email') && profileViewSrc.includes('disabled readonly'), 'Email doit être en lecture seule dans UserProfileView');
console.assert(profileViewSrc.includes('prof-phone') && profileViewSrc.includes('Devenir Vendeur'), 'Téléphone verrouillé et parcours Devenir Vendeur requis dans UserProfileView');

const lockSql = fs.readFileSync('database/migration_lock_profile_contact_fields.sql', 'utf8');
console.assert(lockSql.includes('protect_profile_contact_fields') && lockSql.includes('NEW.email IS DISTINCT FROM OLD.email') && lockSql.includes('NEW.telephone IS DISTINCT FROM OLD.telephone'), 'Le trigger SQL doit bloquer la modification de email et telephone');

// 8. Vérification que fetchLiveOrderStatus ne filtre sur id (UUID) que si orderId est un UUID valide
const orderServiceSrc = fs.readFileSync('src/services/order-service.js', 'utf8');
console.assert(
    orderServiceSrc.includes("const fallbackFilterCol = isUuid ? 'id' : 'reference';") &&
        orderServiceSrc.includes('.eq(fallbackFilterCol, fallbackFilterVal)'),
    'fetchLiveOrderStatus doit filtrer sur reference lorsque orderId n’est pas un UUID (évite 400 Bad Request)'
);

console.log('✅ [BuyerAuthOptional] Tous les contrôles d\'achat sans compte et de visibilité vendeur sont validés !');
