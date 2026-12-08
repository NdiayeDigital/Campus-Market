# 🛒 Campus Market UIDT — La Marketplace des Étudiants

[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Serverless_API-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![PWA](https://img.shields.io/badge/PWA-Installable_Offline-FF9800?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)

Application web progressive (PWA) e-commerce conçue sur mesure pour la communauté de l'**Université Iba Der Thiam de Thiès (UIDT)** (`campusmarket-uidt.com`).  
**Campus Market** facilite le commerce étudiant sur le campus grâce à la **livraison Pavillon-à-Pavillon**, un tunnel de commande rapide, des notifications Web Push natives (commandes et diffusions), le paiement mobile **SasPay** (Wave / Orange Money) et une console SuperAdmin sécurisée.

---

## 📑 Sommaire
1. [✨ Fonctionnalités Clés](#-fonctionnalités-clés)
   - [🎓 Espace Étudiant (Acheteur)](#-espace-étudiant-acheteur)
   - [🏪 Espace Vendeur (Marchand UIDT)](#-espace-vendeur-marchand-uidt)
   - [🛡️ Espace SuperAdmin (`/#admin`)](#-espace-superadmin-admin)
2. [🏛️ Architecture & Organisation du Code](#-architecture--organisation-du-code)
3. [🛡️ Sécurité & Base de Données (PostgreSQL / Supabase)](#-sécurité--base-de-données-postgresql--supabase)
4. [🚀 Installation & Démarrage Local](#-installation--démarrage-local)
5. [📦 Déploiement en Production (Vercel & Supabase)](#-déploiement-en-production-vercel--supabase)

---

## ✨ Fonctionnalités Clés

### 🎓 Espace Étudiant (Acheteur)
* **Catalogue Complet & Équitable :** Affichage sans coupure arbitraire avec entrelacement Round-Robin par vendeur (`interleaveProductsBySeller`) et filtres par catégories.
* **Recherche Prédictive Tolérante aux Fautes :** Algorithme de distance de **Levenshtein** pour retrouver les articles malgré les fautes de frappe.
* **Fiche Produit & Variantes ([ProductDetailModal.js](src/components/ProductDetailModal.js)) :** Galerie multi-photos, variantes produit, disponibilité boutique et avis vérifiés.
* **Tunnel de Commande en 3 Étapes ([CheckoutModal.js](src/components/CheckoutModal.js)) :** Sélection dynamique des pavillons et sites UIDT, panier multi-vendeurs, règlement Wave / Orange Money / Espèces.
* **Suivi de Commande & Mode Hors-Ligne ([OrderStatus.js](src/components/OrderStatus.js)) :** Suivi sécurisé (`#CMD-XXXXXX`) via RPC PostgreSQL `track_order_secure`, contact WhatsApp vendeur, annulation autonome (`pending`) et avis 1–5 étoiles après livraison.
* **Annonces Étudiantes & Partenaires :** Carrousel 16:9 ([AnnouncementCarousel.js](src/components/AnnouncementCarousel.js)), publication d'annonces étudiantes ([StudentAdView.js](src/components/StudentAdView.js)) et section **Nos Partenaires** ([PartnersSection.js](src/components/PartnersSection.js)).

---

### 🏪 Espace Vendeur (Marchand UIDT)
* **Contrôle d'Identité Institutionnel :** Inscription et profil unifié (`@univ-thies.sn`, téléphone sénégalais validé).
* **Réception de Commandes en Direct :** Abonnement Supabase Realtime + notifications Web Push natives (`/api/send-order-push`) même écran verrouillé.
* **Gestion du Catalogue ([ProductManager.js](src/components/seller/ProductManager.js)) :** Jusqu'à 3 photos compressées côté client (WebP/JPEG) vers **Cloudflare R2** (`/api/get-r2-upload-url`) avec repli Supabase Storage.
* **Abonnements & Quotas ([subscription.js](src/config/subscription.js)) :** Formules *Découverte*, *Pack Pro* et *Pack Business* (Sargal Vendeur), paiement **SasPay** (`/api/create-subscription-checkout`, `/api/verify-payment`, `/api/webhook-saspay`).
* **Classement Vendeurs & Programme Ambassadeurs :** Vue classement intégrée ([SellerLeaderboardView.js](src/components/seller/SellerLeaderboardView.js)) et suivi des parrainages (`ambassador-service.js`).

---

### 🛡️ Espace SuperAdmin (`/#admin`)
* **Console d'Administration ([SuperAdminDashboard.js](src/components/admin/SuperAdminDashboard.js)) :**
  * Métriques financières, visites quotidiennes, classement vendeurs, validation des annonces et gestion des ambassadeurs.
  * Validation, suspension et gestion des comptes (`api/admin-create-account.js`, `api/admin-reset-password.js`) avec **immunité mutuelle entre SuperAdmins**.
  * Gestion dynamique des lieux de livraison, carrousels 16:9 et partenaires.
* **Studio de Diffusion Web Push (`Diffusions Push`) :**
  * Aperçu mobile en direct, ciblage par audience (`all`, `sellers`, `buyers`), raccourcis de redirection et sélecteur dynamique (boutique, partenaire, produit).
  * Envoi par lots via `/api/admin-broadcast-push` (VAPID), persistance et lecture serveur sécurisée dans `push_broadcasts` + synchronisation Realtime et journalisation dans `audit_logs`.

---

## 🏛️ Architecture & Organisation du Code

```mermaid
graph TD
    Client["Client Web / Mobile (PWA)"]
    SW["Service Worker (public/sw.js)"]
    Vite["Vite 6 SPA (ES Modules)"]

    subgraph Services Frontend
        CS["catalog-service.js"]
        OS["order-service.js"]
        SS["seller-service.js"]
        BS["buyer-service.js"]
        AS["admin-service.js"]
        AM["ambassador-service.js"]
    end

    subgraph Serverless API Vercel
        PushAPI["/api/admin-broadcast-push & /api/send-order-push"]
        PayAPI["/api/create-subscription-checkout, verify-payment, webhook-saspay"]
        AdminAPI["/api/admin-create-account & admin-reset-password"]
        R2API["/api/get-r2-upload-url (Cloudflare R2)"]
    end

    subgraph Backend Supabase
        Auth["Supabase Auth (@univ-thies.sn)"]
        PG["PostgreSQL (RLS Stricte + audit_logs)"]
        RPC["RPC SECURITY DEFINER"]
        RT["Realtime (orders, seller_payments, push_broadcasts)"]
    end

    Client --> SW
    Client --> Vite
    Vite --> Services Frontend
    Services Frontend --> Auth
    Services Frontend --> PG
    Services Frontend --> RPC
    Services Frontend --> RT
    Services Frontend --> Serverless API Vercel
    Serverless API Vercel --> PG
```

### 📁 Arborescence Principale

```
Campus-Market/
├── api/                              # Endpoints Serverless Vercel (Node.js)
│   ├── _lib/supabase-auth.js         # Vérification Bearer JWT + fail-fast service_role
│   ├── admin-broadcast-push.js       # Diffusion Web Push & historique push_broadcasts
│   ├── admin-create-account.js       # Création de compte par SuperAdmin + audit_logs
│   ├── admin-reset-password.js       # Reset mot de passe aléatoire + audit_logs
│   ├── create-subscription-checkout.js
│   ├── get-r2-upload-url.js          # URLs pré-signées Cloudflare R2 (anti-XSS SVG)
│   ├── send-order-push.js            # Push commande vendeur (anti-rejeu 5 min)
│   ├── verify-payment.js             # Vérification paiement SasPay
│   └── webhook-saspay.js             # Webhook HMAC SHA-256 SasPay + idempotence
├── database/                         # Schéma & migrations SQL additives (voir database/README.md)
├── public/                           # manifest.json, sw.js, assets statiques, sitemap
├── scripts/
│   ├── verify-no-secrets.js          # Scan anti-secrets exécuté en CI
│   ├── backup-db.js                  # Sauvegarde JSON de la base (ignorée par Git)
│   └── create-superadmin.js          # Création CLI locale de SuperAdmin
├── src/
│   ├── components/                   # Vues Acheteur, Vendeur (seller/) et Admin (admin/)
│   ├── config/                       # Configuration (push, subscription, partners, support...)
│   ├── services/                     # Couche d'accès Supabase & API
│   └── utils/                        # router.js, security.js (escapeHTML, sanitizeSafeUrl), R2, push
├── tests/                            # Suite complète de tests unitaires & E2E
├── vercel.json                       # En-têtes sécurité HTTP, CSP Report-Only & rewrites SPA
└── package.json
```

---

## 🛡️ Sécurité & Base de Données (PostgreSQL / Supabase)

* **Zéro Secret en Dur & Fail-Fast :** Toutes les clés sensibles (`SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, `SASPAY_SECRET_KEY`, `SASPAY_WEBHOOK_SECRET`, `R2_*`) sont lues uniquement depuis `process.env`. Le script `npm run verify:secrets` vérifie chaque fichier suivi par Git.
* **Isolation RLS & RPC `SECURITY DEFINER` :**
  * Lecture des commandes protégée par RLS et `track_order_secure`.
  * Abonnements Web Push (`push_subscriptions`, `seller_push_subscriptions`) strictement isolés par propriétaire (`upsert_push_subscription`).
  * Mutations admin critiques (`admin_update_user_role`, `admin_set_seller_suspension`, etc.) exécutées via RPC serveur avec **immunité mutuelle des SuperAdmins**.
* **Protection Anti-Altération & Anti-XSS :** Trigger `force_order_price`, blocage `image/svg+xml` sur R2 pour non-superadmins, normalisation URL (`sanitizeBroadcastUrl`, `sanitizeSafeUrl`) et `escapeHTML`.
* **Journal d'Audit (`audit_logs`) :** Traçabilité immuable des actions sensibles (comptes, rôles, paiements SasPay, diffusions push).
* **Anti-Rejeu & Webhooks Signés :** Validation HMAC SHA-256 (`crypto.timingSafeEqual`) sur `/api/webhook-saspay` et déduplication 5 min sur `/api/send-order-push`.

---

## 🚀 Installation & Démarrage Local

### Prérequis
* **Node.js 22** (ou 18+)
* Un projet **Supabase** configuré

### Étapes
1. Cloner le dépôt et installer les dépendances :
   ```bash
   git clone https://github.com/NdiayeDigital/Campus-Market.git
   cd Campus-Market
   npm install
   ```
2. Copier `.env.example` vers `.env.local` (jamais commité) et renseigner vos variables locales.
3. Lancer le contrôle complet (anti-secrets, tests et build) :
   ```bash
   npm run check
   ```
4. Démarrer le serveur de développement :
   ```bash
   npm run dev
   ```

---

## 📦 Déploiement en Production (Vercel & Supabase)

### 1. Base de données Supabase
Exécuter les migrations dans le **SQL Editor de Supabase** selon l'ordre documenté dans [`database/README.md`](database/README.md). Toutes les nouvelles migrations doivent être **strictement additives**.

### 2. Variables d'environnement Vercel
Configurer dans **Vercel Project Settings → Environment Variables** :
* **Client :** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`, `VITE_R2_PUBLIC_URL`
* **Serveur :** `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `SASPAY_SECRET_KEY`, `SASPAY_WEBHOOK_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`

### 3. CI/CD GitHub Actions
Les workflows `.github/workflows/ci.yml` et `deploy.yml` exécutent automatiquement `npm run check` (scan anti-secrets + suite de tests + `vite build`) avant le déploiement Vercel sur `main`.

---

## 🤝 Support & Licence
Projet développé pour la communauté de l'**Université Iba Der Thiam de Thiès (UIDT)**.
* **Support :** [WhatsApp Support](https://wa.me/221784799882)
* **Licence :** MIT
