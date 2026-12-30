# ADR 0003 : faire tourner la CI sur un dépôt miroir

- **Statut :** accepté
- **Date :** 23/11/2026 (rédigé le 29/11/2026)
- **Auteurs :** Adel Redjemi

## Contexte

Le sujet impose une CI qui sert d'arbitre : **aucun merge si la CI est rouge**, avec des
_quality gates_ (lint, format, tests, couverture, build). Points du registre concernés :

- **DEBT-02** : la CI fournie (`build-exe.yml`) ne vérifiait rien et aucune protection de branche n'existait ;
- **DEBT-01** : aucun test, donc rien à faire vérifier par une CI ;
- **DEBT-24** : PR mergées sans review de l'autre membre.

En mettant la CI en place, on a constaté deux blocages **qui ne dépendent pas de nous** :

1. **GitHub Actions est bloqué sur l'organisation `EpitechBachelorPromo2028`** pour une raison de
   facturation : chaque workflow échoue en 4 secondes, avant même d'exécuter une étape.
   Le workflow d'origine n'était donc pas « cassé » : il ne pouvait tout simplement pas tourner.
2. **La protection de branche est impossible** : nous n'avons pas les droits d'administration du dépôt Epitech.

## Décision

Faire tourner la CI sur un **dépôt miroir privé**, `adelred78/codewash-ci`, qui reçoit les mêmes branches
que le dépôt Epitech. Le dépôt Epitech reste le **seul dépôt de référence** : c'est là que se font les PR,
les reviews et les merges.

| Élément | Choix |
| --- | --- |
| Remote Git | `mirror` → `https://github.com/adelred78/codewash-ci.git` (Yousef y a les droits d'écriture) |
| Workflow | `.github/workflows/ci.yml`, **identique** sur les deux dépôts |
| Garde-fou | `if: github.repository == 'adelred78/codewash-ci'` : le job est ignoré sur le dépôt Epitech (pas de croix rouge due à la facturation) |
| Quality gates | ESLint · Prettier sur les fichiers modifiés · Vitest + seuils de couverture · build Vite |
| Build Electron | `build-exe.yml` en lancement manuel uniquement (`workflow_dispatch`) |

**Règle de travail** (remplace la protection de branche, voir `CONTRIBUTING.md`) :

1. `git push origin <branche>` puis `git push mirror <branche>` ;
2. attendre le run **vert** sur le miroir ;
3. ouvrir la PR sur le dépôt Epitech **avec le lien du run vert** dans la description ;
4. review et approbation par **l'autre membre** ;
5. merge, puis synchronisation du miroir : `git push mirror main`.

**Choix des gates :**

- **Prettier uniquement sur les fichiers modifiés** (`scripts/format-changed.mjs`) : reformater tout le projet
  aurait modifié 4 216 lignes et créé des conflits avec toutes les branches en cours. On applique la Scout Rule :
  chaque fichier touché par une PR devient propre.
- **Seuils de couverture avec la règle du cliquet** (`vite.config.js`) : un seuil global, plus des seuils renforcés
  sur les modules protégés (`gameUtils.js`, `services/`, `hooks/`). On ne baisse jamais un seuil ; on le remonte
  quand la couverture augmente (25/11 : 45/38/40/48 → 27/11 : 55/52/49/56 → 29/11 : 64/59/57/65).

## Alternatives envisagées

| Option | Pourquoi elle a été écartée |
| --- | --- |
| Attendre que l'école règle la facturation | Hors de notre contrôle, sans date : le projet aurait avancé sans aucun filet. |
| Hooks Git locaux (`pre-push`) | Contournables (`--no-verify`) et invisibles pour le reviewer : aucune preuve dans la PR. |
| Autre service de CI (GitLab CI, CircleCI…) | Demande un nouveau compte et un accès à l'organisation Epitech que nous n'avons pas. |
| Lancer les vérifications seulement en local | Aucune preuve partagée, dépend de la machine de chacun (ex. Node 20 contre Node 22). |

## Conséquences

**Positives**

- De vraies _quality gates_ dès le 23/11, sur chaque branche, avant chaque merge.
- Chaque PR contient une **preuve vérifiable** : le lien du run vert.
- Le workflow est identique sur les deux dépôts : rien à réécrire le jour où Actions fonctionne sur Epitech.

**Négatives (suivies dans DEBT-37)**

- Le résultat de la CI **n'apparaît pas** sur les PR Epitech (le job y est marqué « skipped ») : il faut ouvrir le lien.
- La règle repose sur la **discipline** : pousser sur les deux remotes, coller le lien, ne pas merger sans run vert.
- Le miroir appartient à un **compte personnel** : à transférer à l'équipe suivante lors de la passation.

## Comment revenir en arrière

Quand GitHub Actions sera débloqué sur l'organisation Epitech :

1. supprimer la ligne `if: github.repository == 'adelred78/codewash-ci'` dans `ci.yml` ;
2. activer la protection de `main` (PR obligatoire, 1 approbation, check « Lint, Format, Tests & Build » requis) ;
3. supprimer le remote `mirror` et archiver `adelred78/codewash-ci`.

## Liens

- PR #37 (CI sur le miroir), #45 (Prettier), #46 (seuils de couverture)
- `CONTRIBUTING.md`, `docs/DEBT.md` (DEBT-02, DEBT-24, DEBT-37)
