# Registre de dette technique

> **Mis à jour le 29/11/2026.** Les sections 1 et 2 décrivent l'**état initial** du code (avant toute modification).
> L'état actuel est dans la colonne **Statut** du registre (section 3), dans la section 5 et dans la section 6.

## 1.carte du code:
### 1.1 Modules principaux

| Module | Rôle | Lignes* |
|---|---|---|
| `main.jsx` | Point d'entrée : monte `App` dans la page | 9 |
| `App.jsx` | Composant racine : état global, sauvegarde, micro, orchestration des jeux | 1 466 |
| `components/skills/SkillCard.jsx` | Carte d'un mini-jeu **et** une partie de sa logique de jeu | 743 |
| `components/ui/GlobalStyles.jsx` | CSS global écrit en JS | 1 290 |
| `components/drawers/` | Panneaux latéraux : menu, réglages, cosmétiques | 868 |
| `components/modals/` | Pop-ups : reset, bug report (vide) | 114 |
| `components/PhantomEvent.jsx` | Événement aléatoire en jeu | 136 |
| `constants/gameData.jsx` | Données des jeux, mobs, thèmes, assets (contient du JSX) | 398 |
| `constants/achievements.js` | Définition des succès | 307 |
| `utils/gameUtils.js` | Logique de jeu : problèmes, mots, dégâts, XP | 342 |
| `utils/achievementUtils.js` | Déblocage des succès | 206 |
| `utils/soundManager.js` | Lecture des sons et volume | 257 |

\* Lignes non vides, mesurées avec `Measure-Object -Line` (PowerShell). Total : 6 742 lignes, 26 fichiers.
**3 fichiers (App, GlobalStyles, SkillCard) = 52 % du code.**
### 1.2 Graphe de dépendances:

```mermaid
graph TD
  main--> App
  App--> SkillCard & MenuDrawer & SettingsDrawer & CosmeticsDrawer
  App--> PhantomEvent & AchievementToast & ResetModal & BugReportModal
  App--> gameUtils & soundManager & achivementUtils & gamedata
  SettingsDrawer --> ProfileCard
  ProfileCard --> ParentalVerificationModal & gameData
  SkillCard --> ParentalVerificationModal & MobWithAura
  SkillCard --> gameData & soundManager & gameUtils
  MenuDrawer --> gameData & achievementUtils & gameUtils
  CosmeticsDrawer --> gameData & achievements
  PhantomEvent --> gameData & soundManager
  AchievementToast --> achievements
  achievementUtils --> achievements
  gameUtils --> gameData
  MenuDrawer_old -.-> gameData
  classDef dead fill:#fdd,stroke:#c00,stroke-dasharray:4
  class MenuDrawer_old dead
```
SafeImage`, `PixelHeart` et `GlobalStyles` (composants d'affichage simples) sont omis pour la lisibilité.
Mesuré avec : `Select-String` sur les imports relatifs (`from './'` ou `'../'`).

**Constats :**
- `App.jsx` est un *God component* : il import 11 composants et 4 modules utilitaires.
- `gameData.jsx` est importé par 8 fichiers : pont de couplage central.
- `MenuDrawer_old.jsx` n'est importé par personne : code mort.
- point positif : les dépendances vont dans un seul sens (`components`->`utils`->`constants`), sans import circulaire.

### 1.3 ou vit l'état

|Stockage | Fichiers | Lignes |
|---|---|---|
|`localStorage` | `App.jsx` (27), `PhantomEven.jsx` (2) | 29 |

Mesuré avec : `Select-String -Pattern 'localStorage'` sur `src/`.

**Constats :**
- Aucun module de sauvegarde centralisé : chaque composant lit et écrit directement dans le navigateur.
- Un changement de format de sauvegarde peut casser la progression des joueurs existants.

### 1.4 ou sont les I/O
| Type | Fichiers (lignes) |Injecté ?|
|---|---|---|
| Aléatoire `Math.random` | `gameUtils` (23), `SkillCard` (5), `PhantomEvent` (3), `App`, `soundManager`, `mobDisplayUtils` (1 chacun) | Non |
| Horloge `Date` | `App`, `achievementUtils`, `PhantomEvent` | Non |
| Son `new Audio` | `soundManager` (5), **`SkillCard` (6)** | Non |
| Micro `SpeechRecognition` | `App` (4) | Non |
| Réseau | aucun `fetch`, mais ressources externes chargées par le CSS : Google Fonts (`index.css` et `GlobalStyles.jsx`), textures `transparenttextures.com` (`ProfileCard`, `SkillCard`) | — |

Mesuré avec : `Select-String` sur `src/` (compte des **lignes** ,pas des occurences). Les minuteries (`setTimeout`,`setInterval`) ne sont pas incluses.

**Constats :**
- `SkillCard` crée ses propres sons au lieu de passer par `soundManager` : deux systémes audio en paralléle.
- Aucune source d'aléatoire ni d'horloge n'est injectée : le code est difficile a tester de facon fiable.
- Le micre est géré directement dans `App.jsx` , mélangé au reste de la logique.
- Trivia (API externe) et Bug Reporting (envoi du rapport) introduiront les premiers appels `fetch`. Le jeu dépend déjà d'Internet via le CSS (DEBT-31).

> **Depuis (29/11) :** la sauvegarde passe par `services/storage.js`, le micro par `hooks/useVoiceRecognition.js`,
> et les deux appels réseau (`services/triviaApi.js`, `services/bugReport.js`) reçoivent `fetch` en paramètre pour être testés sans réseau.
> Voir l'ADR 0004 et les diagrammes UML avant / après.



## 2.Métrique de référence:

Mesures prises **avant toute modification du code**, sur le commit `ce9f0a3`.
Le détail, les commandes et les outils sont dans [`docs/metrics/BASELINE.md`](metrics/BASELINE.md).
**Ce sont ces chiffres qui servent de référence** pour comparer avant et après chaque phase.

| Indicateur | Avant | Objectif | Dette liée |
|---|---|---|---|
| Lignes de code (`cloc`, hors blancs et commentaires) | 5 831 (26 fichiers) | — | — |
| Plus gros fichier | `App.jsx` : 1 492 lignes | < 300 lignes | DEBT-06 |
| Plus longue fonction | 1 443 lignes (`App`) | < 80 lignes | DEBT-06 |
| Complexité cyclomatique max | 107 (`SkillCard.jsx`) | ≤ 10 | DEBT-07 |
| Duplication | 2,53 % (dont 71 % dans `MenuDrawer_old.jsx`) | < 1 % | DEBT-12 |
| Dépendances circulaires | 0 ✅ | 0 | — |
| Couverture de tests | 0 % | ≥ 80 % sur le code modifié | DEBT-01 |
| Vulnérabilités `npm audit` | 34 (1 critique, 17 hautes) | 0 critique ou haute | DEBT-15 |

> Les chiffres de la section 1 ont été relevés plus tôt avec PowerShell (lignes non vides, commentaires compris).
> Ils diffèrent donc légèrement de ceux de `cloc` : pour comparer, on utilise ceux de ce tableau.

Les mesures **après** les phases 0 à 4 sont dans la colonne « Après » de [`docs/metrics/BASELINE.md`](metrics/BASELINE.md).
Repères au 29/11 (PR #60) : couverture **0 → 66 %**, duplication **2,53 → 0,47 %**, complexité d'`App.jsx` **31 → 19**,
`npm audit` **34 → 29**. Avec le Bug Reporting (#62) et le découpage de `SkillCard` (#61) : **253 tests**.
La complexité maximale reste dans `SkillCard.jsx` (**110**, suivie dans DEBT-07).




## 3.Entrées de dette:
## Légende

| Critère | Échelle | Signification |
|---|---|---|
| **Impact** | 1 Faible · 2 Moyen · 3 Élevé | Gravité des conséquences si le problème se manifeste (bug, perte de données, blocage d'une feature) |
| **Probabilité** | 1 Faible · 2 Moyenne · 3 Élevée | Chance que le problème cause réellement un incident ou bloque notre travail |
| **Effort** | S (< 2 h) · M (½ à 1 jour) · L (> 1 jour) | Estimation du travail pour corriger |
| **Priorité** | P1 · P2 · P3 | P1 = à traiter en premier (fort impact × forte probabilité, ou bloque les tests) |
| **Statut** | Ouvert · En cours · Résolu | Tenu à jour à chaque PR |

Chaque entrée a un identifiant `DEBT-XX`, cité dans les PR qui la traitent.

### Registre

| ID | Emplacement | Problème (smell) | Conséquence | Impact | Proba | Effort | Priorité | Statut |
|---|---|---|---|---|---|---|---|---|
| DEBT-01 | Tout le projet | Aucun test | Impossible de refactorer sans risque de régression | 3 | 3 | L | P1 | Résolu (Vitest #38 ; caractérisation `gameUtils` #44 ; tests des 4 features et du refactoring ; seuils de couverture bloquants #46 ; 239 tests au 29/11. Reste peu couvert : `App.jsx`, `SkillCard.jsx`, `soundManager.js`) |
| DEBT-02 | `.github/workflows` | CI qui ne vérifie rien, pas de quality gates ni de protection de branche | Du code cassé peut être mergé sans alerte | 3 | 3 | M | P1 | Résolu (CI lint + format + tests + couverture + build sur le dépôt miroir : #37, #45, #46, voir ADR 0003. Le workflow d'origine n'était pas cassé mais bloqué par la facturation Actions de l'organisation. Protection de branche impossible : remplacée par CONTRIBUTING et le lien du run vert dans chaque PR. Limite restante : DEBT-37) |
| DEBT-03 | `utils/gameUtils.js` (+5 fichiers) | `Math.random` appelé en dur (34 lignes, 6 fichiers) | Tests non déterministes | 2 | 3 | M | P1 | Ouvert (contourné dans les tests avec `vi.spyOn(Math, 'random')`) |
| DEBT-04 | `App.jsx`, `achievementUtils.js`, `PhantomEvent.jsx` | Horloge (`Date`) non injectée | Tests dépendants de l'heure | 2 | 3 | S | P1 | Ouvert |
| DEBT-05 | `App.jsx` (27), `PhantomEvent.jsx` (2) | `localStorage` appelé directement, aucun module de sauvegarde | Un changement de format peut effacer la progression des joueurs | 3 | 2 | M | P1 | En cours (module `services/storage.js`, PR #49 : plus aucun accès direct dans `App.jsx`. Reste `PhantomEvent.jsx` : 2 accès directs au `localStorage`) |
| DEBT-06 | `App.jsx` | *God component* (~1 500 lignes, 11 composants importés) | Chaque modification risque de casser autre chose | 3 | 3 | L | P2 | Résolu (1 704 → 882 lignes, découpé en services, utils, hooks et composants, PR #49 à #57, voir ADR 0004. Objectif < 300 lignes non atteint : la plus grosse fonction restante est suivie dans DEBT-35) |
| DEBT-07 | `components/skills/SkillCard.jsx` | Logique de jeu mélangée à l'affichage (743 lignes) | Difficile d'ajouter un jeu (Trivia) ou de tester les règles | 3 | 2 | L | P2 | En cours (premier jeu sorti dans `src/games/` : Trivia, PR #47, voir ADR 0001 ; helpers d'affichage, tempo du Simon et sélecteur de difficulté sortis : 1 130 → 951 lignes, +14 tests, PR #61. `SkillCard.jsx` reste le fichier le plus complexe : 110) |
| DEBT-08 | `SkillCard.jsx` | Crée ses propres sons (`new Audio` ×6) au lieu de passer par `soundManager` | Deux listes de chemins de sons (`BASE_ASSETS.audio` et `soundManager`), dont une cassée (DEBT-26). Le volume est bien respecté (`getSfxVolume`). | 2 | 2 | S | P2 | Ouvert |
| DEBT-09 | `App.jsx` | Micro (`SpeechRecognition`) géré dans le composant racine | Non testable, support navigateur limité (Chrome/Edge) | 2 | 2 | M | P2 | Résolu (hook `hooks/useVoiceRecognition.js`, PR #52, 12 tests. Bug de redémarrage trouvé pendant l'extraction : DEBT-36) |
| DEBT-10 | `constants/gameData.jsx` | Constantes contenant du JSX, fichier importé par 8 fichiers | Couplage fort : un changement casse de nombreux fichiers | 2 | 2 | M | P2 | Ouvert |
| DEBT-11 | `GlobalStyles.jsx`, `index.css`, Tailwind | 3 systèmes de style, dont 1 290 lignes de CSS dans du JS | Styles difficiles à trouver et à modifier | 2 | 1 | L | P3 | Ouvert |
| DEBT-12 | `drawers/MenuDrawer_old.jsx`, `constants/assets.js`, `assets/react.svg` | Code mort : 3 fichiers importés par personne (dont `assets.js`, chemins « placeholder ») | Confusion, maintenance inutile | 1 | 1 | S | P2 | Résolu (PR #27) |
| DEBT-13 | `modals/BugReportModal.jsx` | Modal vide (16 lignes) : bouton sans fonction | Fonctionnalité promise à l'utilisateur mais absente | 2 | 3 | M | P2 | Résolu (formulaire complet, contact configurable, envoi testé sans réseau, serveur de réception pour la preuve : PR #62, voir `docs/features/BUG_REPORTING.md`) |
| DEBT-14 | Logo, `gameData.jsx`, noms des jeux | Branding Minecraft codé en dur | Risque juridique (marque déposée), blocage des thèmes et de la traduction | 3 | 2 | M | P3 | Ouvert |
| DEBT-15 | `package-lock.json` | 34 vulnérabilités (1 critique, 17 hautes) et 5 paquets dépréciés, en dépendances transitives | Surtout des outils de build, peu exposés en production | 2 | 1 | M | P3 | Ouvert (29 au 29/11 : 1 critique, 17 hautes, 10 moyennes, 1 faible) |
| DEBT-16 | `package.json` | Pas de champ `engines` : version de Node non fixée | Installations différentes selon les postes | 1 | 2 | S | P2 | Résolu (`engines` + `.nvmrc`, PR #28) |
| DEBT-17 | `package.json` | `vite` remplacé par `rolldown-vite` (expérimental) | Build moins stable qu'avec Vite standard | 2 | 1 | S | P3 | Ouvert |
| DEBT-18 | Build Vite | Un seul bundle JS de 363 kB, sans *code splitting* | Menu lent au démarrage | 2 | 2 | M | P2 | Ouvert |
| DEBT-19 | `package.json` | Nommage incohérent (`eliott-rpg-game`, « Level Up RPG », `leveluprpg`), version `0.0.0` | Confusion, aucune gestion de version | 1 | 1 | S | P3 | Ouvert (PR #31 fermée sans merge le 29/11 : reportée à la passation) |
| DEBT-20 | Script `electron:dev` | Rebuild complet à chaque lancement, sans rechargement à chaud | Développement Electron lent | 1 | 2 | S | P3 | Ouvert |
| DEBT-21 | `ui/ParentalVerificationModal.jsx` | Modal rangée dans `ui/` alors qu'il existe `modals/` | Organisation incohérente | 1 | 1 | S | P3 | Résolu (PR #30) |
| DEBT-22 | `public/` (musiques) | 6 musiques en WAV non compressé : 190 Mo, soit 79 % de `public/` (240,9 Mo) | Dépôt lourd (clone de 202 Mo), exécutable Electron énorme, chaque piste pèse 34 à 47 Mo à charger au premier clic (vérifié : pas de préchargement au démarrage) | 2 | 3 | S | P2 | Ouvert |
| DEBT-23 | `public/` (GIF) | GIF animés lourds (`book.gif` 11,6 Mo, `axe.gif` et `hoe.gif` ~2 Mo) | Chargement lent des écrans qui les affichent | 2 | 2 | S | P2 | En cours (fond, coffre et icône Cleaning en WebP, PR #41 ; `book.gif` restant) |
| DEBT-24 | Process Git | PR #27 à #43 mergées sans review de l'autre membre (dont #27 avant la mise en place de la CI) | Règle 3 du CONTRIBUTING (PR approuvée par l'autre) non appliquée ; risque limité (CI verte sur le miroir pour #30 à #43, `git grep`, build et test manuel pour #27) | 1 | 1 | S | P2 | Résolu pour la suite (review de l'autre membre obligatoire depuis le 25/11/2026 : à partir de la PR #44, chaque PR est approuvée par l'autre membre avant le merge. Les PR #27 à #43 restent mergées sans review : l'écart est documenté ici et dans l'ADR 0003) |
| DEBT-25 | `public/assets/sounds/ui/ui/`, `public/assets/sounds/mob/mob/` | 107 sons rangés un dossier trop profond (8 UI + 99 mobs) alors que le code cherche `sounds/ui/…` et `sounds/mob/…` | Tous les sons d'interface et de mobs (clic, level up, cris…) ne se jouent jamais (404) | 2 | 3 | S | P1 | Résolu (PR #33) |
| DEBT-26 | `constants/gameData.jsx` (`BASE_ASSETS.audio`), `SkillCard.jsx` | 10 chemins de sons vers des fichiers inexistants (`match_success.wav`, `mismatch.wav`…) | Sons du jeu de mémoire jamais joués | 2 | 3 | S | P1 | Résolu (PR #36) |
| DEBT-27 | `soundManager.js` (6), `SkillCard.jsx` (5) | Erreurs silencieuses : `.play().catch(() => {})` avale toutes les erreurs audio | Les bugs (fichier manquant, format non supporté) passent inaperçus : c'est ce qui a caché DEBT-25 et DEBT-26 | 2 | 3 | S | P2 | Ouvert (le journal d'erreurs du Bug Reporting capte les erreurs non attrapées, mais pas celles avalées par ces `catch` vides) |
| DEBT-28 | `App.jsx` lignes 51, 52, 971, 977 | `JSON.parse` du `localStorage` sans `try/catch` ; au premier lancement, `JSON.parse(null)` produit des avertissements dans la console (vus dans les tests) | Une sauvegarde corrompue fait planter le jeu au démarrage (écran blanc) | 3 | 1 | S | P2 | Résolu (lecture sécurisée dans `services/storage.js`, PR #49 ; test « ne plante pas avec une sauvegarde corrompue ») |
| DEBT-29 | `App.jsx` (13), `SkillCard.jsx` (12) | 25 `setTimeout` et aucun `clearTimeout` | Une action peut se déclencher après avoir quitté un jeu ou démonté un composant | 2 | 2 | M | P2 | Ouvert |
| DEBT-30 | `constants/gameData.jsx` (thèmes) | 4 images de thème manquantes (`spy_logo.png`, 3 `*_memorycard.jpg`), thème Spy avec le fond Minecraft, thème K-Pop avec des noms de compétences de science-fiction | Thèmes visuellement cassés | 1 | 3 | S | P3 | Ouvert |
| DEBT-31 | `index.css`, `GlobalStyles.jsx`, `ProfileCard.jsx`, `SkillCard.jsx` | Google Fonts importé deux fois + textures sur `transparenttextures.com` | Jeu dépendant d'Internet (polices et textures absentes hors ligne), requêtes vers Google depuis un jeu pour enfants (RGPD), chargement plus lent | 2 | 2 | S | P2 | En cours (Google Fonts remplacé par la police auto-hébergée, PR #40 ; textures `transparenttextures.com` restantes) |
| DEBT-32 | `ui/ParentalVerificationModal.jsx`, `localStorage` (`heroParentStatus_v1`) | Contrôle parental côté client : réponse `'FLOPPY DISK'` en clair dans le code, statut modifiable dans le navigateur | Contournable par un enfant avec F12 | 2 | 2 | M | P3 | Ouvert |
| DEBT-33 | `App.jsx` et autres (28 occurrences) | `console.log` de débogage oubliés | Bruit dans la console, masque les vrais messages | 1 | 3 | S | P3 | Ouvert |
| DEBT-34 | `App.jsx:1126`, `ProfileCard.jsx:12`, `SafeImage.jsx:5` | 3 `eslint-disable` sur des règles des hooks React | Avertissements masqués au lieu d'être corrigés : bugs de dépendances possibles | 2 | 1 | S | P3 | Ouvert |
| DEBT-35 | `App.jsx` (`handleSuccessHit`) | Fonction d'environ 370 lignes qui enchaîne dégâts, XP, succès, sons et sauvegarde | Plus gros bloc restant après le découpage d'`App.jsx` : difficile à relire et peu couvert par les tests | 3 | 2 | L | P2 | Ouvert (trouvé pendant le refactoring, ADR 0004 ; les règles de combat sont déjà sorties dans `utils/combat.js`) |
| DEBT-36 | `hooks/useVoiceRecognition.js` | Redémarrage du micro qui utilise une valeur périmée (*stale closure*) | Après un redémarrage, la reconnaissance vocale peut se baser sur un ancien état de la carte Reading | 2 | 2 | S | P2 | Ouvert (trouvé en extrayant le micro de `App.jsx`, PR #52) |
| DEBT-37 | CI (`adelred78/codewash-ci`) | CI sur un dépôt miroir personnel, car GitHub Actions est bloqué sur l'organisation Epitech | Résultat de CI absent des PR Epitech (job « skipped »), règle basée sur la discipline (pousser sur les deux remotes, coller le lien du run), miroir à transférer à la passation | 2 | 2 | S | P2 | Ouvert (décision et procédure de retour dans l'ADR 0003) |


## 4.Matrice de risque:
Chaque entrée est placée selon ses colonnes **Impact** (lignes) et **Proba** (colonnes) du registre.
Plus une case est en haut à droite, plus le risque est élevé. ✅ = résolu.

| Impact ↓ / Probabilité → | 1 · Faible | 2 · Moyenne | 3 · Élevée |
|---|---|---|---|
| **3 · Élevé** | DEBT-28 ✅ | DEBT-05, 07, 14, 35 | 🔴 **DEBT-01 ✅, 02 ✅, 06 ✅** |
| **2 · Moyen** | DEBT-11, 15, 17, 34 | DEBT-08, 09 ✅, 10, 18, 23, 29, 31, 32, 36, 37 | 🟠 DEBT-03, 04, 13 ✅, 22, 25 ✅, 26 ✅, 27 |
| **1 · Faible** | DEBT-12 ✅, 19, 21 ✅, 24 ✅ | DEBT-16 ✅, 20 | DEBT-30, 33 |

**Lecture :**
- 🔴 **Zone critique** (3 × 3) : pas de tests, CI inutile, App.jsx géant. Tout le reste en dépend. **Entièrement traitée.**
- 🟠 **Zone haute** : ce qui empêche d'écrire des tests fiables (hasard, horloge) et les problèmes visibles par l'utilisateur (bug report vide, musiques de 190 Mo).
- **Zone basse** (en bas à gauche) : à traiter si le temps le permet, sinon documenté pour la passation.


## 5.Plan d'attaque:

Le plan suit le protocole Code Wash : **aucun refactoring sans filet de sécurité**.
L'ordre ne suit pas seulement le niveau de risque : il dépend aussi de ce qui doit être fait *avant*.

| Phase | Dettes | Objectif | Pourquoi à ce moment | État au 29/11 |
|---|---|---|---|---|
| **0 · Filet de sécurité** | DEBT-01, 02 | Tests de caractérisation + CI avec quality gates | Règle du sujet : rien ne se refactore sans tests ni CI verte. Tout le reste en dépend. | ✅ Terminée |
| **1 · Quick wins** | DEBT-12, 16, 25, 26 | Supprimer le code mort, fixer la version de Node, réparer les chemins des sons | Quelques minutes, aucun risque, code plus lisible pour la suite. | ✅ Terminée |
| **2 · Rendre testable** | DEBT-03, 04, 05, 09, 28, 29 | Injecter le hasard, l'horloge, le stockage et le micro ; sécuriser la lecture des sauvegardes ; annuler les timers | Sans ça, les tests sont non déterministes. C'est le « directed jet » du protocole. | Partielle : 09 et 28 résolus, 05 en cours ; 03, 04 et 29 restent |
| **3 · Hotspots** | DEBT-06, 07, 08, 10, 27 | Découper App.jsx, sortir les jeux de SkillCard (dossier `games/`), un seul système audio | Gros chantiers, possibles seulement une fois protégés par les tests. | Partielle : 06 résolu, 07 en cours (#47, #61) ; 08, 10 et 27 restent |
| **4 · Features** | DEBT-18, 22, 23, 31 · 13 · 07 · 14 | Performance · Bug Reporting · Trivia · Traduction | Performance traite le bundle, les WAV et les GIF ; Trivia s'appuie sur le dossier `games/` de la phase 3 ; la Traduction sort les textes codés en dur. | ✅ Les 4 fonctionnalités sont livrées (PR #40 à #43, #47, #48, #62) |
| **5 · Résiduel** | DEBT-11, 15, 17, 19, 20, 21, 30, 32, 33, 34 | Styles, dépendances, nommage, organisation | Faible impact : traités si le temps le permet, sinon documentés pour la passation. | 21 résolu, 19 reporté (PR #31 fermée) ; le reste est documenté pour la passation |

Après chaque phase majeure, les métriques de la section 2 sont mesurées à nouveau pour comparer avant et après.


## 6.Dette restante pour la passation:

Ordre conseillé pour l'équipe suivante (toujours avec des tests écrits **avant** de modifier le code) :

1. **DEBT-35** : découper `handleSuccessHit` en s'appuyant sur `utils/combat.js` et les tests existants.
2. **DEBT-36** : corriger le redémarrage du micro (test de régression d'abord dans `useVoiceRecognition.mic.test.js`).
3. **DEBT-03, 04** : injecter le hasard et l'horloge, pour supprimer les `vi.spyOn(Math, 'random')` des tests.
4. **DEBT-05** : faire passer les 2 accès de `PhantomEvent.jsx` par `services/storage.js`.
5. **DEBT-27, 08** : un seul système audio, sans erreurs avalées.
6. **DEBT-22, 23** : compresser les musiques WAV et `book.gif`.
7. **DEBT-37** : réactiver la CI sur le dépôt de l'équipe (procédure dans l'ADR 0003).
8. **DEBT-14** : retirer le branding Minecraft (risque juridique).
