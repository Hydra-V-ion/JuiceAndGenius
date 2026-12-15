# 🍊⚡ Juice & Genius

Application web éducative et ludique de type **Fruit Ninja**, conçue pour réviser les **mathématiques** et le **français** (niveau cycle 3 / CM2) à la souris ou au tactile.

## ✨ Fonctionnalités

- **Gameplay arcade 60 FPS (HTML5 Canvas)** : physique parabolique, sprites pré-rendus pour une fluidité maximale sur mobile, détection de coupe segment-cercle à la souris ou au doigt, traînée lumineuse de katana, découpe en deux moitiés, particules de jus, *screen shake* et accélération progressive tous les 50 points.
- **Ambiance Dojo japonais** : mur en bois texturé, lanternes animées, pétales de cerisier, bandeaux parchemin et effets sonores synthétisés en **Web Audio API** (aucun fichier audio externe requis, avec bouton muet mémorisé).
- **Modes & Réglages fins** :
  - **Maths**, **Français** ou **Défi Ninja** (mélange complet).
  - Sous-catégories activables individuellement :
    - *Additions & Soustractions* avec 3 niveaux de difficulté (**Facile**, **Moyen**, **Difficile**).
    - *Multiplications* avec sélection individuelle des tables de **×2 à ×12**.
    - *Conjugaison* filtrable par temps (**Présent**, **Imparfait**, **Futur**, **Passé composé**).
    - *Orthographe* (homophones grammaticaux, accords dans le groupe nominal) & *Grammaire* (natures et fonctions).
- **Progression & Bilan pédagogique** :
  - Sauvegarde locale (`localStorage`) du meilleur score et du meilleur combo.
  - Système de **Grades Ninja** :
    - 0 – 90 pts : 🍋 *Apprenti Presse-Citron*
    - 100 – 240 pts : ⚔️ *Trancheur Agile*
    - 250 – 490 pts : 🥋 *Maître du Jus*
    - 500+ pts : 👑 *Grand Génie du Dojo*
  - Écran de fin de partie affichant le **bilan pédagogique** des questions ratées ou manquées avec la bonne réponse.
- **PWA (Progressive Web App)** : installable sur Android et iOS en plein écran avec support hors-ligne via Service Worker.

## 📁 Structure du projet

```text
├── index.html          # Structure SPA (accueil, HUD, écran de fin de partie)
├── styles.css          # Thème Dojo & responsive desktop/mobile
├── manifest.json       # Manifeste PWA
├── sw.js               # Service Worker (cache hors-ligne)
├── icons/
│   ├── icon.svg        # Icône vectorielle
│   ├── icon-192.png    # Icône PWA 192×192
│   └── icon-512.png    # Icône PWA 512×512
└── js/
    ├── audio.js        # Synthétiseur Web Audio API
    ├── questions.js    # Générateur mathématique & banque de français
    ├── fruits.js       # Sprites vectoriels pré-rendus des fruits & décor Dojo
    ├── engine.js       # Moteur physique, collisions et rendu 60 FPS
    └── app.js          # Logique UI, filtres, scores et PWA
```

## 🚀 Lancer le projet en local

Aucune étape de compilation ni dépendance n'est requise :

- **Ouverture directe** : ouvrez simplement `index.html` dans votre navigateur.
- **Avec un serveur local** (recommandé pour tester le Service Worker / mode PWA) :

```bash
# Exemple avec Python
python -m http.server 8080

# Ou avec Node.js
npx serve .
```

Puis rendez-vous sur `http://localhost:8080`.
