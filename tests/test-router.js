/**
 * Suite de tests unitaires pour le routeur d'URL Campus Market.
 * Valide la résolution des liens partagés de boutique (#shop, #seller, ?shop=) et backoffice.
 */

import assert from 'node:assert/strict';
import { resolveRoute } from '../src/utils/router.js';

console.log('🧪 Démarrage des tests unitaires du routeur d\'URL...');

// Test 1: Ancien lien partagé #seller/UUID (cas critique rapporté par l'utilisateur)
const r1 = resolveRoute('#seller/7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r1.view, 'shop', 'Le lien #seller/UUID doit ouvrir la vitrine shop et NON le backoffice seller');
assert.equal(r1.params.sellerId, '7c914185-e3ef-4c7f-8931-a660f7885b65', 'Le sellerId doit être correctement extrait');
console.log('✅ [#seller/UUID] Résolution rétroactive vers la vitrine marchande validée !');

// Test 2: #seller/UUID avec slash terminal ou query param WhatsApp
const r2 = resolveRoute('#seller/7c914185-e3ef-4c7f-8931-a660f7885b65/?utm_source=whatsapp');
assert.equal(r2.view, 'shop');
assert.equal(r2.params.sellerId, '7c914185-e3ef-4c7f-8931-a660f7885b65', 'Le sellerId doit être nettoyé du slash et des query params');
console.log('✅ [#seller/UUID/?query] Nettoyage des trailing slashes et paramètres URL validé !');

// Test 3: Nouveau format standard #shop/UUID
const r3 = resolveRoute('#shop/7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r3.view, 'shop');
assert.equal(r3.params.sellerId, '7c914185-e3ef-4c7f-8931-a660f7885b65');
console.log('✅ [#shop/UUID] Format standard de vitrine marchande validé !');

// Test 4: Tolérance #vendeur/UUID
const r4 = resolveRoute('#vendeur/7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r4.view, 'shop');
assert.equal(r4.params.sellerId, '7c914185-e3ef-4c7f-8931-a660f7885b65');
console.log('✅ [#vendeur/UUID] Tolérance de l\'alias français validée !');

// Test 5: Query param direct (?shop=UUID)
const r5 = resolveRoute('', '?shop=7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r5.view, 'shop');
assert.equal(r5.params.sellerId, '7c914185-e3ef-4c7f-8931-a660f7885b65');
console.log('✅ [?shop=UUID] Résolution par paramètre URL de recherche validée !');

// Test 6: Espace Vendeur Privé (#seller sans identifiant UUID)
const r6 = resolveRoute('#seller');
assert.equal(r6.view, 'seller');
assert.equal(r6.params.subTab, 'dashboard');

const r6b = resolveRoute('#seller?payment=success&session_id=123');
assert.equal(r6b.view, 'seller', '#seller avec query de retour paiement doit rester sur seller');
assert.equal(r6b.params.subTab, 'dashboard');

const r6_orders = resolveRoute('#seller/orders');
assert.equal(r6_orders.view, 'seller');
assert.equal(r6_orders.params.subTab, 'orders');

const r6_products = resolveRoute('#seller/products');
assert.equal(r6_products.view, 'seller');
assert.equal(r6_products.params.subTab, 'products');

const r6_add = resolveRoute('#seller/add');
assert.equal(r6_add.view, 'seller');
assert.equal(r6_add.params.subTab, 'add-product');

console.log('✅ [#seller & sous-onglets] Préservation et navigation Espace Vendeur validées !');

// Test 7: SuperAdmin (#admin)
const r7 = resolveRoute('#admin');
assert.equal(r7.view, 'admin');
console.log('✅ [#admin] Accès SuperAdmin validé !');

// Test 8: Commandes (#orders)
const r8 = resolveRoute('#orders');
assert.equal(r8.view, 'orders');
console.log('✅ [#orders] Suivi des commandes validé !');

// Test 9: Fiche produit (#product/UUID)
const r9 = resolveRoute('#product/449ec51b-8bd5-4311-afb6-fdada19dbc0e');
assert.equal(r9.view, 'product');
assert.equal(r9.params.productId, '449ec51b-8bd5-4311-afb6-fdada19dbc0e');
console.log('✅ [#product/UUID] Fiche produit deep-link validée !');

// Test 10: Profil public/unifié (#profile) et profil vendeur privé
const r10_profile = resolveRoute('#profile');
assert.equal(r10_profile.view, 'profile', '#profile doit ouvrir le profil unifié et non le backoffice vendeur');
assert.deepEqual(r10_profile.params, {});

const r10_seller_profile = resolveRoute('#seller/profile');
assert.equal(r10_seller_profile.view, 'seller');
assert.equal(r10_seller_profile.params.subTab, 'profile');
console.log('✅ [#profile] Profil unifié et [#seller/profile] profil vendeur privé validés !');

// Test 11: Pages institutionnelles et légales (#about, #terms, #privacy)
const r11_about = resolveRoute('#about');
assert.equal(r11_about.view, 'about');
const r11_about_alias = resolveRoute('#a-propos');
assert.equal(r11_about_alias.view, 'about');
console.log('✅ [#about & #a-propos] Résolution de la page À Propos validée !');

const r11_terms = resolveRoute('#terms');
assert.equal(r11_terms.view, 'terms');
const r11_cgu = resolveRoute('#cgu');
assert.equal(r11_cgu.view, 'terms');
const r11_cond = resolveRoute('#conditions');
assert.equal(r11_cond.view, 'terms');
console.log('✅ [#terms & #cgu] Résolution des Conditions d\'Utilisation validée !');

const r11_privacy = resolveRoute('#privacy');
assert.equal(r11_privacy.view, 'privacy');
const r11_conf = resolveRoute('#confidentialite');
assert.equal(r11_conf.view, 'privacy');
console.log('✅ [#privacy & #confidentialite] Résolution de la Politique de Confidentialité validée !');

// Test 12: Pages Vie de Campus actuelles et à venir (#logements, #evenements, #partenaires)
assert.equal(resolveRoute('#logements').view, 'housing');
assert.equal(resolveRoute('#amicales').view, 'housing');
assert.deepEqual(resolveRoute('#logements/publier'), { view: 'housing', params: { openSubmit: true } });
assert.deepEqual(resolveRoute('#logements?publish=1'), { view: 'housing', params: { openSubmit: true } });
assert.deepEqual(resolveRoute('#seller/add-product'), { view: 'seller', params: { subTab: 'add-product' } });
assert.equal(resolveRoute('#evenements').view, 'events');
assert.equal(resolveRoute('#partenaires').view, 'partners');

// Deep-linking événements (avec préservation de la casse)
const r12_evt1 = resolveRoute('#evenements?id=Evt-ABC-123');
assert.equal(r12_evt1.view, 'events');
assert.equal(r12_evt1.params.eventId, 'Evt-ABC-123');

const r12_evt2 = resolveRoute('#events?id=7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r12_evt2.view, 'events');
assert.equal(r12_evt2.params.eventId, '7c914185-e3ef-4c7f-8931-a660f7885b65');

const r12_evt3 = resolveRoute('#evenements/7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r12_evt3.view, 'events');
assert.equal(r12_evt3.params.eventId, '7c914185-e3ef-4c7f-8931-a660f7885b65');

const r12_evt4 = resolveRoute('', '?event=7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r12_evt4.view, 'events');
assert.equal(r12_evt4.params.eventId, '7c914185-e3ef-4c7f-8931-a660f7885b65');

// Deep-linking dons & solidarité
assert.equal(resolveRoute('#dons').view, 'donations');
assert.equal(resolveRoute('#solidarite').view, 'donations');
const r12_don1 = resolveRoute('#dons?id=Don-UIDT-01');
assert.equal(r12_don1.view, 'donations');
assert.equal(r12_don1.params.donationId, 'Don-UIDT-01');
const r12_don2 = resolveRoute('#don/7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r12_don2.view, 'donations');
assert.equal(r12_don2.params.donationId, '7c914185-e3ef-4c7f-8931-a660f7885b65');
const r12_don3 = resolveRoute('', '?don=7c914185-e3ef-4c7f-8931-a660f7885b65');
assert.equal(r12_don3.view, 'donations');
assert.equal(r12_don3.params.donationId, '7c914185-e3ef-4c7f-8931-a660f7885b65');
console.log('✅ [#logements, #evenements, #dons, #partenaires + deep-link] Résolution des pages Vie de Campus validée !');

// Test 13: Catalogue par défaut
const r10 = resolveRoute('');
assert.equal(r10.view, 'catalog');
const r10b = resolveRoute('#');
assert.equal(r10b.view, 'catalog');
console.log('✅ [Catalogue] Repli par défaut validé !');

console.log('🎉 TOUS LES TESTS DU ROUTEUR ONT RÉUSSI AVEC SUCCÈS !');
