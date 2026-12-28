# JeanBaptiste Mike Sam — Portfolio Photographe

Portfolio professionnel bilingue (français / anglais) réalisé avec React, TypeScript, Tailwind CSS, Express, Firebase (Authentication + Firestore) et Cloudinary (envoi signé côté serveur).

## Architecture

- **`server.ts`** : Serveur Express servant l'application React et les routes sécurisées `/api/cloudinary/*` (vérification du jeton ID Firebase côté serveur et signature SHA-1 Cloudinary — aucune clé secrète n'est exposée au navigateur).
- **`src/App.tsx`** : Navigation principale bilingue, chargement optimisé Firestore et masquage automatique des sections **Témoignages**, **Blog** et du **téléchargement du CV** tant qu'elles sont vides.
- **`src/pages/`** : Accueil, À propos, Services, Portfolio (filtres `Intérieur`, `Extérieur`, `Éditorial`, `Mode`), Parcours, Témoignages, Blog, Contact (avec protection anti-spam honeypot, délai minimal et limitation de fréquence), et Administration.
- **`src/components/admin/`** : Interface d'administration réservée à un seul compte administrateur vérifié (`jeanbaptistemikesam@gmail.com`).
- **`firestore.rules`** & **`firebase-blueprint.json`** : Règles de sécurité Firestore strictes (isolation complète des messages de contact, brouillons privés, validation des champs et des tailles).

## Installation locale

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Copier `.env.example` vers `.env` et renseigner vos identifiants Cloudinary :
   ```env
   CLOUDINARY_CLOUD_NAME=votre_cloud_name
   CLOUDINARY_API_KEY=votre_api_key
   CLOUDINARY_API_SECRET=votre_api_secret
   CLOUDINARY_UPLOAD_FOLDER=mike-sam-portfolio
   ADMIN_EMAIL=jeanbaptistemikesam@gmail.com
   ```
3. Démarrer en développement (frontend + API Express sur le port 3000) :
   ```bash
   npm run dev
   ```

## Configuration Firebase

- L'application charge sa configuration depuis `firebase-applet-config.json` (incluant `firestoreDatabaseId`).
- Dans la console Firebase Authentication, vérifiez que le fournisseur **Google** est activé et ajoutez votre domaine de déploiement aux domaines autorisés.
- L'accès administrateur est verrouillé sur l'adresse `jeanbaptistemikesam@gmail.com` avec vérification `email_verified == true`.
- Pour vérifier les règles de sécurité localement :
  ```bash
  npx eslint firestore.rules
  ```

## Déploiement en production

1. Construire le bundle frontend :
   ```bash
   npm run build
   ```
2. Renseigner les variables d'environnement (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `ADMIN_EMAIL`, `NODE_ENV=production`) dans votre plateforme d'hébergement (Cloud Run, Railway, Render, Fly.io, etc.).
3. Lancer le serveur :
   ```bash
   npm start
   ```

## Notes importantes

- Aucune photo, aucun avis, diplôme ou tarif n'est inventé : des emplacements vides clairement indiqués apparaissent tant que vous n'avez pas ajouté vos contenus dans l'espace d'administration (`/#/admin`).
- Les images Cloudinary sont automatiquement optimisées à la livraison (`f_auto,q_auto`).
- Avant de partager largement l'application, prenez le temps de relire et d'ajuster `firestore.rules` selon l'évolution de vos besoins.
