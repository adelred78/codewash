# ADR 0001 : dossier `games/` et service API séparé pour le jeu Trivia

- **Statut :** accepté
- **Date :** 25/11/2026
- **Auteurs :** Youssef Zouaoui

## Contexte
Le sujet demande un nouveau mini-jeu de quiz basé sur l'API Open Trivia DB,
intégré « sans couture » aux jeux existants.

Dans le code reçu, tous les mini-jeux sont écrits directement dans
`src/components/skills/SkillCard.jsx` (743 lignes), qui mélange logique de jeu
et affichage, avec des `if (config.challengeType === ...)` (DEBT-07). Aucun
appel réseau n'existe encore dans le jeu.

Le jeu doit pouvoir être testé sans Internet, et la suite de tests doit rester
fiable (pas de dépendance au réseau ni au hasard).

## Décision
1. **Un service séparé** `src/services/triviaApi.js` pour tout ce qui touche à
   l'API (URL, décodage, erreurs). `fetch` et `random` y sont **injectables**.
2. **Un composant autonome** `src/games/trivia/TriviaGame.jsx`, premier jeu
   rangé dans un dossier `games/`. Il ne connaît pas le système de combat :
   il expose seulement `onCorrect` et `onWrong`.
3. **Une intégration minimale** : `SkillCard.jsx` affiche `<TriviaGame>` et relie
   ses callbacks à `onMathSubmit`, comme les autres jeux. Le système de combat,
   d'XP et de niveaux n'est pas modifié.

## Alternatives écartées
- **Écrire le quiz directement dans `SkillCard.jsx`**, comme les autres jeux :
  plus rapide, mais aggrave DEBT-07 (fichier encore plus long) et rend le jeu
  impossible à tester isolément.
- **Appeler `fetch` directement dans le composant** : moins de fichiers, mais
  chaque test du composant devrait simuler le réseau, et les erreurs de l'API
  seraient gérées au même endroit que l'affichage.
- **Embarquer une liste de questions dans le jeu** : fonctionnerait hors ligne,
  mais le sujet impose l'API, et la liste serait vite épuisée.

## Conséquences
- **Positives**
  - Service et composant testés à 100 % des lignes, sans réseau
    (faux `fetch`, faux minuteur).
  - Premier pas vers DEBT-07 : `games/` sert de modèle pour sortir les autres
    jeux de `SkillCard.jsx`.
  - Les erreurs réseau et la limite de l'API (1 requête / 5 s) sont gérées
    à un seul endroit.
- **Négatives**
  - Trivia est le seul jeu dans `games/` : deux organisations coexistent
    tant que les autres jeux n'ont pas été déplacés.
  - Le jeu dépend d'Internet (message clair et bouton Retry en cas d'échec).
