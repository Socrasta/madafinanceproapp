# MADA FINANCE

> Application web de gestion financière et budget professionnel pour Madagascar.

Application statique (HTML / CSS / JavaScript vanilla) — aucune compilation requise.

## 🚀 Déploiement sur Vercel

### Option 1 — Déploiement via le tableau de bord Vercel (le plus simple)

1. Pousser ce dépôt sur GitHub (voir section ci-dessous)
2. Aller sur [vercel.com/new](https://vercel.com/new)
3. Importer le dépôt GitHub
4. **Framework Preset** : sélectionner **Other** (aucun build nécessaire)
5. **Build Command** : laisser vide
6. **Output Directory** : laisser vide (la racine sera servie telle quelle)
7. Cliquer sur **Deploy**

C'est tout — Vercel détectera automatiquement `vercel.json` et déploiera le site statique en quelques secondes.

### Option 2 — Déploiement via la CLI Vercel

```bash
# 1. Installer la CLI (une seule fois)
npm install -g vercel

# 2. Depuis la racine du projet
vercel login        # se connecter à votre compte
vercel              # déploiement preview
vercel --prod       # déploiement production
```

## 📁 Structure du projet

```
.
├── index.html          # Point d'entrée
├── vercel.json         # Configuration Vercel (headers + cache)
├── static/
│   ├── style.css       # Styles globaux
│   ├── i18n.js         # Internationalisation
│   ├── db.js           # Couche données (localStorage)
│   ├── utils.js        # Utilitaires
│   ├── auth.js         # Authentification (PIN + mot de passe)
│   ├── views.js        # Composants vues
│   ├── ai.js           # Module IA
│   └── app.js          # Logique principale
└── README.md
```

## 🔑 Identifiants par défaut

| Rôle          | PIN  | Mot de passe |
| ------------- | ---- | ------------ |
| Administrateur | 1234 | admin        |

## 🛠️ Dépendances externes (CDN)

- [Chart.js](https://www.chartjs.org/) — graphiques
- [jsPDF](https://github.com/parallax/jsPDF) + jspdf-autotable — export PDF
- [dayjs](https://day.js.org/) — manipulation des dates
- [Font Awesome 6.5](https://fontawesome.com/) — icônes
- [Inter](https://fonts.google.com/specimen/Inter) — typographie

## 💾 Stockage

L'application utilise `localStorage` du navigateur — aucune base de données serveur n'est requise. Les données restent privées sur l'appareil de chaque utilisateur.

## 📜 Licence

Privée — © 2026 MADA FINANCE.
