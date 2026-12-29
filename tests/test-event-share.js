/**
 * Tests unitaires pour le partage d'événements campus (liens directs, messages, WhatsApp).
 */
import assert from 'node:assert/strict';
import {
    getEventShareUrl,
    getEventShareText,
    getEventWhatsAppShareUrl,
    getDonationShareUrl,
    getDonationShareText,
    getDonationWhatsAppShareUrl,
} from '../src/utils/share.js';

console.log('🧪 Démarrage des tests unitaires du partage d\'événements...');

const sampleEvent = {
    id: 'evt-uidt-2026',
    title: 'Gala d\'intégration AES',
    location: 'Amphi C - UIDT',
    starts_at: '2026-12-20T20:00:00Z',
    price_fcfa: 2000,
    partner: { name: 'Amicale des Étudiants en Sciences' },
};

const url = getEventShareUrl(sampleEvent.id);
assert.equal(url, 'https://campusmarket-uidt.com/evenement/evt-uidt-2026');

const text = getEventShareText(sampleEvent);
assert.ok(text.includes('Gala d\'intégration AES'), 'Le titre doit apparaître dans le texte de partage');
assert.ok(text.includes('Amicale des Étudiants en Sciences'), 'Le nom de l\'amicale doit apparaître');
assert.ok(text.includes('Amphi C - UIDT'), 'Le lieu doit apparaître');
assert.ok(text.includes('FCFA'), 'Le tarif doit apparaître pour un événement payant');

const freeText = getEventShareText({ ...sampleEvent, price_fcfa: 0 });
assert.ok(!freeText.includes('Gratuit') && !freeText.includes('🎟️'), 'Un événement à 0 FCFA ne doit pas mentionner Gratuit');

const waUrl = getEventWhatsAppShareUrl(sampleEvent);
assert.ok(waUrl.startsWith('https://wa.me/?text='), 'L\'URL WhatsApp doit utiliser wa.me');
assert.ok(waUrl.includes(encodeURIComponent(url)), 'L\'URL WhatsApp doit inclure le lien de l\'événement encodé');

assert.equal(getEventWhatsAppShareUrl(null), '');

const sampleDonation = {
    id: 'don-uidt-2026',
    title: 'Caisse sociale AES',
    goal_amount_fcfa: 100000,
    partner: { name: 'Amicale des Étudiants en Sciences' },
};
const donUrl = getDonationShareUrl(sampleDonation.id);
assert.equal(donUrl, 'https://campusmarket-uidt.com/donations?id=don-uidt-2026');
const donText = getDonationShareText(sampleDonation);
assert.ok(donText.includes('Caisse sociale AES'));
assert.ok(donText.includes('Amicale des Étudiants en Sciences'));
assert.ok(donText.includes('100'));
const donWaUrl = getDonationWhatsAppShareUrl(sampleDonation);
assert.ok(donWaUrl.startsWith('https://wa.me/?text='));
assert.ok(donWaUrl.includes(encodeURIComponent(donUrl)));
assert.equal(getDonationWhatsAppShareUrl(null), '');

console.log('✅ Tous les tests de partage d\'événements et dons ont réussi !');
