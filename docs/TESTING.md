# Tests — Level Up RPG

Ce document explique comment les tests sont organisés, comment les lancer, et ce que vérifie **chaque fichier de tests**.

État : **37 fichiers, 255 tests**, tous verts (29/11/2026, version rendue).

## 1. Lancer les tests

| Commande | Effet |
|---|---|
| `npm test` | lance tous les tests une fois (`vitest run`) |
| `npm run test:watch` | relance les tests à chaque sauvegarde de fichier |
| `npm run coverage` | tests + rapport de couverture (`coverage/index.html`) |
| `npx vitest run src/services` | lance seulement les tests d'un dossier |
| `npx vitest run -t "homophone"` | lance seulement les tests dont le nom contient un mot |

La CI (`.github/workflows/ci.yml`, sur le dépôt miroir `adelred78/codewash-ci`) lance dans l'ordre : `npm run lint`, `npm run format:check`, `npm run coverage` puis `npm run build`. Une PR ne se merge que si tout est vert.

## 2. Outils

| Outil | Rôle |
|---|---|
| **Vitest** | lanceur de tests (configuré dans `vite.config.js`, section `test`) |
| **jsdom** | faux navigateur : `document`, `window`, `localStorage` sans ouvrir Chrome |
| **Testing Library** (`@testing-library/react`) | affiche un composant (`render`) ou un hook (`renderHook`) et interagit comme un joueur (`fireEvent`, `screen.getByRole`) |
| **jest-dom** | vérifications lisibles : `toBeInTheDocument()`, `toHaveStyle()` |

`src/test/setup.js` est exécuté avant chaque fichier de tests : il charge jest-dom, la configuration de traduction (anglais par défaut) et vide la page après chaque test (`cleanup()`).

## 3. Conventions

- Les tests sont dans un dossier `__tests__/` (deux tirets bas de chaque côté) à côté du code testé.
- Nom de fichier : `<Module>.<sujet>.test.js(x)`, par exemple `storage.save.test.js`.
- Noms des tests en français, sous forme de phrase : « ignore une donnée corrompue sans planter ».
- Structure **Arrange / Act / Assert** : on prépare, on agit, on vérifie (séparés par une ligne vide).
- Un test ne dépend jamais d'un autre ni de l'ordre d'exécution.

## 4. Techniques utilisées

| Technique | Pourquoi | Exemple |
|---|---|---|
| **Test de caractérisation** | figer le comportement actuel avant de modifier du code ancien | `App.save.test.jsx` |
| **Injection de dépendance** | passer le stockage, `fetch` ou la configuration en paramètre pour les remplacer en test | `storage.js`, `triviaApi.js`, `bugReport.js` |
| **Faux objets (fakes)** | un faux `localStorage` en mémoire, un faux micro | `memoryStorage`, `FakeRecognition` |
| `vi.mock` | remplacer un module entier (les sons, `PixelHeart`) | `useCarousel.navigation.test.js` |
| `vi.stubGlobal` | remplacer une API du navigateur (`webkitSpeechRecognition`, `Image`) | `useVoiceRecognition.mic.test.js` |
| `vi.spyOn(console, 'warn')` | vérifier qu'un avertissement est émis sans polluer la sortie | `storage.save.test.js` |
| `vi.useFakeTimers` | avancer le temps sans attendre (délais, redémarrages) | `useVoiceRecognition.mic.test.js` |
| `Math.random` fixé | rendre un tirage au sort prévisible | `gameUtils.random.test.js` |

## 5. Ce que vérifie chaque fichier

### Application (caractérisation) — `src/__tests__/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `App.save.test.jsx` | 4 | reprend les niveaux d'une sauvegarde existante ; démarre au niveau 1 sans sauvegarde ; ne plante pas avec une sauvegarde corrompue ; une ancienne sauvegarde sans Trivia se charge (Trivia au niveau 1). **C'est le filet de sécurité du refactoring d'App.jsx.** |
| `App.loading.test.jsx` | 3 | progression affichée pendant le préchargement ; fond du thème et icônes préchargés ; le jeu s'affiche à la fin |
| `App.drawers.test.jsx` | 2 | les animations des 3 tiroirs fermés sont en pause ; la règle CSS correspondante existe |

### Sauvegarde — `src/services/`, `src/utils/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `storage.save.test.js` | 13 | profil actif (1 par défaut, valeur invalide ignorée) ; noms et statuts parent par défaut ; JSON corrompu ou valeur qui n'est pas un objet ignorés (DEBT-28) ; écrire puis relire un profil ; ancienne clé `heroSkills_v23` pour le profil 1 seulement ; bordures par défaut et par profil ; réinitialisation d'un profil sans toucher aux autres ; stockage indisponible : rien ne plante ; `localStorage` utilisé par défaut |
| `profileData.load.test.js` | 12 | nouveau joueur au niveau 1 ; fusion d'une vieille sauvegarde (progression gardée, valeurs invalides réparées, monstres / auras / boss / PV recréés) ; formats avec et sans `{ skills }` ; thème `minecraft` par défaut ; statistiques complétées ; résumé d'un profil (en cours, sauvegardé, vide) |

### Règles du jeu — `src/utils/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `gameUtils.encounter.test.js` | 4 | monstre normal, miniboss au niveau 10, boss au niveau 20, le cycle recommence après 20 |
| `gameUtils.progression.test.js` | 13 | multiplicateur de difficulté ; dégâts (12 en difficulté 1) ; PV du monstre = 5 coups ; difficulté attendue +1 tous les 20 niveaux, max 7 ; récompense d'XP (pleine, pénalisée en dessous, sans pénalité au-dessus) ; XP pour monter de niveau |
| `gameUtils.random.test.js` | 16 | tirage des monstres (hasard fixé) et exclusion du précédent ; monstre affiché par compétence ; mots de lecture par difficulté ; calculs par difficulté (addition → PEMDAS → « nightmare »), réponse toujours juste sur 100 tirages ; mots à épeler avec image ; recherche de mot par longueur |
| `challenges.generate.test.js` | 6 | question de chaque carte : calcul (et calcul « cauchemar » en difficulté 7), lecture (question = réponse), mot à épeler en majuscules avec image, questions fixes de Patterns / Trivia / Memory, tâche manuelle par défaut |
| `unlocks.compute.test.js` | 6 | bordures : rien au départ, paliers 1 / 2 / 8 → Wood / Stone / Obsidian sans doublon, paliers invalides ignorés, Star au niveau 180 (pas 179) ; succès : aucun au départ, `speed_demon` et `perfectionist` quand leur condition est remplie |
| `skillCardDisplay.render.test.js` | 12 | couleur et bordure selon le palier de niveau ; bordure cosmétique de la carte du centre (pleine, sélecteur, animée) ; image du monstre (ferme pour Memory, boss, monstre du thème, Zombie si le nom est inconnu) ; couleur des boutons tirée du dégradé ; messages du micro traduits (navigateur sans micro, micro refusé) et mot reconnu affiché tel quel |
| `patternTempo.tempo.test.js` | 4 | `clamp` et `lerp` ; rythme du jeu Patterns lent en difficulté 1 puis de plus en plus rapide ; toujours au plus rapide en difficulté 7, avec une pause minimale de 100 ms ; une note par couleur d'axolotl |
| `combat.rules.test.js` | 10 | aura affichée (aucune pour Memory / Cleaning, boss au niveau 20, miniboss au niveau 10, sinon celle de la compétence) ; statistiques après une victoire (monstres uniques sans doublon, boss et minibosses à part, objet reçu non modifié) ; monstres renouvelés seulement pour la bonne compétence, nouveau boss / miniboss après en avoir battu un |

### Signalement de bug — `src/services/`, `src/config/`, `src/components/modals/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `services/__tests__/bugReport.send.test.js` | 16 | description trop courte refusée ; nombre, type et taille des captures vérifiés ; sauvegarde du `localStorage` jointe comme fichiers de jeu (objet vide sans stockage) ; capture lue en data URL, erreur de lecture signalée ; environnement du joueur décrit ; identifiant de rapport lisible et daté ; rapport complet assemblé ; envoi en POST JSON avec un **faux `fetch`** (aucun vrai réseau), échec du serveur signalé, `fetch` du navigateur par défaut ; secours par e-mail avec résumé et dernières erreurs ; refus sans contact configuré |
| `services/__tests__/errorLog.capture.test.js` | 8 | erreurs enregistrées avec leur date ; seules les dernières sont gardées ; copie renvoyée (le rapport ne modifie pas le journal) ; vidage ; capture des erreurs JavaScript et des promesses rejetées ; installation unique sur une cible valide ; arrêt après `uninstall` ; le journal partagé écoute déjà la fenêtre |
| `config/__tests__/bugReport.config.test.js` | 4 | contact lu dans les variables d'environnement (rien de codé en dur) ; non configuré sans variable ; un e-mail suffit ; variables de Vite utilisées par défaut |
| `components/modals/__tests__/BugReportModal.form.test.jsx` | 12 | rien quand la fenêtre est fermée ; formulaire avec le nombre d'erreurs du journal ; envoi bloqué si la description est trop courte ; rapport complet envoyé et numéro affiché ; ni sauvegarde ni journal si le joueur décoche ; captures jointes ; fichier qui n'est pas une image refusé ; erreur d'envoi affichée sans fermer ; messagerie ouverte si seul un e-mail est configuré ; envoi désactivé sans contact ; remise à zéro à la fermeture ; fermeture après un envoi réussi |

### Hooks — `src/hooks/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `useVoiceRecognition.mic.test.js` | 12 | avec un faux micro : une seule reconnaissance en anglais ; « Listening... » ; arrêt → « Mic Off » ; bouton micro allume / éteint ; navigateur sans API → « Mic not available » ; « see. » reconnu comme SEE ; homophone SEA accepté ; mauvais mot = erreur, son trop court ignoré ; voix ignorée hors lecture ; micro refusé ; redémarrage automatique en combat de lecture |
| `useCarousel.navigation.test.js` | 8 | 7 cartes de −3 à +3, en boucle ; flèches + bon son ; glisser de 100 px change de carte, 50 px ne change rien ; clic sur une carte voisine ; tout est bloqué pendant un combat |
| `useFullscreen.toggle.test.js` | 4 | entrer et sortir du plein écran ; suivre la touche Échap ; pas de plantage si le navigateur refuse |
| `usePreloadAssets.progress.test.js` | 3 | progression puis fin du chargement ; préchargement une seule fois ; progression ignorée après fermeture |

### Préchargement des images — `src/utils/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `preloadAssets.progress.test.js` | 6 | progression de 0 à 100 % ; chaque image chargée une fois ; liste vide = 100 % ; continue si une image échoue ; images critiques du thème ; thème absent sans plantage |
| `preloadAssets.browser.test.js` | 2 | une image chargée ou introuvable termine le chargement (avec un avertissement) |

### Composants — `src/components/`

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `hud/__tests__/hud.render.test.jsx` | 5 | bouton des coins (icône, style, clic) ; fond qui ferme au clic ; 10 cœurs dont autant de pleins que de PV ; bandeau de récompense traduit ; écrans « YOU DIED » et « LEVEL RESTORED! » |
| `skills/__tests__/SkillCarousel.render.test.jsx` | 6 | position des cartes en arc (centre net et agrandi, symétrie, opacités) ; 7 cartes rendues ; clic avec l'écart au centre ; glisser souris et doigt ; flèches trouvées par leur nom |
| `skills/__tests__/SkillCard.trivia.test.jsx` | 4 | Trivia est la 7e compétence ; difficulté transmise ; bonne réponse = coup réussi ; mauvaise réponse = `WRONG` |
| `skills/__tests__/SkillCard.i18n.test.jsx` | 3 | textes en anglais, en français, nom imposé par un thème gardé |
| `drawers/__tests__/drawers.i18n.test.jsx` | 3 | tiroirs Réglages, Cosmétiques et Succès traduits |
| `drawers/__tests__/CosmeticsDrawer.themes.test.jsx` | 5 | vignettes chargées seulement à l'ouverture et gardées ensuite ; classe `drawer-closed` ajoutée / retirée |
| `modals/__tests__/modals.i18n.test.jsx` | 5 | mot à taper SUPPRIMER / DELETE selon la langue ; réponse DISQUETTE au contrôle parental ; écran de chargement et Trivia traduits |
| `ui/__tests__/LanguageSelector.choose.test.jsx` | 5 | liste des langues, langue actuelle indiquée, changement mémorisé, libellé traduit, fermeture au deuxième clic |
| `ui/__tests__/AchievementToast.i18n.test.jsx` | 4 | succès en anglais, en français, nom de palier traduit, rien pour un succès inconnu |
| `ui/__tests__/LoadingScreen.render.test.jsx` | 4 | pourcentage et barre ; valeur arrondie ; bornée entre 0 et 100 ; 0 % par défaut |
| `ui/__tests__/SafeImage.loading.test.jsx` | 3 | chargement différé par défaut ; immédiat pour le logo ; bloc de remplacement si l'image échoue |

### Trivia et traduction

| Fichier | Tests | Ce qui est vérifié |
|---|---|---|
| `services/__tests__/triviaApi.fetch.test.js` | 10 | conversion des difficultés ; mélange sans modifier l'original ; décodage et 4 choix ; bonne adresse d'API ; erreurs réseau, HTTP, limite de l'API (code 5 et HTTP 429), aucune question ; `fetch` du navigateur par défaut |
| `games/trivia/__tests__/TriviaGame.play.test.jsx` | 9 | chargement puis question et 4 réponses ; bonne et mauvaise réponse ; double clic ignoré ; nouvelles questions après la dernière ; messages d'erreur et bouton Retry ; réessai automatique après la limite de l'API ; licence CC BY-SA citée |
| `i18n/__tests__/i18n.config.test.js` | 9 | langues découvertes automatiquement ; langue sauvegardée reprise ; retour à l'anglais (rien de sauvegardé, langue inconnue, stockage indisponible) ; changement mémorisé ; **complétude** : le français a exactement les mêmes clés que l'anglais et aucun texte vide |

## 6. Ajouter un test

1. Créer le fichier dans le dossier `__tests__/` à côté du code : `src/utils/__tests__/monModule.sujet.test.js`.
2. Écrire le test :

   ```js
   import { describe, it, expect } from 'vitest';
   import { maFonction } from '../monModule';

   describe('maFonction', () => {
       it('fait ce qu’on attend dans le cas normal', () => {
           const resultat = maFonction(2);

           expect(resultat).toBe(4);
       });
   });
   ```

3. Pour un composant : `render(<MonComposant />)` puis `screen.getByRole(...)` / `fireEvent.click(...)`. Pour un hook : `renderHook(() => useMonHook())` et `act(() => ...)`.
4. Lancer `npm test`, puis `npm run lint` et `npm run format:changed`.

**Avant de modifier du code existant sans tests**, écrire d'abord un test de caractérisation qui décrit le comportement actuel, puis modifier le code : le test doit rester vert.
