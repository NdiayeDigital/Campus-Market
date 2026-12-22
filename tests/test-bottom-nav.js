/**
 * Tests unitaires pour le composant de navigation multi-format (BottomNav & Sidebar Desktop).
 * Vérifie notamment le comportement des boutons de navigation profil/vendeur,
 * l'absence d'erreur de portée (ReferenceError) et la réactivité à la connexion/déconnexion.
 */

import assert from 'node:assert';
import { register } from 'node:module';

// Intercepteur Node pour les imports d'images (ex: .webp)
const loaderCode = `
export async function load(url, context, nextLoad) {
  if (url.endsWith('.webp') || url.endsWith('.jpg') || url.endsWith('.png') || url.endsWith('.svg')) {
    return {
      format: 'module',
      shortCircuit: true,
      source: 'export default "/assets/mock-image.webp";',
    };
  }
  return nextLoad(url, context);
}
`;
const loaderUrl = 'data:text/javascript;base64,' + Buffer.from(loaderCode).toString('base64');
register(loaderUrl);

// Mock DOM minimal et robuste pour les tests de composants en environnement Node
class MockElement {
    constructor(tag) {
        this.tagName = tag;
        this.id = '';
        this.className = '';
        this._innerHTML = '';
        this.listeners = {};
        this._children = {};
        this.classList = {
            add: () => {},
            remove: () => {},
            toggle: () => {},
            replace: () => {},
        };
    }

    set innerHTML(html) {
        this._innerHTML = html;
        this._children = {};
    }

    get innerHTML() {
        return this._innerHTML;
    }

    addEventListener(event, handler) {
        if (!this.listeners[event]) this.listeners[event] = [];
        this.listeners[event].push(handler);
    }

    click() {
        const cbs = this.listeners['click'] || [];
        for (const cb of cbs) {
            cb({ currentTarget: this });
        }
    }

    querySelectorAll() {
        return [];
    }

    setAttribute() {}

    querySelector(selector) {
        if (!this._children[selector]) {
            this._children[selector] = new MockElement('div');
            this._children[selector].id = selector.replace(/^[#.]/, '');
        }
        return this._children[selector];
    }
}

global.document = {
    createElement: (tag) => new MockElement(tag),
};

console.log('🧪 Démarrage des tests unitaires du composant BottomNav & Sidebar...');

const { createBottomNav } = await import('../src/components/BottomNav.js');

// Test 1 : Vendeur initialement connecté (Vendeur classique)
{
    let targetView = null;
    const nav = createBottomNav({
        activeTab: 'catalog',
        seller: { role: 'vendeur', prenom: 'Fatou', nom: 'Diop' },
        onNavigate: (view) => {
            targetView = view;
        },
    });

    assert.ok(nav.innerHTML.includes('Profil'), 'Le libellé mobile doit afficher Profil');
    assert.ok(nav.innerHTML.includes('Mon Profil (Fatou)'), 'La sidebar desktop doit afficher Mon Profil (Fatou)');

    // Clic sur l'onglet mobile profil
    const mobileBtn = nav.querySelector('#bnav-tab-seller');
    assert.doesNotThrow(() => {
        mobileBtn.click();
    }, 'Le clic sur #bnav-tab-seller ne doit pas lever de ReferenceError');
    assert.strictEqual(targetView, 'profile', 'Le clic mobile doit naviguer vers la vue "profile"');

    // Clic sur le bouton de la sidebar desktop
    targetView = null;
    const desktopBtn = nav.querySelector('#sidebar-tab-seller');
    assert.doesNotThrow(() => {
        desktopBtn.click();
    }, 'Le clic sur #sidebar-tab-seller ne doit pas lever de ReferenceError');
    assert.strictEqual(targetView, 'profile', 'Le clic desktop doit naviguer vers la vue "profile"');

    console.log('✅ [BottomNav] Navigation vers "profile" pour un utilisateur connecté validée !');
}

// Test 2 : Utilisateur initialement déconnecté (Visiteur)
{
    let targetView = null;
    const nav = createBottomNav({
        activeTab: 'catalog',
        seller: null,
        onNavigate: (view) => {
            targetView = view;
        },
    });

    assert.ok(nav.innerHTML.includes('Profil'), 'Le libellé mobile doit afficher Profil quand déconnecté');
    assert.ok(nav.innerHTML.includes('Mon Profil'), 'La sidebar desktop doit afficher Mon Profil quand déconnecté');

    const mobileBtn = nav.querySelector('#bnav-tab-seller');
    mobileBtn.click();
    assert.strictEqual(targetView, 'profile', 'Le clic mobile déconnecté doit ouvrir la vue profil');

    targetView = null;
    const desktopBtn = nav.querySelector('#sidebar-tab-seller');
    desktopBtn.click();
    assert.strictEqual(targetView, 'profile', 'Le clic desktop déconnecté doit ouvrir la vue profil');

    console.log('✅ [BottomNav] Navigation vers "profile" pour un visiteur déconnecté validée !');
}

// Test 3 : Changement d'état dynamique via setSeller()
{
    let targetView = null;
    const nav = createBottomNav({
        activeTab: 'catalog',
        seller: null,
        onNavigate: (view) => {
            targetView = view;
        },
    });

    // Connexion après coup (Acheteur ou SuperAdmin)
    nav.setSeller({ role: 'acheteur', prenom: 'Moussa' });
    assert.ok(nav.innerHTML.includes('Mon Profil (Moussa)'), 'Doit basculer vers Mon Profil (Moussa) après setSeller');

    const mobileBtn = nav.querySelector('#bnav-tab-seller');
    mobileBtn.click();
    assert.strictEqual(targetView, 'profile', 'Après setSeller, le clic mobile doit naviguer vers "profile"');

    targetView = null;
    const desktopBtn = nav.querySelector('#sidebar-tab-seller');
    desktopBtn.click();
    assert.strictEqual(targetView, 'profile', 'Après setSeller, le clic desktop doit naviguer vers "profile"');

    // Déconnexion via setSeller(null)
    targetView = null;
    nav.setSeller(null);
    assert.ok(nav.innerHTML.includes('Mon Profil'), 'Doit repasser en Mon Profil après déconnexion');

    mobileBtn.click();
    assert.strictEqual(targetView, 'profile', 'Après déconnexion, le clic mobile doit renvoyer vers "profile"');

    desktopBtn.click();
    assert.strictEqual(targetView, 'profile', 'Après déconnexion, le clic desktop doit renvoyer vers "profile"');

    console.log('✅ [BottomNav] Bascule dynamique de setSeller (connexion/déconnexion) validée !');
}

// Test 4 : Onglet Services (MyExpresso Hub) & visibilité des pages clés dans la sidebar
{
    let servicesOpened = false;
    const nav = createBottomNav({
        activeTab: 'catalog',
        seller: null,
        onOpenServices: () => {
            servicesOpened = true;
        },
    });

    assert.ok(nav.innerHTML.includes('Services'), 'La barre mobile doit afficher l\'onglet Services');
    assert.ok(nav.innerHTML.includes('Logements &amp; Amicales') || nav.innerHTML.includes('Logements & Amicales'), 'La sidebar doit exposer Logements & Amicales');
    assert.ok(nav.innerHTML.includes('Événements Campus'), 'La sidebar doit exposer Événements Campus');
    assert.ok(nav.innerHTML.includes('Passer une annonce'), 'La sidebar doit exposer Passer une annonce');
    assert.ok(nav.innerHTML.includes('Devenir ambassadeur'), 'La sidebar doit exposer Devenir ambassadeur');
    assert.ok(!nav.innerHTML.includes('Classement Vendeurs'), 'La sidebar ne doit plus exposer Classement Vendeurs');
    assert.ok(nav.innerHTML.includes('Nos Partenaires'), 'La sidebar doit exposer Nos Partenaires');

    nav.querySelector('#bnav-tab-services').click();
    assert.strictEqual(servicesOpened, true, 'Le clic sur #bnav-tab-services doit ouvrir le hub Services');

    // Vérification du retour en haut au toucher de la zone libre de #mobile-bottom-nav
    const origWindow = globalThis.window;
    let scrollCalls = [];
    globalThis.window = { scrollTo: (opts) => scrollCalls.push(opts) };
    try {
        const mobileNav = nav.querySelector('#mobile-bottom-nav');
        const clickHandlers = mobileNav.listeners.click || [];
        assert.ok(clickHandlers.length > 0, 'Un écouteur click doit être attaché sur #mobile-bottom-nav');
        clickHandlers.forEach((fn) => fn({ target: { closest: () => null } }));
        assert.strictEqual(scrollCalls.length, 1, 'Le clic sur la zone libre du bottom-nav doit remonter en haut');
        assert.strictEqual(scrollCalls[0]?.top, 0);

        clickHandlers.forEach((fn) => fn({ target: { closest: () => ({}) } }));
        assert.strictEqual(scrollCalls.length, 1, 'Le clic sur un bouton enfant ne doit pas déclencher le scroll-to-top du conteneur');
    } finally {
        if (origWindow === undefined) delete globalThis.window;
        else globalThis.window = origWindow;
    }

    console.log('✅ [BottomNav] Onglet Services, retour en haut & visibilité des pages Vie de Campus validés !');
}

// Test 5 : Bouton central « + » et menu de publication (annonce produit / logement)
{
    let productTriggered = 0;
    let housingTriggered = 0;
    const appendedNodes = [];
    const keyListeners = {};

    const origBody = global.document.body;
    const origGetById = global.document.getElementById;
    const origAddEvt = global.document.addEventListener;
    const origRemoveEvt = global.document.removeEventListener;

    global.document.body = {
        appendChild: (node) => {
            node.remove = () => {
                const idx = appendedNodes.indexOf(node);
                if (idx >= 0) appendedNodes.splice(idx, 1);
            };
            appendedNodes.push(node);
        },
    };
    global.document.getElementById = (id) => appendedNodes.find((n) => n.id === id) || null;
    global.document.addEventListener = (evt, fn) => {
        if (!keyListeners[evt]) keyListeners[evt] = [];
        keyListeners[evt].push(fn);
    };
    global.document.removeEventListener = (evt, fn) => {
        if (!keyListeners[evt]) return;
        keyListeners[evt] = keyListeners[evt].filter((cb) => cb !== fn);
    };

    try {
        const nav = createBottomNav({
            activeTab: 'catalog',
            seller: null,
            onPublishProduct: () => {
                productTriggered += 1;
            },
            onPublishHousing: () => {
                housingTriggered += 1;
            },
        });

        assert.ok(nav.innerHTML.includes('id="bnav-tab-publish"'), 'Le bouton central « + » (#bnav-tab-publish) doit être présent');
        assert.ok(!nav.innerHTML.includes('id="bnav-tab-cart"'), 'Le bouton Panier mobile central doit être remplacé par le bouton « + »');
        assert.ok(nav.innerHTML.includes('id="sidebar-tab-cart"'), 'Le Panier desktop dans la sidebar doit rester présent');

        // Ouverture du menu
        nav.querySelector('#bnav-tab-publish').click();
        const overlay = nav.getPublishMenuOverlay();
        assert.ok(overlay, 'Le menu de publication doit être créé au clic sur « + »');
        assert.strictEqual(appendedNodes.length, 1, 'Le menu doit être monté dans document.body');
        assert.ok(overlay.innerHTML.includes('Publier une annonce'), 'Option 1 « Publier une annonce » requise');
        assert.ok(overlay.innerHTML.includes('fa-tag'), 'Icône représentative pour Publier une annonce requise');
        assert.ok(overlay.innerHTML.includes('Publier un logement'), 'Option 2 « Publier un logement » requise');
        assert.ok(overlay.innerHTML.includes('fa-house-chimney'), 'Icône représentative pour Publier un logement requise');
        assert.ok(overlay.innerHTML.includes('chambre, un appartement, un studio ou une colocation'), 'Description logement requise');

        // Sélection option 1 : Publier une annonce
        overlay.querySelector('#publish-option-product').click();
        assert.strictEqual(productTriggered, 1, 'Le clic sur Publier une annonce doit appeler onPublishProduct');
        assert.strictEqual(nav.getPublishMenuOverlay(), null, 'Le menu doit se fermer après sélection');

        // Réouverture et sélection option 2 : Publier un logement
        nav.querySelector('#bnav-tab-publish').click();
        const overlay2 = nav.getPublishMenuOverlay();
        assert.ok(overlay2, 'Le menu doit pouvoir se rouvrir');
        overlay2.querySelector('#publish-option-housing').click();
        assert.strictEqual(housingTriggered, 1, 'Le clic sur Publier un logement doit appeler onPublishHousing');
        assert.strictEqual(nav.getPublishMenuOverlay(), null, 'Le menu doit se fermer après sélection du logement');

        // Réouverture et fermeture via Échap
        nav.querySelector('#bnav-tab-publish').click();
        assert.ok(nav.getPublishMenuOverlay(), 'Menu ouvert avant Escape');
        (keyListeners.keydown || []).forEach((fn) => fn({ key: 'Escape' }));
        assert.strictEqual(nav.getPublishMenuOverlay(), null, 'La touche Escape doit fermer le menu');

        // Réouverture et fermeture via bouton fermer
        nav.querySelector('#bnav-tab-publish').click();
        nav.getPublishMenuOverlay().querySelector('#publish-menu-close').click();
        assert.strictEqual(nav.getPublishMenuOverlay(), null, 'Le bouton fermer doit fermer le menu');

        console.log('✅ [BottomNav] Bouton central « + » et menu de publication validés !');
    } finally {
        global.document.body = origBody;
        global.document.getElementById = origGetById;
        global.document.addEventListener = origAddEvt;
        global.document.removeEventListener = origRemoveEvt;
    }
}

console.log('🎉 TOUS LES TESTS UNITAIRES DU COMPOSANT BOTTOMNAV SONT PASSÉS AVEC SUCCÈS !');
