# Métriques de référence (baseline)

> Mesures prises **avant toute modification du code**, le 16/11/2026,
> sur le commit `ce9f0a3` (projet tel que fourni + `.gitignore` et `CONTRIBUTING.md`).
> Elles servent de point de comparaison : on remesurera après chaque refactoring majeur.

## Comment reproduire

Prérequis : Node 20+, `npm install`, et [Graphviz](https://graphviz.org/) pour le graphe (`brew install graphviz`).

| Mesure | Commande | Outil |
|---|---|---|
| Taille (lignes de code) | `npm run metrics:size` | [cloc](https://github.com/AlDanial/cloc) |
| Taille des fichiers | `npm run metrics:files` | `wc -l` |
| Lint (config du projet) | `npm run metrics:lint` | ESLint |
| Complexité cyclomatique | `npm run metrics:complexity` | ESLint (`complexity`, `max-lines-per-function`, `max-depth`) |
| Duplication | `npm run metrics:duplication` | [jscpd](https://github.com/kucherenko/jscpd) |
| Dépendances circulaires | `npm run metrics:deps` | [madge](https://github.com/pahen/madge) |
| Graphe de dépendances | `npm run metrics:graph` | madge + Graphviz |

## Résumé

| Indicateur | Valeur de référence (16/11) | Après (29/11) | Objectif |
|---|---|---|---|
| Lignes de code (hors blancs/commentaires, hors tests) | **5 831** (26 fichiers) | **7 078** (47 fichiers) ¹ | — |
| Plus gros fichier | **`App.jsx` : 1 492 lignes** | `GlobalStyles.jsx` : 1 304 ; **`App.jsx` : 882** ² | < 300 lignes par fichier |
| Plus longue fonction | **1 443 lignes** (`App`) | **1 049** (`SkillCard`) ; `App` : **795** | < 80 lignes |
| Complexité cyclomatique max | **107** (`SkillCard.jsx`) | **110** (`SkillCard.jsx`) ; `App.jsx` : **31 → 19** | ≤ 10 |
| Avertissements complexité/taille/imbrication | **35** | **37** ³ | 0 |
| Erreurs de lint | **0** | **0** | 0 |
| Duplication | **2,53 %** (6 clones, 144 lignes) | **0,47 %** (2 clones, 37 lignes) | < 1 % ✅ |
| Dépendances circulaires | **0** ✅ | **0** ✅ (45 fichiers) | 0 |
| Couverture de tests | **0 %** (aucun test) | **66,4 %** instructions, 61,2 % branches, 59,4 % fonctions, 67,3 % lignes (199 tests) | ≥ 80 % sur le code modifié |
| Vulnérabilités `npm audit` | **34** (1 critique, 17 hautes, 15 modérées, 1 faible) | **29** (1 critique, 17 hautes, 10 modérées, 1 faible) | 0 critique / haute |

¹ Hausse due aux trois features ajoutées (Trivia, Traduction, écran de chargement) et aux 18 nouveaux modules du refactoring. Les tests ajoutent 1 915 lignes (31 fichiers), comptées à part.
² `App.jsx` était monté à 1 704 lignes avec les features avant son découpage (DEBT-06, ADR 0004).
³ Les avertissements se sont déplacés : `App.jsx` en garde 8 (dont 3 d'imbrication dans `handleSuccessHit`), mais `SkillCard.jsx` a grossi avec la traduction et Trivia, et `mergeSavedSkills` (complexité 31) a été déplacée telle quelle dans `profileData.js`.

## Détail

### Taille (cloc)

| Langage | Fichiers | Blancs | Commentaires | Code |
|---|---|---|---|---|
| JSX | 18 | 439 | 353 | 4 885 |
| JavaScript | 7 | 162 | 256 | 903 |
| CSS | 1 | 8 | 3 | 43 |
| **Total** | **26** | **609** | **612** | **5 831** |

### Fichiers les plus gros

| Fichier | Lignes |
|---|---|
| `src/App.jsx` | 1 492 |
| `src/components/ui/GlobalStyles.jsx` | 1 302 |
| `src/components/skills/SkillCard.jsx` | 778 |
| `src/constants/gameData.jsx` | 416 |
| `src/utils/gameUtils.js` | 363 |
| `src/components/drawers/CosmeticsDrawer.jsx` | 322 |
| `src/constants/achievements.js` | 318 |
| `src/utils/soundManager.js` | 287 |
| `src/components/drawers/MenuDrawer.jsx` | 262 |
| `src/components/drawers/MenuDrawer_old.jsx` | 231 (code mort) |

→ 3 fichiers (`App`, `GlobalStyles`, `SkillCard`) concentrent **61 %** des lignes.

### Complexité cyclomatique (seuil : 10)

La complexité cyclomatique compte le nombre de chemins indépendants dans une fonction
(`if`, `else`, `&&`, `? :`, boucles…). C'est aussi une estimation du nombre minimum de tests
nécessaires pour couvrir tous les chemins.

| Emplacement | Complexité | Longueur |
|---|---|---|
| `SkillCard.jsx:65` (composant `SkillCard`) | **107** | 712 lignes |
| `App.jsx:94` | **31** | — |
| `MenuDrawer.jsx:142` | **27** | 112 lignes |
| `App.jsx:569` | **24** | 220 lignes |
| `CosmeticsDrawer.jsx:108` | **21** | 117 lignes |
| `App.jsx:444` | **17** | 361 lignes |
| `App.jsx:49` (composant `App`) | **16** | 1 443 lignes |
| `App.jsx:1387` | **16** | — |
| `gameUtils.js:33` | **15** | — |
| `CosmeticsDrawer.jsx:227` | **15** | 88 lignes |

Autres signaux :
- **Imbrication excessive** : 6 niveaux de blocs dans `App.jsx:728-732` (seuil : 4).
- **Fonctions trop longues** (> 80 lignes) : 18, dont `GlobalStyles` (1 298 lignes de CSS dans du JS).
- La config ESLint fournie **ne signale aucune erreur** : elle n'active aucune règle de complexité.

### Duplication (jscpd, ≥ 50 tokens)

| Clone | Lignes |
|---|---|
| `MenuDrawer.jsx:57-134` ↔ `MenuDrawer_old.jsx:95-172` | 78 |
| `CosmeticsDrawer.jsx:152-176` ↔ `CosmeticsDrawer.jsx:259-283` | 25 |
| `MenuDrawer.jsx:36-49` ↔ `MenuDrawer_old.jsx:50-63` | 14 |
| `MenuDrawer.jsx:20-30` ↔ `MenuDrawer_old.jsx:40-50` | 11 |
| `SkillCard.jsx:167-175` ↔ `SkillCard.jsx:175-184` | 9 |
| `App.jsx:210-216` ↔ `App.jsx:229-235` | 7 |

→ **71 % de la duplication** vient de `MenuDrawer_old.jsx`, un fichier mort jamais supprimé.

### Dépendances (madge)

- 23 fichiers analysés, **aucune dépendance circulaire** : le découpage des gros fichiers est faisable sans casser l'architecture.
- Graphe : (graphe conservé dans le dépôt d’origine)

### Environnement (`npm install`)

- `@electron/rebuild` et `node-abi` exigent **Node ≥ 22.12**, alors que la CI d'origine utilise **Node 20**.
- `npm audit` : **34 vulnérabilités** dans les dépendances.

## Mesures après refactoring

### 22/11/2026 — après DEBT-12 (suppression du code mort, PR #27)

Mesuré sur le commit `006b971` avec `npm run metrics:duplication`.

| Indicateur | Avant (baseline) | Après | Évolution |
|---|---|---|---|
| Duplication (lignes) | 2,53 % (6 clones, 144 lignes) | **0,76 %** (3 clones, 41 lignes) | **−70 %** |
| CSS généré (`npm run build`) | 61,79 kB | 60,40 kB | −1,4 kB |
| Bundle JS | 362,79 kB | 362,79 kB | identique (fichiers jamais importés) |

Objectif « < 1 % » de duplication : **atteint**.

**Clones restants :**

| Clone | Lignes |
|---|---|
| `CosmeticsDrawer.jsx:152-176` ↔ `CosmeticsDrawer.jsx:259-283` | 25 |
| `SkillCard.jsx:167-175` ↔ `SkillCard.jsx:175-184` | 9 |
| `App.jsx:210-216` ↔ `App.jsx:229-235` | 7 |

→ Les 3 clones restants sont des répétitions **à l'intérieur** d'un même fichier. Ceux d'`App.jsx` et de `SkillCard.jsx` devraient disparaître avec leur découpage (DEBT-06, DEBT-07).

### 29/11/2026 — après les features et le refactoring d'App.jsx (PR #47 à #57)

Mesuré sur `main` (commit `ec04940`) avec les commandes `metrics:*`, `npm run coverage` et `npm audit`.

**Fichiers les plus gros** (hors tests)

| Fichier | 16/11 | 29/11 | Évolution |
|---|---|---|---|
| `src/App.jsx` | 1 492 | **882** | −41 % (−48 % par rapport aux 1 704 lignes d'avant le découpage) |
| `src/components/ui/GlobalStyles.jsx` | 1 302 | 1 304 | = (DEBT-11) |
| `src/components/skills/SkillCard.jsx` | 778 | 1 130 | +45 % : traduction + Trivia (DEBT-07) |
| `src/constants/gameData.jsx` | 416 | 728 | + données Trivia et clés de traduction |
| `src/components/drawers/CosmeticsDrawer.jsx` | 322 | 385 | traduction |
| `src/utils/gameUtils.js` | 363 | 363 | = |

**Complexité cyclomatique** (seuil : 10)

| Emplacement | Complexité | Remarque |
|---|---|---|
| `SkillCard.jsx` (composant) | **110** | prochain chantier (DEBT-07) |
| `profileData.js` (`mergeSavedSkills`) | **31** | déplacée telle quelle depuis `App.jsx` |
| `MenuDrawer.jsx` | 28 | |
| `CosmeticsDrawer.jsx` | 21 | |
| `App.jsx` (`handleSuccessHit`, partie montée de niveau) | **19** | était 31 ; reste à découper |
| `App.jsx` (`handleSuccessHit`) | 17 | 284 lignes |

Imbrication excessive restante : `App.jsx` lignes 406 à 413 (6 niveaux, dans la boucle des badges de `handleSuccessHit`).

**Duplication** : les clones d'`App.jsx` ont disparu avec le découpage. Il reste :

| Clone | Lignes |
|---|---|
| `CosmeticsDrawer.jsx:196-222` ↔ `CosmeticsDrawer.jsx:312-338` | 27 |
| `SkillCard.jsx:236-245` ↔ `SkillCard.jsx:245-255` | 10 |

**Bilan** : objectifs atteints pour la duplication (< 1 %), les dépendances circulaires (0) et les tests (0 → 199, seuils de couverture dans la CI). `App.jsx` a perdu 48 % de ses lignes, mais la complexité est maintenant concentrée dans `SkillCard.jsx` (110) et `handleSuccessHit` : ce sont les deux prochains refactorings. Les vulnérabilités restantes sont dans les outils de build (DEBT-15).
