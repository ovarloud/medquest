# MedQuest — Anatomie & Biochimie 3D PASS/LAS

Application web installable (**PWA 100 % locale, sans cloud ni compte**) conçue pour aider une élève de Terminale à préparer la 1re année de médecine (**PASS/LAS**) de façon visuelle, ludique et hors-ligne (idéale sur iPhone et tablette Android, y compris en voiture).

## Fonctionnalités

- **Parcours guidé (12 chapitres Passerelle Terminale → PASS/LAS)**
  - **6 chapitres d'Anatomie** : *Ostéologie & Squelette*, *Arthrologie & Myologie*, *Système Cardiovasculaire*, *Système Nerveux Central*, *Appareil Respiratoire*, *Appareil Digestif & Urinaire*.
  - **6 chapitres de Biochimie** : *Acides aminés & Protéines*, *Glucides & Oses*, *Lipides & Membranes*, *Enzymologie*, *Métabolisme énergétique*, *Acides nucléiques & ADN*.
  - Chaque chapitre inclut une **fiche de cours structurée** (*L'essentiel Terminale*, *Cap PASS/LAS*, moyen mnémotechnique, pièges classiques de concours, lexique latin/formules), une **exploration 3D/visuelle**, **9 QCM / Vrai-Faux** avec explications immédiates, des **flashcards** et un **Défi Boss**.

- **Atlas Anatomique 3D interactif**
  - Corps humain 3D multi-systèmes zoomable (pinch-to-zoom / molette) et orientable à 360°.
  - 6 calques activables/isolables, **vue éclatée**, transparence de l'enveloppe corporelle et zooms rapides (*Corps entier*, *Encéphale 3D*, *Cœur 3D*, *Thorax*, *Abdomen*).
  - Fiche détaillée au toucher et mini-jeu intégré **« Pointe en 3D »**.

- **Laboratoire de Biochimie visuel & 3D**
  - **Molécules 3D** interactives (code couleur CPK) : *α-D-Glucose*, *Dipeptide Ala–Ala*, *ATP*, *Phospholipide membranaire*, *Double hélice d'ADN*.
  - **Voies métaboliques** interactives : *Glycolyse complète (10 étapes)*, *Cycle de Krebs (8 étapes)*, *Chaîne respiratoire & ATP synthase*, avec compteur énergétique cumulatif et mini-jeu **« Assemble la voie »**.
  - **Simulateur d'enzymologie** : courbe de Michaelis-Menten interactive (`[S]`, `Km`, `Vmax`, inhibitions compétitive et non compétitive).

- **Gamification & Confort trajet**
  - XP, 8 grades (*Terminale Curieuse* → *Major PASS/LAS*), série quotidienne, 10 badges et répétition espacée des erreurs.
  - **Mode Trajet · 5 min** (8 questions mixtes Anat' + Bio), **Mode Nuit doux** et option **Confort voiture** (animations réduites).
  - Interface adaptative : barre tactile en bas sur iPhone, double panneau sur tablette Android.

- **100 % local & transfert sans cloud**
  - Sauvegarde automatique dans le navigateur de l'appareil.
  - **Export / Import JSON** (AirDrop, fichier ou copier-coller) pour fusionner la progression entre iPhone et tablette Android.
  - Service Worker précachant l'application pour un fonctionnement complet hors-ligne.

## Lancement en local

Avec **npm** (ou **bun**) :

```bash
npm install
npm run build
npm start
```

Ou avec Bun :

```bash
bun install
bun run build
npm start
```

L'application est ensuite accessible sur `http://localhost:8080` (ou sur le réseau local via l'adresse IP de l'ordinateur, ex. `http://192.168.1.X:8080`).

## Tests et vérifications

```bash
bun run typecheck
bun test
```

*(Ou `npx tsc --noEmit` pour la vérification TypeScript.)*

## Installation sur l'écran d'accueil

1. **iPhone (Safari)** : ouvrir l'adresse de l'application → **Partager** → **Sur l'écran d'accueil**.
2. **Tablette Android (Chrome)** : ouvrir l'adresse de l'application → menu **⋮** → **Installer l'application** (ou **Ajouter à l'écran d'accueil**).

*(Selon la version iOS/Android, un accès via `localhost` ou HTTPS local peut être requis pour l'activation complète du cache hors-ligne du navigateur.)*
