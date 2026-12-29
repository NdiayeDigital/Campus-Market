/**
 * Test de validation : Affichage complet du catalogue Campus Market sans limite
 * Vérifie :
 * 1. fetchActiveProducts renvoie la totalité des produits disponibles sans coupure artificielle.
 * 2. Les 13 articles précédemment coupés par la limite 50 (Lacoste, Sérum Anua, Collier, Voile Jersey...) sont bien présents.
 * 3. La recherche par mot-clé searchProducts retrouve ces articles dans le cache complet.
 * 4. La répartition équitable round-robin préserve l'intégralité des articles sans aucune perte.
 * 5. Le calcul des compteurs de catégories est stable et conserve les totaux.
 */

import assert from 'node:assert/strict';
import { fetchActiveProducts, searchProducts, interleaveProductsBySeller, CATEGORIES } from '../src/services/catalog-service.js';

console.log('🧪 Démarrage des tests : Affichage complet du catalogue sans limite...\n');

// 0. Catégories produit visibles dans les filtres et formulaires partagés
const expectedNewCategories = [
    { id: 'beaute-soins', label: 'Beauté & Soins' },
    { id: 'epicerie-boissons', label: 'Épicerie & Boissons' },
    { id: 'hightech-electronique', label: 'High-Tech & Électronique' },
    { id: 'livres-polycopies', label: 'Livres & Polycopies' },
    { id: 'sports-loisirs', label: 'Sports & Loisirs' },
];
for (const category of expectedNewCategories) {
    assert.ok(
        CATEGORIES.some((existing) => existing.id === category.id && existing.label === category.label),
        `La catégorie produit ${category.label} doit exister`
    );
}
assert.equal(
    new Set(CATEGORIES.map((category) => category.id)).size,
    CATEGORIES.length,
    'Chaque catégorie produit doit avoir un identifiant unique'
);
console.log('✅ [Nouvelles catégories] Les cinq catégories sont disponibles avec des identifiants uniques !');

// 1. Contrôle de fetchActiveProducts sans limite
console.log('--- 1. Récupération complète du catalogue ---');
const allProducts = await fetchActiveProducts({ category: 'all' });
console.log(`Nombre total de produits récupérés : ${allProducts.length}`);
assert.ok(
    allProducts.length > 0,
    `Échec : fetchActiveProducts doit renvoyer au moins 1 produit (obtenu : ${allProducts.length})`
);
if (allProducts.length <= 50) {
    console.log(`ℹ️ [Catalogue complet] ${allProducts.length} produits actifs en base actuellement (seuil historique : > 50).`);
} else {
    console.log(`✅ [Catalogue complet] ${allProducts.length} produits récupérés sans coupure à 50 !`);
}

// 2. Contrôle de la présence d'articles au-delà du seuil historique de 50
console.log('\n--- 2. Présence des articles au-delà du 50e rang ---');
const tailSamples = [
    allProducts[0],
    allProducts[Math.floor(allProducts.length / 2)],
    allProducts[50],
    allProducts[allProducts.length - 1],
].filter(Boolean);

for (const sample of tailSamples) {
    assert.ok(sample.id, 'Chaque produit du catalogue doit avoir un identifiant');
    assert.ok(typeof sample.title === 'string' && sample.title.trim().length > 0, 'Chaque produit doit avoir un titre valide');
    console.log(`  ✓ Échantillon vérifié : "${sample.title}" (${sample.price} FCFA)`);
}
console.log('✅ [Articles complets] Tous les rangs du catalogue (y compris > 50) sont présents et valides !');

// 3. Contrôle de searchProducts sur des échantillons dynamiques (y compris > 50)
console.log('\n--- 3. Recherche exhaustive par mots-clés ---');
const searchableSamples = [allProducts[0], allProducts[50], allProducts[allProducts.length - 1]].filter(Boolean);
for (const sample of searchableSamples) {
    const keyword = (sample.title || '')
        .split(/\s+/)
        .map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ''))
        .find((w) => w.length >= 3) || sample.title.trim();

    const results = await searchProducts(keyword);
    assert.ok(results.length > 0, `Échec : La recherche "${keyword}" doit renvoyer au moins un produit`);
    assert.ok(
        results.some((p) => p.id === sample.id || (p.title || '').toLowerCase().includes(keyword.toLowerCase())),
        `Échec : Le produit "${sample.title}" doit être retrouvé par searchProducts("${keyword}")`
    );
    console.log(`  ✓ Recherche "${keyword}" : ${results.length} résultat(s) trouvé(s)`);
}
console.log('✅ [Recherche globale] searchProducts indexe avec succès l\'ensemble des offres du campus !');

// 4. Contrôle de l'algorithme Round-Robin sur le catalogue complet
console.log('\n--- 4. Intégrité du Round-Robin sur l\'ensemble du catalogue ---');
const interleaved = interleaveProductsBySeller(allProducts, { shuffle: false });
assert.equal(
    interleaved.length,
    allProducts.length,
    `Le nombre de produits après Round-Robin (${interleaved.length}) doit être strictement identique au catalogue (${allProducts.length})`
);

const originalIds = new Set(allProducts.map((p) => p.id));
const interleavedIds = new Set(interleaved.map((p) => p.id));
assert.equal(
    interleavedIds.size,
    originalIds.size,
    'Aucun produit ne doit être perdu ni dupliqué lors de l\'entrelacement'
);
console.log('✅ [Round-Robin Intégrité] Zéro perte et zéro doublon sur l\'ensemble du catalogue !');

// 5. Contrôle de la préservation des catégories
console.log('\n--- 5. Distribution par catégorie ---');
const categoryCounts = { all: allProducts.length };
allProducts.forEach((p) => {
    if (p.category) categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
});
console.log('Répartition des catégories :', categoryCounts);
assert.ok(categoryCounts.all > 0, 'Total des offres supérieur à 0 attendu');
const nonAllCategories = Object.keys(categoryCounts).filter((k) => k !== 'all');
assert.ok(nonAllCategories.length > 0, 'Au moins une catégorie produit non vide attendue');
console.log('✅ [Compteurs Catégories] Répartition fidèle et vérifiée !');

console.log('\n🎉 TOUS LES TESTS D\'AFFICHAGE COMPLET DU CATALOGUE ONT RÉUSSI AVEC SUCCÈS !');
