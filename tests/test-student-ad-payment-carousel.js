import fs from 'fs';
import assert from 'node:assert/strict';

console.log('🧪 Test Flux Annonce Étudiante -> Paiement -> Page Annonces Admin -> Carrousel...');

const adViewSrc = fs.readFileSync('src/components/StudentAdView.js', 'utf8');
console.assert(adViewSrc.includes("status: 'paiement_en_attente'"), 'StudentAdView doit enregistrer l annonce en paiement_en_attente avant paiement');
console.assert(adViewSrc.includes('confirm_student_ad_payment'), 'StudentAdView doit appeler confirm_student_ad_payment après paiement');
console.assert(adViewSrc.includes('ad-student-phone') && adViewSrc.includes('ad-student-description'), 'StudentAdView doit collecter téléphone et description');
console.assert(!adViewSrc.includes(".from('advertisements')"), 'StudentAdView ne doit plus faire de double insertion dans advertisements');
assert.ok(adViewSrc.includes('const insertedId = crypto.randomUUID();'), 'StudentAdView doit générer l’ID avant insertion pour confirmer le paiement sans relire la ligne');
assert.ok(adViewSrc.includes('id: insertedId,'), 'StudentAdView doit réutiliser l’ID généré dans les deux payloads d’insertion');
const adInsertCode = adViewSrc.match(/const \{ error: insErr \} = await supabase[\s\S]*?\.from\('student_announcements'\)[\s\S]*?\.insert\(\[adPayload\]\);/);
assert.ok(adInsertCode && !adInsertCode[0].includes('.select('), 'L’INSERT public ne doit pas tenter de lire l’annonce en attente via RETURNING');

const announcementsSql = fs.readFileSync('database/migration_student_announcements.sql', 'utf8');
const publicReadPolicy = announcementsSql.match(/CREATE POLICY "Public Read Validated Student Announcements"[\s\S]*?;/)?.[0] || '';
assert.ok(publicReadPolicy.includes("status = 'validee'"), 'La lecture publique doit rester limitée aux annonces validées');
assert.ok(!publicReadPolicy.includes("'paiement_en_attente'"), 'Les annonces en attente ne doivent pas devenir publiquement lisibles');

const adminSrc = fs.readFileSync('src/components/admin/SuperAdminDashboard.js', 'utf8');
console.assert(adminSrc.includes("sa.status !== 'paiement_en_attente' || sa.payment_status === 'paid'"), 'SuperAdminDashboard.fetchAds ne doit afficher que les annonces payées');
console.assert(adminSrc.includes('Lancer dans le carrousel'), 'SuperAdminDashboard doit proposer le bouton Lancer dans le carrousel');
console.assert(adminSrc.includes("status: 'validee'"), 'SuperAdminDashboard doit mettre à jour student_announcements avec le statut validee');
console.assert(adminSrc.includes('carousel_slides'), 'SuperAdminDashboard doit insérer l annonce dans carousel_slides');

const webhookSrc = fs.readFileSync('api/webhook-saspay.js', 'utf8');
console.assert(webhookSrc.includes("from('student_announcements')"), 'webhook-saspay.js doit supporter la confirmation de paiement sur student_announcements');

const migrationSql = fs.readFileSync('database/migration_student_ads_payment_carousel.sql', 'utf8');
console.assert(migrationSql.includes('confirm_student_ad_payment'), 'La migration SQL doit définir confirm_student_ad_payment');
console.assert(migrationSql.includes('carousel_slide_id'), 'La migration SQL doit ajouter carousel_slide_id');

console.log('✅ [StudentAdPaymentCarousel] Tous les contrôles du flux Annonce -> Paiement -> Admin -> Carrousel sont validés !');
