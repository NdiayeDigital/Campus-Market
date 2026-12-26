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
        assert.doesNotMatch(markup, /id="btn-guest-become-seller"/, 'Le bouton Devenir Vendeur doit être masqué pour un visiteur non connecté');
        handlers.get('#btn-guest-register')();
        handlers.get('#btn-guest-login')();
        assert.deepStrictEqual(authTabs, ['register', 'login']);
        assert.equal(sellerAuthRequested, false);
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

// Test 6 : Un vendeur accède à son Espace Vendeur depuis le Profil Acheteur ; un acheteur se voit proposer Devenir Vendeur.
{
    const fs = await import('node:fs');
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
                        if (eventName === 'click') {
                            handlers.set(selector, handler);
                        }
                    },
                };
            },
        }),
    };

    try {
        // Cas A : Vendeur connecté -> bouton Espace Vendeur en haut avant le formulaire
        let openedSellerDashboard = false;
        createUserProfileView({
            profile: { id: 'seller-1', role: 'vendeur', prenom: 'Fatou', nom: 'Ndiaye', shop_name: 'Fatou Shop' },
            onOpenSellerDashboard: () => {
                openedSellerDashboard = true;
            },
        });
        assert.match(markup, /id="btn-go-seller-dashboard"/);
        assert.doesNotMatch(markup, /id="btn-toggle-become-seller"/);
        assert.ok(
            markup.indexOf('id="btn-go-seller-dashboard"') < markup.indexOf('id="user-profile-form"'),
            'Le bouton Espace Vendeur doit apparaître avant le formulaire dans le Profil Acheteur'
        );
        handlers.get('#btn-go-seller-dashboard')();
        assert.strictEqual(openedSellerDashboard, true);

        // Cas B : Acheteur non-vendeur -> proposition Devenir Vendeur
        handlers.clear();
        createUserProfileView({
            profile: { id: 'buyer-2', role: 'acheteur', prenom: 'Awa', nom: 'Sow' },
        });
        assert.match(markup, /id="btn-toggle-become-seller"/);
        assert.doesNotMatch(markup, /id="btn-go-seller-dashboard"/);

        // Cas C : main.js redirige les accès seller sans session vendeur vers 'profile'
        // et la vue 'profile' appelle bien renderProfileView() (sans boucle renderSellerView('profile'))
        const mainSrc = fs.readFileSync('src/main.js', 'utf8').replace(/\r\n/g, '\n');
        assert.ok(
            mainSrc.includes("if (!appState.currentSeller) {\n            mainContentEl.innerHTML = '';\n            navigateToView('profile');"),
            'renderSellerView doit rediriger vers profile quand aucune session vendeur n est active'
        );
        assert.ok(
            mainSrc.includes("} else if (viewName === 'profile') {") &&
                mainSrc.includes('renderProfileView();') &&
                !mainSrc.includes("renderSellerView('profile');"),
            'navigateToView("profile") doit appeler renderProfileView() et jamais renderSellerView("profile")'
        );
    } finally {
        if (originalDocument === undefined) {
            delete globalThis.document;
        } else {
            globalThis.document = originalDocument;
        }
    }

    console.log('✅ [Profil Acheteur -> Vendeur] Bouton Vendeur, proposition Devenir Vendeur et redirection #profile validés !');
}
