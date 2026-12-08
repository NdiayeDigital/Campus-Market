# Scripts de Base de Données Supabase (PostgreSQL) — Campus Market

Ce dossier contient les scripts officiels de base de données pour la production de **Campus Market (UIDT)**.

> **Règle de production :** Toute nouvelle migration appliquée sur `campusmarket-uidt.com` doit être **strictement additive et idempotente** (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS` avant `CREATE POLICY`).

---

## 1. Socle Initial (Nouvelle Base)

Pour initialiser une base vierge via le **SQL Editor** de Supabase, exécutez d'abord dans l'ordre :

1. **`schema_final.sql`** : tables principales (`profiles`, `products`, `orders`, `reviews`, `delivery_locations`), RLS et index.
2. **`apply_all_security_fixes_v3.sql`** : politiques RLS consolidées, `track_order_secure`, trigger `tr_force_order_price`.
3. **`bootstrap_superadmin.sql`** : création / attribution initiale du rôle `superadmin` (strictement réservée au SQL Editor).

---

## 2. Migrations Additives Actives (Par Domaine)

### Sécurité, RLS, Immunité SuperAdmin & Audit
* **`migration_security_audit_fixes.sql`** : RPC `SECURITY DEFINER` pour mutations admin (`admin_update_user_role`, `admin_set_seller_suspension`, etc.), vue publique `public_seller_profiles` sans PII, `get_seller_contact` et `audit_logs`.
* **`migration_security_hardening_rls_and_push.sql`** : durcissement RLS sur `push_subscriptions` / `seller_push_subscriptions` et RPC `upsert_push_subscription`.
* **`migration_protect_superadmin_peer_immunity.sql`** : verrouillage double-tour empêchant toute rétrogradation/suppression d'un `superadmin` depuis l'application web.
* **`migration_admin_accounts_and_suspension.sql`** : contrainte `profiles_role_check` et suspension/réactivation unifiée.
* **`migration_lock_profile_contact_fields.sql`** : protection des champs de contact sensibles sur `profiles`.

### Notifications Web Push & Realtime
* **`migration_seller_push_notifications.sql`** : table `seller_push_subscriptions`.
* **`migration_push_broadcast.sql`** : tables `push_subscriptions` et `push_broadcasts` + politiques RLS SuperAdmin.
* **`migration_push_broadcast_realtime_fix.sql`** : activation `REPLICA IDENTITY FULL`, droits `authenticated` et publication `supabase_realtime` sur `push_broadcasts`.
* **`migration_enable_realtime_seller_payments.sql`** : publication Realtime sur `seller_payments`.

### Abonnements, Quotas, Annonces & Ambassadeurs
* **`migration_freetier_saspay_v4.sql`** & **`migration_secure_subscription_payments.sql`** : paiements SasPay et validation.
* **`migration_annonces_and_quotas_v1.sql`** : quotas produits, `advertisements` et table immuable `audit_logs`.
* **`migration_packs_pro_business_v1.sql`** & **`migration_nouvelles_offres_pro_business_v1.sql`** : offres Pro/Business et gestion des quotas.
* **`migration_align_decouverte_quotas.sql`** & **`migration_reactivate_masked_quota_products.sql`** : alignement offre Découverte.
* **`migration_ambassadors_v1.sql`** : programme ambassadeurs et commissions.
* **`migration_student_announcements.sql`**, **`migration_student_announcements_admin_select.sql`** & **`migration_student_ads_payment_carousel.sql`** : annonces étudiantes et intégration carrousel.

### Catalogue, Classement, Carrousel, Partenaires & Médias
* **`migration_carousels_and_partners.sql`**, **`migration_add_partner_whatsapp_phone.sql`** & **`migration_fix_all_promotions_and_partner_errors.sql`** : carrousel 16:9, partenaires et Realtime.
* **`migration_seller_logo_and_multi_images.sql`** & **`migration_cloudflare_r2_urls.sql`** : multi-images produits, logos vendeurs et URLs Cloudflare R2.
* **`migration_product_variants.sql`** & **`migration_add_seller_room_pavillon.sql`** : variantes produits et adresse vendeur.
* **`migration_top_shops_ranking.sql`**, **`migration_seller_only_ranking.sql`**, **`migration_sellers_inter_ranking.sql`**, **`migration_universal_seller_ranking.sql`**, **`migration_superadmin_seller_ranking_rpc.sql`** & **`migration_fix_ranking_and_products_v1.sql`** : classements vendeurs.
* **`migration_admin_stats_v2.sql`** & **`migration_daily_visits.sql`** : statistiques SuperAdmin et suivi des visites quotidiennes.
* **`migration_optional_buyer_auth_orders.sql`**, **`migration_require_buyer_auth_orders.sql`**, **`migration_cancel_order_by_buyer.sql`**, **`migration_orders_cancelled_by.sql`**, **`migration_approbation_vendeurs_et_abonnements.sql`**, **`migration_auto_approve_seller_on_email_confirmed.sql`**, **`migration_fix_orphan_seller_profiles.sql`** & **`migration_reset_password_vendeur.sql`**.

---

## 3. Dossiers `archive/` et `rollback_*.sql`

* **`archive/`** : anciens patches incrémentaux conservés pour historique — ne pas ré-exécuter sur une nouvelle base.
* **`rollback_*.sql`** : scripts de retour arrière dédiés en cas d'incident sur les migrations correspondantes.

