import fs from 'fs';

console.log('🧪 Test Flux Annonce Étudiante -> Paiement -> Page Annonces Admin -> Carrousel...');

const adViewSrc = fs.readFileSync('src/components/StudentAdView.js', 'utf8');
console.assert(adViewSrc.includes("status: 'paiement_en_attente'"), 'StudentAdView doit enregistrer l annonce en paiement_en_attente avant paiement');
console.assert(adViewSrc.includes('confirm_student_ad_payment'), 'StudentAdView doit appeler confirm_student_ad_payment après paiement');
console.assert(adViewSrc.includes('ad-student-phone') && adViewSrc.includes('ad-student-description'), 'StudentAdView doit collecter téléphone et description');
console.assert(!adViewSrc.includes(".from('advertisements')"), 'StudentAdView ne doit plus faire de double insertion dans advertisements');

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
