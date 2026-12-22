# Casavivienda

El idioma oficial de la plataforma es el español de España (es-ES).

**Plateforme professionnelle de location d'appartements en Espagne.**

Casavivienda est une application web complète permettant à une agence immobilière de publier des logements, gérer les demandes de visite, les réservations, les paiements de garantie et les remboursements — avec un espace client et un dashboard administrateur intégré.

---

## Stack technique

| Couche        | Technologie                                      |
| ------------- | ------------------------------------------------ |
| Frontend      | Next.js 14 (App Router), React 18, TypeScript    |
| Styles        | Tailwind CSS 3.4 + `@tailwindcss/typography`     |
| Police        | Open Sans (`next/font/google`)                   |
| Animations    | Framer Motion                                    |
| Formulaires   | React Hook Form + Zod                            |
| Icônes        | Lucide React                                     |
| Notifications | Sonner                                           |
| Backend       | Next.js Server Actions + Route Handlers          |
| Base de données | Supabase (PostgreSQL, Storage, RLS)            |
| Paiements     | Stripe Checkout (carte + iDEAL) — optionnel      |
| Authentification admin | Cookie signé HMAC-SHA256 + rate limiting |

---

## Installation

### Prérequis

- **Node.js ≥ 18.18** et **npm**
- Un projet **Supabase** (gratuit sur [supabase.com](https://supabase.com))
- (Optionnel) Un compte **Stripe** pour le paiement en ligne des frais de visite

### 1. Installer les dépendances

```bash
npm install
```

### 2. Configurer les variables d'environnement

Copiez le fichier d'exemple et renseignez vos clés :

```bash
cp .env.example .env.local
```

Éditez `.env.local` avec vos valeurs :

```env
NEXT_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

ADMIN_PASSWORD=your-admin-password
ADMIN_SESSION_SECRET=generate-a-long-random-secret

STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Important :** `.env.local` ne doit **jamais** être commité. Il est exclu via `.gitignore`.

### 3. Créer la base de données

Créez un **nouveau projet Supabase** dédié à la plateforme espagnole. Renseignez son URL et ses deux clés dans `.env.local`. Pour un déploiement, configurez les trois variables Supabase avec les valeurs du même projet chez votre hébergeur avant de reconstruire le site.

Dans le **SQL Editor du nouveau projet**, exécutez dans l’ordre :

1. `supabase/schema.sql` — tables, enums, triggers, buckets Storage
2. `supabase/rls_policies.sql` — politiques Row Level Security
3. `supabase/seed.sql` — catalogue d’équipements uniquement, sans appartement ni photo standard
4. [Migration des alertes de réservation](supabase/migrations/202612070002_reservation_notifications.sql) — file, historique des tentatives et diagnostic
5. [Migration des reçus clients](supabase/migrations/202612220001_customer_receipts.sql) — envois séparés aux clients

Ces scripts initialisent un catalogue vide, sans photos, clients, dossiers, messages ni historique importés. Les équipements et deux lignes de configuration sont initialisés. Les migrations historiques déjà intégrées dans le schéma de référence sont destinées aux anciennes installations. La migration des alertes, indiquée à l’étape 4, doit aussi être appliquée aux nouvelles bases.

Sur une base existante, déployez d’abord la version qui sélectionne explicitement les réglages publics, puis exécutez [la migration de confidentialité du téléphone](supabase/migrations/20261202_hide_agency_phone.sql). Pour une nouvelle base, les permissions sont déjà incluses dans `rls_policies.sql`.

Pour mettre à jour une base existante, appliquez [la migration du formulaire d’annonce](supabase/migrations/202612030001_optional_property_listing.sql) avant de déployer le nouveau code. Elle conserve les identifiants des annonces et les photos existantes.

### 4. Configurer Supabase Storage

Les scripts SQL créent automatiquement les buckets nécessaires :
- `property-images` (public en lecture) — photos des logements
- `payment-proofs` (privé) — justificatifs de virement

Vérifiez dans votre tableau de bord Supabase que ces buckets existent bien sous **Storage**.

### 5. Lancer l'application

```bash
npm run dev
```

L'application est accessible sur [http://localhost:3000](http://localhost:3000).

---

## Accès administrateur

Rendez-vous sur [http://localhost:3000/admin](http://localhost:3000/admin).

Le mot de passe est défini via la variable `ADMIN_PASSWORD`.

Ce mot de passe n'est **jamais** codé en dur dans le code source ou les composants — il est lu exclusivement côté serveur depuis les variables d'environnement. L'authentification repose sur un cookie `httpOnly` signé en HMAC-SHA256, et les tentatives de connexion sont limitées à 5 par fenêtre de 15 minutes par IP.

---

Dans **Admin → Appartements → Nouvel appartement** (`/admin/appartements/nouveau`), saisissez les informations du bien en Espagne et ajoutez ses photos. Publiez le bien lorsqu’il est prêt à apparaître dans le catalogue. Renseignez le lien de paiement dans `/admin/parametres` et les coordonnées bancaires dans `/admin/configuration-bancaire` lorsque ces moyens de paiement sont disponibles.

## Architecture du projet

```text
app/
  (public)/             Pages publiques (accueil, catalogue, détail, visite, réservation, mon-compte…)
  admin/
    (auth)/login/       Page de connexion admin (pas de sidebar)
    (dashboard)/        Dashboard admin avec sidebar (appartements, visites, réservations…)
  api/
    admin/export/       Export CSV des réservations
    webhooks/stripe/    Webhook Stripe pour les paiements de frais de visite
  sitemap.ts            Sitemap XML dynamique
  robots.ts             Fichier robots.txt

actions/                Server Actions (créer/modifier/supprimer des ressources, auth admin…)
components/
  ui/                   Composants UI réutilisables (Button, Input, Modal, Badge…)
  layout/               Navbar, Footer
  properties/           PropertyCard, PropertyGrid, Gallery, Filters…
  forms/                Formulaires de visite, réservation, contact, garantie…
  admin/                Sidebar, PropertyForm, StatCard…
  shared/               Composants partagés (BankTransferInstructions, StatusTimeline, Accordion…)

lib/
  supabase/             Clients Supabase (client/server/admin), middleware
  auth/                 Session admin signée, rate limiting
  data/                 Fonctions de lecture des données (queries Supabase côté serveur)
  validations/          Schémas Zod pour chaque formulaire
  payments/             Abstraction Stripe (PaymentProvider)
  utils/                Formatage, slugification, constantes, génération de références

types/                  Types TypeScript miroir du schéma Supabase
hooks/                  Hooks React (favoris, debounce, media query)
supabase/               Scripts SQL (schema, RLS, seed)
```

---

## Fonctionnalités

### Côté public

- **Catalogue** filtré par ville, prix, chambres et type — tri + pagination — filtres conservés dans l'URL
- **Moteur de recherche** intégré dans le hero de la page d'accueil
- **Fiche logement** avec galerie plein écran, équipements, carte OpenStreetMap, logements similaires, données structurées JSON-LD
- **Demande de visite** multi-étapes (date → coordonnées → paiement Stripe Checkout ou confirmation)
- **Réservation** de logement (dossier locataire avec profession, revenus, durée…)
- **Espace client** (`/mon-compte`) — suivi des visites, réservations, garanties avec timeline visuelle, déclaration de virement, demande de remboursement
- **Favoris** (localStorage, sans compte obligatoire)
- **Partage** d'un logement (Web Share API / clipboard)
- Pages : Comment ça marche, À propos, Contact (formulaire enregistré en BDD), FAQ, Mentions légales, Confidentialité, CGU

### Côté admin (`/admin`)

- **Dashboard** avec 10 indicateurs clés et journal d'activité
- **CRUD appartements** complet : création, modification, suppression, changement de statut, publication/dépublication
- **Upload d'images** vers Supabase Storage : multi-upload, progression, sélection de l'image principale, réordonnancement, suppression
- **Gestion des visites** : filtrage par statut, changement de statut
- **Gestion des réservations** : filtrage, statut, export CSV
- **Gestion des garanties** : validation de réception du virement, progression du dossier
- **Gestion des remboursements** : approbation, traitement, confirmation
- **Liste des clients** avec recherche
- **Configuration bancaire** : IBAN, BIC, banque, instructions — modifiables en temps réel
- **Journal d'audit** (`admin_logs`) de toutes les actions admin

---

## Paiements

### Frais de visite

Réglés via **Stripe Checkout** (carte bancaire + iDEAL). Pour activer :

1. Renseignez `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` et `STRIPE_WEBHOOK_SECRET` dans `.env.local`.
2. Configurez le webhook dans le [tableau de bord Stripe](https://dashboard.stripe.com/webhooks) avec l'URL : `https://votre-domaine.com/api/webhooks/stripe` et l'événement `checkout.session.completed`.

Si Stripe n'est pas configuré, les demandes de visite sont tout de même enregistrées en base (statut `pending`), et le client est redirigé vers une page de confirmation qui l'informe que le paiement lui sera communiqué séparément.

### Garantie de réservation

Gérée par **virement bancaire classique** (conformément au cahier des charges). Les coordonnées bancaires sont stockées dans la table `bank_settings` et modifiables depuis `/admin/configuration-bancaire`. L'IBAN n'est jamais codé en dur dans le code. Le client déclare son virement et peut joindre un justificatif ; l'administrateur valide manuellement la réception.

### Remboursement

L'application gère la **demande et le suivi administratif** du remboursement. Aucun virement automatique n'est effectué (aucune API bancaire n'est intégrée) — le statut « remboursé » confirme que le virement a été réalisé manuellement par l'agence.

---

## Sécurité

- **Row Level Security (RLS)** activée sur toutes les tables : un visiteur anonyme ne peut lire que les biens publiés et ne peut ni modifier ni supprimer aucune donnée
- **Clé `SUPABASE_SERVICE_ROLE_KEY`** utilisée uniquement côté serveur (import `server-only`) et jamais exposée au navigateur
- **Mot de passe admin** stocké en variable d'environnement serveur, comparé en temps constant
- **Cookie de session admin** `httpOnly`, `secure` en production, `sameSite: lax`, signé HMAC-SHA256
- **Rate limiting** des tentatives de connexion (5 essais / 15 min par IP)
- **Middleware Next.js** qui bloque l'accès à `/admin/*` si le cookie de session est absent ou invalide
- **Honeypot anti-spam** sur tous les formulaires publics
- **Validation Zod** côté serveur sur chaque Server Action

---

## SEO

- Metadata Next.js avec `title`, `description`, Open Graph
- Sitemap XML dynamique (`/sitemap.xml`) incluant toutes les pages publiques et tous les logements publiés
- `robots.txt` excluant `/admin`, `/api`, `/mon-compte`
- Slugs propres : `/appartements/appartement-madrid-centro`
- Données structurées JSON-LD (Schema.org `Apartment`) sur chaque fiche logement

---

## Responsive

L'application est conçue en mobile-first. Chaque composant est testé pour fonctionner correctement sur :

- Smartphone (360px+)
- Tablette (768px+)
- Laptop (1024px+)
- Grand écran (1440px+)

Les tableaux admin passent en mode « cartes empilées » sur mobile.

---

## Déploiement

### Netlify

Le dépôt contient un fichier `netlify.toml` configuré pour Next.js 14 avec le
runtime Netlify. Dans Netlify :

1. Importez le dépôt GitHub et laissez Netlify lire `netlify.toml`.
2. Ajoutez les variables de `.env.example` dans **Site configuration → Environment variables**.
3. Déployez une première fois, puis remplacez `NEXT_PUBLIC_SITE_URL` par l'URL
   publique finale et relancez le déploiement.
4. Si Stripe est activé, configurez son webhook vers
   `https://votre-domaine/api/webhooks/stripe` pour l'événement
   `checkout.session.completed`, puis renseignez `STRIPE_WEBHOOK_SECRET`.

Ne copiez jamais `.env.local` dans Git et n'exposez jamais
`SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSWORD` ou `ADMIN_SESSION_SECRET` avec un
préfixe `NEXT_PUBLIC_`.

### Alertes Resend des réservations

Appliquez [la migration des alertes](supabase/migrations/202612070002_reservation_notifications.sql) avant la mise en ligne du code. Sur une installation antérieure à décembre 2026, vérifiez d’abord la présence du registre `request_submissions` et de la colonne `viewing_requests.contract_data`, créés par les migrations précédentes. La migration des alertes conserve les dossiers existants sans renvoyer leurs anciens emails.
Pour activer les reçus sur une installation existante, déployez d’abord le site et la fonction Netlify actualisés, puis exécutez [la migration des reçus clients](supabase/migrations/202612220001_customer_receipts.sql) dans Supabase SQL Editor. Chaque nouvelle demande crée deux envois indépendants visibles dans `/admin/notificaciones`. Le reçu reprend l’adresse du formulaire, le montant enregistré et les coordonnées bancaires visibles sur la confirmation au moment de l’envoi. Les anciens dossiers sont exclus.


Sur Netlify, configurez `RESEND_API_KEY`, `RESEND_FROM_EMAIL` et `ALERT_EMAIL` pour le contexte Production et le périmètre Functions. Utilisez une adresse expéditrice sur le domaine vérifié `casavivienda.space`. Les fonctions utilisent également `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` et `NEXT_PUBLIC_SITE_URL`. L’URL du site doit être publique pour que les liens d’administration fonctionnent dans les emails. La clé Resend et la clé Supabase de service restent côté serveur.

La fonction planifiée `reservation-notifications` prend jusqu’à trois alertes par minute. Les formulaires déclenchent également un traitement après l’enregistrement, avec le même verrou Supabase. Le bouton **Procesar avisos pendientes** permet de traiter la file depuis l’administration, même si la tâche planifiée est inactive. Elle effectue jusqu’à cinq tentatives par cycle, avec des délais de 1, 5, 15 et 60 minutes après un échec. Une tentative interrompue est clôturée après expiration de son verrou avant d’être replanifiée. Le statut **Aceptada por el proveedor** correspond à l’acceptation de l’envoi, indépendamment de sa réception en boîte. La même clé d’idempotence est utilisée pour chaque tentative. Resend la conserve pendant 24 heures si le contenu de la requête reste identique. Les échecs HTTP sont enregistrés dans la file et leur motif technique est détaillé dans les logs Netlify, avec l’identifiant Resend en cas d’acceptation.

Dans **Admin → Notificaciones**, vérifiez les indicateurs de configuration, envoyez un courrier de test et contrôlez sa réception. La page affiche les tentatives, leurs horodatages et les codes techniques. Le bouton **Volver a poner en cola** ouvre un nouveau cycle pour une alerte dont les tentatives sont épuisées. Après publication, vérifiez que Netlify affiche la fonction comme planifiée et contrôlez une réservation réelle ou de test autorisée. Les déploiements d’aperçu ne déclenchent pas automatiquement cette planification.

### Vercel

1. Importez le repository dans Vercel.
2. Ajoutez les variables d'environnement (identiques à `.env.local`).
3. Déployez — Vercel détecte automatiquement Next.js.

### Autres plateformes

L'application fonctionne partout où Node.js 18+ est disponible. Exécutez :

```bash
npm run build
npm start
```

---

## Scripts disponibles

| Commande        | Description                                  |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Lance le serveur de développement            |
| `npm run build` | Compile l'application pour la production     |
| `npm start`     | Lance le serveur de production               |
| `npm run lint`  | Vérifie le code avec ESLint                  |
| `npm run typecheck` | Vérifie les types TypeScript             |

---

## Licence

Projet propriétaire — Casavivienda. Tous droits réservés.
