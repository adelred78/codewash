# ADR 0004 : découper App.jsx en services, utils, hooks et composants

- **Statut :** accepté
- **Date :** 27/11/2026
- **Auteurs :** Youssef Zouaoui

## Contexte

`App.jsx` faisait **1 704 lignes** et mélangeait tout : lecture et écriture de la
sauvegarde (28 appels directs à `localStorage`), règles du combat, micro de la carte
lecture, navigation du carrousel, plein écran, préchargement des images et
l'ensemble de l'affichage. Points du registre concernés :

- **DEBT-05** : `localStorage` appelé directement, aucun module de sauvegarde ;
- **DEBT-06** : composant « God Component », impossible à relire ou à tester par morceaux ;
- **DEBT-09** : micro (`SpeechRecognition`) géré dans le composant racine ;
- **DEBT-28** : un JSON corrompu dans `localStorage` fait planter le jeu au démarrage.

> Note : les messages de commit du refactoring citent « DEBT-05 » pour toutes les étapes.
> Seule l'étape 1 (sauvegarde) concerne DEBT-05 ; les étapes 2 à 6 relèvent de DEBT-06,
> et l'étape 3 (micro) aussi de DEBT-09.

Le seul filet de sécurité était `App.save.test.jsx`, un test de caractérisation
qui vérifie que les anciennes sauvegardes se chargent toujours.

## Décision

Découper `App.jsx` **sans changer le comportement du jeu**, en rangeant chaque
morceau selon sa nature :

| Dossier | Contenu | Règle |
|---|---|---|
| `services/` | échanges avec l'extérieur (`storage.js`, `triviaApi.js`) | dépendance injectable (stockage, `fetch`) pour les tests |
| `utils/` | fonctions pures (`challenges`, `unlocks`, `combat`, `profileData`) | aucun état React, aucun effet de bord |
| `hooks/` | logique React avec état (`useVoiceRecognition`, `useCarousel`, `useFullscreen`, `usePreloadAssets`) | communique avec `App.jsx` par paramètres et callbacks (`onAnswer`, `locked`) |
| `components/hud/`, `components/skills/` | morceaux d'affichage (boutons, vie, bandeaux, carrousel) | reçoivent tout par props ; `SkillCarousel` utilise une render prop (`renderCard`) |

`App.jsx` garde l'état de la partie et le déroulement du combat, et assemble le tout.

**Méthode :** six étapes, une branche et une PR par étape, chacune relue. À chaque
étape : code déplacé tel quel, nouveaux tests, `App.save.test.jsx` vert, lint,
Prettier, test à la main. Les PR sont mergées avec un merge commit pour que les
branches empilées gardent un diff propre.

## Alternatives écartées

- **Réécrire App.jsx d'un coup** : trop risqué sans tests du combat ; des
  comportements non documentés auraient été perdus. Le découpage par petites
  étapes garde chaque changement vérifiable et réversible.
- **Store global (Redux, Zustand, Context)** : utile si plusieurs écrans
  partageaient l'état ; ici il n'y a qu'un écran. Ajouter une dépendance et un
  nouveau modèle mental n'était pas justifié.
- **Tout ranger dans `components/`** : mélangerait l'affichage et la logique ;
  les fonctions pures et les hooks se testent bien plus simplement à part.
- **Modifier `achievementUtils.js` au lieu de créer `unlocks.js`** : ce fichier
  n'est pas encore formaté par Prettier ; le toucher aurait reformaté tout le
  fichier et rendu la PR illisible.

## Conséquences

**Positives**

- `App.jsx` : **1 704 → 882 lignes** (−48 %), plus aucun accès direct au `localStorage`.
- Une sauvegarde corrompue ou un stockage indisponible ne fait plus planter le jeu (DEBT-28).
- **+85 tests** sur les modules extraits ; chaque module se teste sans lancer tout le jeu.
- Doublons supprimés (flèches du carrousel, ouverture des panneaux, fonds sombres)
  et nombres magiques nommés (`SWIPE_THRESHOLD`, `STAR_LEVEL`, `HUD_BUTTON_STEP`).

**Négatives / dette restante**

- `handleSuccessHit` (≈ 370 lignes) reste dans `App.jsx` : XP, montée de niveau,
  badges et mort ont beaucoup d'effets de bord (sons, notifications, `setTimeout`).
  À découper après avoir écrit des tests de caractérisation dédiés au combat.
- Le redémarrage automatique du micro lit `battlingSkillId` au moment où le micro a
  été lancé (closure périmée) et ne se déclenche presque jamais. Comportement
  d'origine conservé volontairement ; correction possible avec un `useRef`.
- Plus de fichiers à parcourir : la carte du code est dans le `README.md`.
