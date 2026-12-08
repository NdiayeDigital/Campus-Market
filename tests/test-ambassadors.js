import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
    normalizeAmbassadorCode,
    computeAmbassadorReward,
    formatAmbassadorsWhatsAppSummary,
} from '../src/services/ambassador-service.js';
import { createUserProfileView } from '../src/components/UserProfileView.js';
import { getAmbassadorReferralUrl, getAmbassadorWhatsAppShareUrl } from '../src/utils/share.js';
import { SUPPORT_CONFIG } from '../src/config/support.js';

console.log('🧪 Démarrage des tests unitaires du module Ambassadeurs...');

// 1. Normalisation code
assert.equal(normalizeAmbassadorCode('  amb-kadia27 '), 'AMB-KADIA27');
assert.equal(normalizeAmbassadorCode(''), '');

// 2. Calcul points Sargal, bonus & règle anti-doublon
assert.deepEqual(
    computeAmbassadorReward({ activeBuyersCount: 2, paidSellersCount: 1, upgradedFromActiveBuyerCount: 0 }),
    { pointsSargal: 50, bonusLabel: null }
);
assert.deepEqual(
    computeAmbassadorReward({ activeBuyersCount: 1, paidSellersCount: 3, upgradedFromActiveBuyerCount: 1 }),
    { pointsSargal: 90, bonusLabel: '1 mois Pro offert' } // 10 + 90 - 10 = 90
);
assert.deepEqual(
    computeAmbassadorReward({ activeBuyersCount: 0, paidSellersCount: 6, upgradedFromActiveBuyerCount: 0 }),
    { pointsSargal: 180, bonusLabel: '1 mois Business offert' }
);

// 3. Formatage WhatsApp
const waText = formatAmbassadorsWhatsAppSummary({
    periodMonth: '2026-12',
    ambassadors: [
        { prenom: 'Kadia', nom: 'Diop', ambassador_code: 'AMB-KADIA27', points_sargal: 180, bonus_label: '1 mois Business offert' },
        { prenom: 'Moussa', nom: 'Fall', ambassador_code: 'AMB-MOUSSA14', points_sargal: 40, bonus_label: null },
    ],
});
assert.ok(waText.includes('2026-12') && waText.includes('🥇') && waText.includes('AMB-KADIA27') && waText.includes('180 pts Sargal') && waText.includes('1 mois Business offert'));

// 4. Rendu UserProfileView selon ambassador_status
{
    const originalDocument = globalThis.document;
    let markup = '';
    globalThis.document = {
        createElement: () => ({
            set className(v) { this._c = v; },
            set innerHTML(v) { markup = v; },
            querySelector() { return { addEventListener() {} }; },
        }),
    };
    try {
        createUserProfileView({ profile: { id: 'u1', role: 'acheteur', prenom: 'Awa', ambassador_status: 'none' } });
        assert.match(markup, /id="btn-become-ambassador"/);
        assert.doesNotMatch(markup, /id="btn-share-ambassador-whatsapp"/);
        assert.doesNotMatch(markup, /id="btn-join-ambassador-group"/);

        createUserProfileView({ profile: { id: 'u1', role: 'acheteur', prenom: 'Awa', ambassador_status: 'pending' } });
        assert.match(markup, /Demande envoyée/);
        assert.doesNotMatch(markup, /id="btn-become-ambassador"/);
        assert.doesNotMatch(markup, /id="btn-share-ambassador-whatsapp"/);
        assert.doesNotMatch(markup, /id="btn-join-ambassador-group"/);

        createUserProfileView({ profile: { id: 'u1', role: 'acheteur', prenom: 'Kadia', ambassador_status: 'approved', ambassador_code: 'AMB-KADIA27' } });
        assert.match(markup, /AMB-KADIA27/);
        assert.match(markup, /id="btn-copy-ambassador-code"/);
        assert.match(markup, /id="btn-share-ambassador-whatsapp"/);
        assert.match(markup, /https:\/\/wa\.me\/\?text=/);
        assert.match(markup, /id="btn-join-ambassador-group"/);
        assert.ok(
            markup.includes(SUPPORT_CONFIG.ambassadorsWhatsappGroupUrl.replaceAll('&', '&amp;')),
            'Le lien vers le groupe WhatsApp ambassadeurs doit être présent'
        );
        assert.match(markup, /rel="noopener noreferrer"/);

        createUserProfileView({ profile: { id: 'u1', role: 'acheteur', prenom: 'Awa', ambassador_status: 'rejected' } });
        assert.doesNotMatch(markup, /id="btn-become-ambassador"/);
        assert.doesNotMatch(markup, /id="btn-copy-ambassador-code"/);
        assert.doesNotMatch(markup, /id="btn-share-ambassador-whatsapp"/);
        assert.doesNotMatch(markup, /id="btn-join-ambassador-group"/);
        assert.doesNotMatch(markup, /id="ambassador-pending-label"/);

        assert.strictEqual(getAmbassadorReferralUrl('amb-kadia27'), 'https://campusmarket-uidt.com/?amb=AMB-KADIA27');
        const waUrl = getAmbassadorWhatsAppShareUrl('amb-kadia27');
        assert.ok(waUrl.startsWith('https://wa.me/?text=') && waUrl.includes(encodeURIComponent('https://campusmarket-uidt.com/?amb=AMB-KADIA27')));
    } finally {
        if (originalDocument === undefined) delete globalThis.document;
        else globalThis.document = originalDocument;
    }
}

// 5. Contrôles statiques Inscription, SuperAdmin & SQL
const authModalSrc = fs.readFileSync('src/components/BuyerAuthModal.js', 'utf8');
assert.ok(authModalSrc.includes('buyer-reg-ambassador-code') && authModalSrc.includes('referredByCode'));

const adminSrc = fs.readFileSync('src/components/admin/SuperAdminDashboard.js', 'utf8');
assert.ok(
    adminSrc.includes("id: 'ambassadors'") &&
        adminSrc.includes('data-stat-target="ambassadors"') &&
        adminSrc.includes("Demandes d'ambassadeur") &&
        adminSrc.includes('data-amb-detail') &&
        adminSrc.includes('admin-ambassador-detail-modal') &&
        adminSrc.includes('ambassador-month-filter') &&
        adminSrc.includes('btn-copy-ambassadors-whatsapp') &&
        adminSrc.includes('ambassador-payout-checkbox') &&
        adminSrc.includes('data-amb-review') &&
        adminSrc.includes('data-amb-decision="none"') &&
        adminSrc.includes('data-action="make-ambassador"') &&
        adminSrc.includes('data-amb-remove') &&
        adminSrc.includes('adminRemoveAmbassador')
);

const profileSrc = fs.readFileSync('src/components/UserProfileView.js', 'utf8');
assert.ok(
    profileSrc.includes('fetchMyAmbassadorStats') && profileSrc.includes('ambassador-stats-grid')
);

const sqlSrc = fs.readFileSync('database/migration_ambassadors_v1.sql', 'utf8');
assert.ok(
    sqlSrc.includes('ambassador_status') &&
        sqlSrc.includes('ambassador_code') &&
        sqlSrc.includes('referred_by_code') &&
        sqlSrc.includes('CREATE TABLE IF NOT EXISTS public.ambassador_payouts') &&
        sqlSrc.includes('protect_profile_ambassador_fields') &&
        sqlSrc.includes('request_ambassador_status') &&
        sqlSrc.includes('validate_ambassador_code') &&
        sqlSrc.includes('admin_review_ambassador') &&
        sqlSrc.includes("('approved', 'rejected', 'none')") &&
        sqlSrc.includes('rejected_requests') &&
        sqlSrc.includes('admin_get_ambassadors_report') &&
        sqlSrc.includes('admin_toggle_ambassador_payout') &&
        sqlSrc.includes('get_my_ambassador_stats') &&
        sqlSrc.includes('admin_remove_ambassador')
);

console.log('✅ Tous les tests du module Ambassadeurs sont validés !');
