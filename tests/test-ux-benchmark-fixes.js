/**
 * Tests unitaires ciblés pour les correctifs UX & qualité des données issus du benchmark live :
 * - catalog-service : getCategoryLabel, isProductUnavailable, relégation des ruptures/fermés en fin de grille
 * - ProductDetailModal / ProductCard : garde anti-inversion old_price <= price
 * - SellerShowcase : affichage propre quand 0 avis (pas de 5.0 / 100% fictif) et nom d'auteur rev.buyer_name
 * - QuickActionsGrid / Header / notifications : grille desktop 9 colonnes, logo non dupliqué, toast en bas
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
    getCategoryLabel,
    isProductUnavailable,
    interleaveProductsBySeller,
    groupProductsByCategory,
} from '../src/services/catalog-service.js';
import { favoritesStore } from '../src/services/favorites-store.js';
import { getCrossSellProducts } from '../src/components/ProductDetailModal.js';

console.log('🧪 Démarrage des tests unitaires UX Benchmark P0/P1...');

// 1. getCategoryLabel : conversion propre des slugs vers libellés humains
assert.equal(getCategoryLabel('plats-boissons'), 'Plats & Boissons');
assert.equal(getCategoryLabel('PLATS-BOISSONS'), 'Plats & Boissons');
assert.equal(getCategoryLabel('bijoux-accessoires'), 'Bijoux & Accessoires');
assert.equal(getCategoryLabel('fournitures'), 'Fournitures & Tech');
assert.equal(getCategoryLabel('hightech-electronique'), 'High-Tech & Électronique');
assert.equal(getCategoryLabel('nouvelle-categorie'), 'Nouvelle Categorie');
assert.equal(getCategoryLabel(''), 'Article');
console.log('✅ [getCategoryLabel] Formatage des catégories validé.');

// 2. isProductUnavailable : détection rupture / boutique fermée / suspendue
assert.equal(isProductUnavailable({ id: '1', stock: 5, seller: { is_open: true } }), false);
assert.equal(isProductUnavailable({ id: '2', seller: { is_open: true } }), false);
assert.equal(isProductUnavailable({ id: '3', stock: 0, seller: { is_open: true } }), true);
assert.equal(isProductUnavailable({ id: '4', stock: 5, seller: { is_open: false } }), true);
assert.equal(isProductUnavailable({ id: '5', stock: 5, seller: { is_open: true, is_suspended: true } }), true);
assert.equal(isProductUnavailable({ id: '6', stock: 5, seller: { role: 'suspendu' } }), true);
console.log('✅ [isProductUnavailable] Détection indisponibilité validée.');

// 3. interleaveProductsBySeller : les articles disponibles passent toujours avant les ruptures/fermés
const mixedCatalog = [
    { id: 'out-1', seller_id: 's1', stock: 0, is_promoted: true, seller: { is_open: true } },
    { id: 'closed-1', seller_id: 's2', stock: 5, seller: { is_open: false } },
    { id: 'ok-1', seller_id: 's3', stock: 4, seller: { is_open: true } },
    { id: 'ok-2', seller_id: 's4', stock: 2, is_promoted: true, seller: { is_open: true } },
];
const ordered = interleaveProductsBySeller(mixedCatalog, { shuffle: false });
assert.deepEqual(
    ordered.map((p) => p.id),
    ['ok-2', 'ok-1', 'out-1', 'closed-1'],
    'Les articles disponibles (promus puis standards) doivent précéder les articles en rupture ou fermés'
);
console.log('✅ [interleaveProductsBySeller] Relégation des ruptures/fermés en fin de grille validée.');

// 3b. groupProductsByCategory : regroupement par rayons normalisés et disponibles d'abord
const groupedInput = [
    { id: 'p-food-out', category: 'PLATS-BOISSONS', stock: 0, seller: { is_open: true } },
    { id: 'p-cloth-1', category: 'vetements', stock: 2, seller: { is_open: true } },
    { id: 'p-food-ok', category: 'plats-boissons', stock: 3, seller: { is_open: true } },
    { id: 'p-unknown', category: 'bricolage-inconnu', stock: 1, seller: { is_open: true } },
];
const shelves = groupProductsByCategory(groupedInput);
assert.deepEqual(shelves.map((s) => s.id), ['plats-boissons', 'vetements', 'autres']);
assert.deepEqual(shelves[0].products.map((p) => p.id), ['p-food-ok', 'p-food-out'], 'Les produits disponibles passent en premier dans chaque rayon');
assert.equal(shelves[0].label, 'Plats & Boissons');
assert.equal(shelves[2].products[0].id, 'p-unknown', 'Une catégorie inconnue retombe dans Autres');
console.log('✅ [groupProductsByCategory] Regroupement par rayons façon Amazon/Jumia validé.');

// 4. Vérifications statiques ciblées des garde-fous UI
const detailCode = fs.readFileSync('src/components/ProductDetailModal.js', 'utf8');
assert.ok(detailCode.includes('hasDiscount ? `<span class="text-sm text-slate-400 line-through">'), 'ProductDetailModal doit masquer old_price si <= price');
assert.ok(detailCode.includes('getCategoryLabel(p.category)'), 'ProductDetailModal doit afficher le libellé catégorie');

const cardCode = fs.readFileSync('src/components/ProductCard.js', 'utf8');
assert.ok(cardCode.includes('hasDiscount ? `<span class="text-[11px] text-slate-500 line-through'), 'ProductCard doit masquer old_price si <= price');

const showcaseCode = fs.readFileSync('src/components/seller/SellerShowcase.js', 'utf8');
assert.ok(showcaseCode.includes('Nouvelle boutique'), 'SellerShowcase doit afficher Nouvelle boutique quand 0 avis');
assert.ok(showcaseCode.includes('getCategoryLabel(cat)'), 'SellerShowcase doit formater les filtres catégories');
assert.ok(showcaseCode.includes('rev.buyer_name'), 'SellerShowcase doit utiliser rev.buyer_name avant le repli anonyme');

const quickActionsCode = fs.readFileSync('src/components/QuickActionsGrid.js', 'utf8');
assert.ok(quickActionsCode.includes('lg:grid-cols-9'), 'QuickActionsGrid doit tenir sur 1 ligne desktop (9 colonnes)');

const headerCode = fs.readFileSync('src/components/Header.js', 'utf8');
assert.ok(headerCode.includes('flex lg:hidden items-center gap-2.5 sm:gap-3 cursor-pointer group" id="header-logo-btn"'), 'Header doit masquer le logo dupliqué sur desktop');

const notifCode = fs.readFileSync('src/utils/notifications.js', 'utf8');
assert.ok(notifCode.includes('bottom-24') && notifCode.includes('lg:bottom-6'), 'Toast doit s’afficher en bas pour ne pas couvrir le bouton panier');

const checkoutCode = fs.readFileSync('src/components/CheckoutModal.js', 'utf8');
assert.ok(checkoutCode.includes('checkout-summary-total'), 'CheckoutModal doit afficher le récapitulatif du total');

const cartCode = fs.readFileSync('src/components/CartModal.js', 'utf8');
assert.ok(cartCode.includes('seller_shop_name || item.seller_name'), 'CartModal doit afficher le nom du vendeur');

// 5. favoritesStore : toggle, persistence en mémoire & notifications
favoritesStore.clearFavorites();
assert.equal(favoritesStore.getCount(), 0);
assert.equal(favoritesStore.isFavorite('prod-1'), false);
assert.equal(favoritesStore.toggleFavorite('prod-1'), true);
assert.equal(favoritesStore.isFavorite('prod-1'), true);
assert.equal(favoritesStore.getCount(), 1);
assert.equal(favoritesStore.toggleFavorite('prod-1'), false);
assert.equal(favoritesStore.isFavorite('prod-1'), false);
favoritesStore.clearFavorites();
console.log('✅ [favoritesStore] Toggle et compteur des favoris validés.');

// 6. getCrossSellProducts : recommandations du même vendeur & articles similaires
const sampleCatalog = [
    { id: 'cur', seller_id: 's1', category: 'plats-boissons', stock: 5, seller: { is_open: true } },
    { id: 'same-out', seller_id: 's1', category: 'plats-boissons', stock: 0, seller: { is_open: true } },
    { id: 'same-ok', seller_id: 's1', category: 'vetements', stock: 2, seller: { is_open: true } },
    { id: 'sim-ok', seller_id: 's2', category: 'PLATS-BOISSONS', stock: 3, seller: { is_open: true } },
    { id: 'other', seller_id: 's3', category: 'autres', stock: 4, seller: { is_open: true } },
];
const crossSell = getCrossSellProducts(sampleCatalog[0], sampleCatalog, 4);
assert.deepEqual(crossSell.sameSeller.map((p) => p.id), ['same-ok', 'same-out'], 'Articles du même vendeur avec disponibles en premier');
assert.deepEqual(crossSell.similar.map((p) => p.id), ['sim-ok'], 'Articles similaires normalisés hors même vendeur');
console.log('✅ [getCrossSellProducts] Recommandations cross-sell validées.');

console.log('✅ [Garde-fous UI] Toutes les assertions statiques P0/P1 sont passées.');
console.log('🎉 TOUS LES TESTS UX BENCHMARK P0/P1 ONT RÉUSSI !');
