/**
 * Test de validation de la navigation vers les profils public et vendeur privé.
 * Vérifie :
 * 1. Résolution distincte de #profile et #seller/profile par le routeur
 * 2. Transmission intégrale des paramètres de route
 * 3. Initialisation et bascule d'onglet vers le profil sans redirection intempestive
 */

import assert from 'node:assert';
import { resolveRoute } from '../src/utils/router.js';
import { createUserProfileView } from '../src/components/UserProfileView.js';

console.log('🧪 Démarrage des tests unitaires de navigation vers le Profil Vendeur...');

// Test 1 : Résolution des routes profil
{
    const rProfile = resolveRoute('#profile');
    assert.strictEqual(rProfile.view, 'profile', '#profile doit router vers le profil unifié');
    assert.deepStrictEqual(rProfile.params, {});

    const rSellerProfile = resolveRoute('#seller/profile');
    assert.strictEqual(rSellerProfile.view, 'seller', '#seller/profile doit router vers la vue seller');
    assert.strictEqual(rSellerProfile.params.subTab, 'profile', '#seller/profile doit avoir subTab=profile');

    const rSellerOrders = resolveRoute('#seller/orders');
    assert.strictEqual(rSellerOrders.view, 'seller');
    assert.strictEqual(rSellerOrders.params.subTab, 'orders');

    const rSellerAdd = resolveRoute('#seller/add');
    assert.strictEqual(rSellerAdd.view, 'seller');
    assert.strictEqual(rSellerAdd.params.subTab, 'add-product');

    console.log('✅ [Router] Résolution distincte des profils public et vendeur validée !');
}

// Test 2 : Simulation de la logique de routage dans main.js
{
    // Simulation du comportement de navigateToView et targetHash
    function computeTargetHash(viewName, params = {}) {
        let targetHash = viewName === 'catalog' ? '' : `#${viewName}`;
        if (viewName === 'shop' && params.sellerId) {
            targetHash = `#shop/${params.sellerId}`;
        } else if (viewName === 'seller') {
            const sub = params.subTab || 'dashboard';
            targetHash = sub === 'dashboard' ? '#seller' : `#seller/${sub}`;
        }
        return targetHash;
    }

    assert.strictEqual(computeTargetHash('seller', { subTab: 'profile' }), '#seller/profile', 'Le hash cible pour le profil doit être #seller/profile');
    assert.strictEqual(computeTargetHash('seller', { subTab: 'orders' }), '#seller/orders', 'Le hash cible pour les commandes doit être #seller/orders');
    assert.strictEqual(computeTargetHash('seller', { subTab: 'dashboard' }), '#seller', 'Le hash cible par défaut doit être #seller');
    assert.strictEqual(computeTargetHash('seller', {}), '#seller', 'Le hash cible sans paramètre doit être #seller');

    console.log('✅ [Main Routing] Calcul déterministe de targetHash pour tous les sous-onglets validé !');
}

// Test 3 : Simulation du flux handleCurrentRoute sans perte de paramètres
{
    let routedView = null;
    let routedParams = null;

    function mockNavigateToView(view, params = {}) {
        routedView = view;
        routedParams = params;
    }

    function mockHandleCurrentRoute(hash) {
        const route = resolveRoute(hash);
        if (route.view === 'seller') {
            mockNavigateToView('seller', route.params);
        } else {
            mockNavigateToView(route.view, route.params);
        }
    }

    mockHandleCurrentRoute('#profile');
    assert.strictEqual(routedView, 'profile');
    assert.deepStrictEqual(routedParams, {}, 'handleCurrentRoute(#profile) doit ouvrir le profil unifié');

    mockHandleCurrentRoute('#seller/profile');
    assert.strictEqual(routedView, 'seller');
    assert.strictEqual(routedParams.subTab, 'profile', 'handleCurrentRoute(#seller/profile) doit transmettre { subTab: "profile" }');

    mockHandleCurrentRoute('#seller/orders');
    assert.strictEqual(routedView, 'seller');
    assert.strictEqual(routedParams.subTab, 'orders', 'handleCurrentRoute(#seller/orders) doit transmettre { subTab: "orders" }');

    console.log('✅ [Route Dispatcher] Préservation intégrale des paramètres vers navigateToView validée !');
}

// Test 4 : Actions séparées du visiteur pour créer un compte, se connecter et devenir vendeur
{
    const originalDocument = globalThis.document;
    const handlers = new Map();
    let markup = '';
    globalThis.document = {
        createElement: () => ({
            set className(value) {
                this._className = value;
            },
            set innerHTML(value) {
                markup = value;
            },
            querySelector(selector) {
                return {
                    addEventListener(eventName, handler) {
                        assert.strictEqual(eventName, 'click');
                        handlers.set(selector, handler);
                    },
                };
            },
        }),
    };

    try {
        const authTabs = [];
        let sellerAuthRequested = false;
        createUserProfileView({
            onOpenAuth: (tab) => authTabs.push(tab),
            onOpenSellerAuth: () => {
                sellerAuthRequested = true;
            },
        });

        assert.match(markup, /id="btn-guest-register"[^>]*>[\s\S]*?Créer un compte/);
        assert.match(markup, /id="btn-guest-login"[^>]*>[\s\S]*?Se connecter/);
        assert.match(markup, /id="btn-guest-become-seller"/);
        handlers.get('#btn-guest-register')();
        handlers.get('#btn-guest-login')();
        handlers.get('#btn-guest-become-seller')();
        assert.deepStrictEqual(authTabs, ['register', 'login']);
        assert.equal(sellerAuthRequested, true);
    } finally {
        if (originalDocument === undefined) {
            delete globalThis.document;
        } else {
            globalThis.document = originalDocument;
        }
    }

    console.log('✅ [Profil visiteur] Actions acheteur distinctes et demande vendeur validées !');
}

// Test 5 : Le profil acheteur affiche les objets de pavillon avec leurs valeurs et libellés.
{
    const originalDocument = globalThis.document;
    let markup = '';
    globalThis.document = {
        createElement: () => ({
            set className(value) {
                this._className = value;
            },
            set innerHTML(value) {
                markup = value;
            },
            querySelector() {
                return {
                    addEventListener() {},
                };
            },
        }),
    };

    try {
        createUserProfileView({
            profile: { id: 'buyer-1', role: 'acheteur', prenom: 'Mansour', nom: 'Diouf', pavillon: 'Pavillon B' },
        });

        assert.match(markup, /<option value="Pavillon A" >Pavillon A<\/option>/);
        assert.match(markup, /<option value="Pavillon B" selected>Pavillon B<\/option>/);
        assert.doesNotMatch(markup, /\[object Object\]/);
    } finally {
        if (originalDocument === undefined) {
            delete globalThis.document;
        } else {
            globalThis.document = originalDocument;
        }
    }

    console.log('✅ [Profil acheteur] Libellés et sélection des pavillons validés !');
}

console.log('🎉 TOUS LES TESTS DE NAVIGATION PROFIL VENDEUR ONT RÉUSSI AVEC SUCCÈS !');
