# ADR 0002 : traduction avec react-i18next et fichiers JSON par langue

- **Statut :** accepté
- **Date :** 26/11/2026
- **Auteurs :** Youssef Zouaoui

## Contexte
Le sujet demande un moyen de changer la langue du jeu, une traduction dans une
autre langue, un bouton et une liste des langues dans le menu principal, et
interdit de coder en dur : les traductions suivantes doivent être « triviales ».

Dans le code reçu, environ 220 textes étaient écrits en dur, en anglais, dans
les composants (`SkillCard.jsx`, les tiroirs, les modales) et dans les données
(`gameData.jsx`, `achievements.js`, effets de bordure).

## Décision
1. Utiliser **i18next + react-i18next**.
2. Un fichier **JSON par langue** dans `src/i18n/locales/`, chargé
   automatiquement avec `import.meta.glob` : ajouter une langue = ajouter un fichier.
3. Les textes des données sont retrouvés **par identifiant**
   (`skills.<id>.title`, `achievements.<id>.name`, `borders.<id>.name`) : les
   fichiers de données gardent leur rôle (logique, images) et ne contiennent
   plus de texte affiché.
4. Un **test de complétude** vérifie que chaque langue a exactement les clés
   de l'anglais et aucun texte vide.
5. Langue mémorisée dans `localStorage`, repli sur l'anglais.

## Alternatives écartées
- **Système maison** (objet JSON + petit hook) : aucune dépendance, mais il
  aurait fallu réécrire l'interpolation (`{{level}}`), le repli sur une langue
  par défaut et le changement de langue réactif. react-i18next est le standard
  de l'écosystème React : un futur mainteneur le connaît déjà.
- **Un fichier de traduction par composant** : plus proche du code, mais le
  traducteur doit chercher dans tout le projet. Un fichier par langue lui
  permet de tout traduire au même endroit.
- **Traduire aussi le contenu pédagogique** (mots à lire et écrire) : cela
  changerait les jeux eux-mêmes (listes de mots, niveaux de difficulté) ; hors
  du périmètre de la traduction de l'interface.

## Conséquences
- **Positives**
  - Ajouter une langue ne demande aucun code ; un oubli est détecté par la CI.
  - Changement de langue immédiat, sans rechargement.
  - Les composants sont testés en anglais et en français.
- **Négatives**
  - 2 dépendances ajoutées (`i18next`, `react-i18next`) : le bundle grossit
    légèrement (à mesurer avec `npm run build`). Aucune vulnérabilité ajoutée (`npm audit`).
  - Les textes anglais existent encore dans certains fichiers de données
    (`gameData.jsx`, `achievements.js`) pour la logique ; ils ne sont plus
    affichés directement mais restent à nettoyer.
  - Toute nouvelle fonctionnalité doit utiliser `t('...')` (Bug Reporting inclus).
