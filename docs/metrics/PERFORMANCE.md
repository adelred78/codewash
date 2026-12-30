# Journal de performance — Feature « Performance »

Ce document retrace chaque optimisation réalisée : le problème constaté, la correction choisie, pourquoi, et le gain mesuré. Il liste aussi ce qui n'a pas été fait et pourquoi.

## 1. Mesure de départ

### Méthode
- Build de production : `npm run build` puis `npm run preview` (http://localhost:4173).
- Lighthouse dans Microsoft Edge, mode **Mobile** (même mode pour la mesure finale).
- Onglet Network des DevTools avec « Disable cache » coché.
- Rapport complet : `lighthouse-before.html` (dans le dépôt d’origine).

### Résultats Lighthouse (avant)

| Indicateur | Valeur |
|---|---|
| Score Performance | 65 |
| First Contentful Paint | 2,3 s |
| Largest Contentful Paint | 17,3 s |
| Total Blocking Time | 190 ms |
| Cumulative Layout Shift | 0,123 |
| Speed Index | 2,3 s |
| Poids total de la page | 2 793 Kio |

### Problèmes relevés par Lighthouse
- **Police Google Fonts bloquante** : la feuille de style externe de VT323
  retardait le premier affichage d'environ 770 ms.
- **Images trop lourdes** : environ 1 139 Kio d'économies possibles
  (GIF et PNG non optimisés).
- **Thread principal chargé** : 4,0 s de travail, dont 1,18 s de style/mise en page.

### Network (avant, cache désactivé)

| Mesure | Valeur |
|---|---|
| Requêtes | 23 |
| Transféré | 2,9 Mo |
| Ressources | 3,2 Mo |
| DOMContentLoaded | 107 ms |
| Finish | 393 ms |



## 2. Police auto-hébergée (PR #40)

### Problème
La police VT323 était chargée depuis Google Fonts via un `@import` dans
`GlobalStyles.jsx`. Le navigateur devait contacter deux serveurs externes
(fonts.googleapis.com puis fonts.gstatic.com) avant d'afficher le texte :
Lighthouse mesurait environ **770 ms de blocage du rendu**.
De plus, le jeu est aussi distribué en application Electron : sans
connexion internet, la police ne se chargeait pas du tout.

### Correction
- Téléchargement de la police au format **woff2** (31 Ko), le format le plus
  compressé, dans `src/assets/fonts/VT323-Regular.woff2`.
- Ajout de sa licence (`OFL.txt`, SIL Open Font License, qui autorise
  la redistribution).
- Déclaration via `@font-face` dans `src/index.css`, avec
  `font-display: swap` : le texte s'affiche tout de suite avec une police
  de secours, puis VT323 la remplace dès qu'elle est prête.
- Suppression de l'`@import` Google Fonts dans `GlobalStyles.jsx`.

### Pourquoi ce choix
- Plus aucune requête externe : la police est servie avec le reste du build.
- Fonctionne hors ligne (important pour la version Electron).
- Aucune donnée envoyée à Google au chargement du jeu.

### Gain
- Suppression des ~770 ms de blocage du rendu signalés par Lighthouse.
- 2 requêtes externes en moins au démarrage.


## 3. Chargement différé des images (vignettes de thèmes)

### Problème
Le tiroir « Cosmétiques » (`CosmeticsDrawer.jsx`) est monté dès le démarrage,
même fermé. Toutes les vignettes de thèmes étaient donc téléchargées au
lancement du jeu (environ **105 Ko**), alors que le joueur ne les voit
qu'en ouvrant le tiroir.

### Première tentative (insuffisante)
Ajout de `loading="lazy"` sur les images, via le composant `SafeImage`
(valeur par défaut `lazy`, avec `decoding="async"`). Résultat mesuré :
les vignettes étaient **toujours chargées**. Chromium charge en avance
les images « lazy » situées à moins d'une certaine distance de l'écran,
et le tiroir fermé est placé juste à côté de la zone visible.

### Correction retenue
Dans `CosmeticsDrawer.jsx`, un état `hasOpened` passe à `true` à la
première ouverture du tiroir. Les vignettes ne sont rendues qu'à partir
de ce moment ; elles restent ensuite affichées (pas de rechargement à
chaque ouverture).
Le logo du jeu, visible immédiatement, garde `loading="eager"` pour ne
pas retarder l'affichage principal.

### Pourquoi ce choix
- `loading="lazy"` seul dépend de l'heuristique du navigateur : non fiable ici.
- Conditionner le rendu est simple (3 lignes) et ne change rien pour le
  joueur : les vignettes s'affichent dès l'ouverture du tiroir.

### Gain
- Environ 105 Ko et plusieurs requêtes en moins au démarrage
  (vérifié dans l'onglet Network : les vignettes n'apparaissent
  qu'à l'ouverture du tiroir).


## 4. Conversion d'images en WebP

### Problème
Lighthouse signalait environ 1 139 Kio d'économies possibles sur les images.
Plusieurs images chargées au démarrage étaient des PNG ou GIF animés lourds.

### Correction
Conversion avec **ffmpeg** (`libwebp` pour les images fixes,
`libwebp_anim` pour les GIF animés), puis mise à jour des chemins dans
`src/constants/gameData.jsx` (6 références).

| Image | Avant | Après | Gain |
|---|---|---|---|
| `themes/minecraft.png` → `.webp` | 385 Kio | 17 Kio | −96 % |
| `skills/cleaning_icon.gif` → `.webp` | 214 Kio | 101 Kio | −53 % |
| `items/chests/chest.gif` → `.webp` | 164 Kio | 49 Kio | −70 % |
| **Total** | **763 Kio** | **167 Kio** | **−78 %** |

### Pourquoi ce choix
- WebP gère la transparence et l'animation, comme PNG et GIF, avec une
  bien meilleure compression.
- Supporté par Chromium, donc par Electron et tous les navigateurs récents.
- Aucun changement de code : seule l'extension des chemins change.
- Rendu vérifié visuellement : identique à l'original.

### Ce qui n'a pas été converti
- `reading_icon.gif` (918 Kio) : la version WebP était **plus lourde**
  que le GIF, la conversion a donc été abandonnée.
- Les fichiers d'origine (`.png`, `.gif`) sont conservés pour l'instant.


## 5. Bilan intermédiaire (Network, cache désactivé)

Mesures prises sur le build de production, après les sections 2 à 4.

| Mesure | Avant | Après | Évolution |
|---|---|---|---|
| Requêtes | 23 | 20 | −3 |
| Transféré | 2,9 Mo | 2,2 Mo | −24 % |
| Ressources | 3,2 Mo | 2,5 Mo | −22 % |
| DOMContentLoaded | 107 ms | 69 ms | −36 % |
| Finish | 393 ms | 211 ms | −46 % |

## 6. Écran de chargement avec pourcentage (PR #41)

### Problème
Au démarrage, le jeu s'affichait avant que ses images soient prêtes : le fond,
le logo et les icônes de compétences apparaissaient les uns après les autres,
et la mise en page bougeait (CLS de 0,123 dans la mesure de départ).

### Correction
- `src/utils/preloadAssets.js` :
  - `getCriticalAssets(themeData, skillIcons)` liste les images visibles dès
    l'arrivée sur le menu : fond du thème sauvegardé, logo, 6 icônes de compétences ;
  - `preloadAssets(urls, onProgress)` les charge en parallèle, supprime les
    doublons et les valeurs vides, et signale l'avancement de 0 à 100 %.
    Une image introuvable ne bloque pas le jeu (avertissement en console).
- `src/components/ui/LoadingScreen.jsx` : barre de progression et texte
  « Chargement… X % », accessible (`role="progressbar"`, `aria-valuenow`).
- `src/App.jsx` : 15 lignes ajoutées, aucune supprimée. Le préchargement
  est lancé une seule fois au premier affichage ; tant qu'il n'est pas
  terminé, `App` affiche `LoadingScreen`.

### Pourquoi ce choix
- Le préchargement est fait dans `App`, qui connaît déjà le thème sauvegardé :
  aucune logique de lecture du `localStorage` n'est dupliquée.
- `preloadAssets` reçoit la fonction de chargement en paramètre : elle se
  teste sans vrai navigateur.
- Aucune durée minimale d'affichage n'a été ajoutée : l'écran ne reste que le
  temps réel du chargement.

### Tests
| Fichier de test | Ce qui est vérifié |
|---|---|
| `preloadAssets.progress.test.js` | progression 0 → 100 %, doublons, liste vide, image en erreur, `getCriticalAssets` |
| `preloadAssets.browser.test.js` | chargeur réel `loadImageInBrowser` (succès et erreur) |
| `LoadingScreen.render.test.jsx` | pourcentage affiché, arrondi, bornes 0-100 |
| `App.loading.test.jsx` | écran affiché pendant le chargement, puis le jeu |
| `SafeImage.loading.test.jsx` | `lazy` par défaut, `eager` pour le logo, image de secours |
| `CosmeticsDrawer.themes.test.jsx` | vignettes absentes tant que le tiroir n'a pas été ouvert |

Couverture : 100 % des lignes pour `preloadAssets.js`, `LoadingScreen.jsx`
et `SafeImage.jsx`. Couverture globale du projet : 45 % des lignes.

## 7. Mesure finale (Lighthouse, mode Mobile)

Même méthode que la mesure de départ (build de production, Edge, mode Mobile).
Rapport complet : `lighthouse-after.html` (dans le dépôt d’origine).

| Indicateur | Avant | Après | Évolution |
|---|---|---|---|
| **Score Performance** | 65 | **85** | +20 points |
| First Contentful Paint | 2,3 s | 2,2 s | stable |
| **Largest Contentful Paint** | 17,3 s | **2,7 s** | −84 % |
| Total Blocking Time | 190 ms | 190 ms | stable |
| **Cumulative Layout Shift** | 0,123 | **0** | plus aucun décalage |
| Speed Index | 2,3 s | 6,4 s | **dégradé** |

### Analyse
- **LCP divisé par 6** : WebP, police locale et vignettes non chargées au
  démarrage libèrent la bande passante pour les images réellement visibles.
- **CLS à 0** : la page ne bouge plus pendant le chargement (police locale
  et affichage du jeu une fois les images prêtes).
- **Speed Index dégradé : compromis assumé.** Cet indicateur mesure la vitesse
  à laquelle la page se remplit visuellement. Avec l'écran de chargement, le
  jeu apparaît d'un seul bloc quand les images critiques sont prêtes, au lieu
  de se remplir progressivement en bougeant. Nous avons privilégié un
  affichage stable (CLS 0) à un affichage progressif.
- TBT inchangé : le temps de calcul JavaScript n'a pas été optimisé dans ce lot.

Mesure complémentaire (panneau Performance de DevTools, « Live metrics ») :
LCP 0,52 s, CLS 0, INP 72 ms.

## 8. Fluidité du menu (animations des tiroirs fermés)

### Méthode de mesure
Onglet Performance de DevTools (Edge), build de production, fenêtre InPrivate,
**CPU ralenti 4×** (machine d'école modeste), **10 s sur le menu sans interaction**.
Valeurs ramenées à 10 s pour comparer.

### Constat
Même au repos, le menu occupait le thread principal **82 %** du temps,
dont l'essentiel en *Recalculate style*, *Pre-paint* et *Layerize* :
le coût venait de l'affichage, pas du JavaScript (≈ 14 ms de Scripting).

### Fausse piste (mesurée puis abandonnée)
Hypothèse : le flou `blur(1px)` des cartes de côté du carrousel, recalculé
à chaque image des GIF animés. Retiré puis mesuré : **aucun gain**
(Rendering 5 446 → 5 620 ms). Le changement a été annulé pour garder
le visuel d'origine.

### Vraie cause
Liste des animations en cours obtenue avec `document.getAnimations()` :
**34 animations** tournaient au repos, dont **13 aperçus de bordures du tiroir
Cosmétiques** et le bandeau défilant du tiroir Menu. Ces tiroirs sont fermés,
mais seulement poussés hors de l'écran : ils restent montés et leurs animations
(`box-shadow`, `filter`) forcent un recalcul des styles à chaque image.
Ce sont aussi les 13 « animations non composées » signalées par Lighthouse.

### Correction
- `GlobalStyles.jsx` : règle `.drawer-closed, .drawer-closed * { animation-play-state: paused !important; }`.
- `CosmeticsDrawer.jsx`, `MenuDrawer.jsx`, `SettingsDrawer.jsx` : classe
  `drawer-closed` ajoutée quand le tiroir est fermé.

Les animations reprennent dès l'ouverture du tiroir : le joueur ne perd rien.

### Résultat (10 s au repos, CPU 4×)

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| Rendering | 5 109 ms | 2 966 ms | **−42 %** |
| Painting | 1 311 ms | 1 194 ms | −9 % |
| System | 1 665 ms | 1 327 ms | −20 % |
| Thread principal occupé | 82 % | **56 %** | **−26 points** |
| Animations en cours | 34 | **17** | −50 % |

### Tests
- `App.drawers.test.jsx` : les 3 tiroirs fermés portent `drawer-closed`,
  et la règle CSS est bien déclarée.
- `CosmeticsDrawer.themes.test.jsx` : classe présente fermé, absente ouvert.
- jsdom n'exécute pas les animations CSS : l'effet réel est prouvé par la
  mesure DevTools ci-dessus.

## 9. Ce qui reste / n'a pas été fait

- `reading_icon.gif` (918 Kio) : WebP plus lourd, laissé en GIF. C'est
  maintenant l'image qui ralentit le plus l'écran de chargement.
  Piste : la redimensionner (elle est affichée bien plus petite que sa taille
  réelle) plutôt que changer de format.
- Ne précharger que le fond et le logo, et laisser les icônes de compétences
  se charger ensuite : améliorerait le Speed Index.
- `phantom.gif` (744 Kio) et `guardian.gif` : monstres tirés au hasard,
  chargés seulement quand ils apparaissent. Non prioritaires.
- Total Blocking Time (190 ms) : `App.jsx` (plus de 1 500 lignes) fait beaucoup
  de travail au démarrage ; à traiter avec le découpage de ce fichier.
- Les 4 auras de monstres visibles (`aura-lava-cycle`, `aura-gradient-cycle`)
  animent encore `box-shadow`. Piste : les réécrire en `opacity` / `transform`
  sur un pseudo-élément, pour qu'elles soient gérées par la carte graphique.
- Accessibility (74) et SEO (75) mesurés par Lighthouse : hors périmètre de
  cette feature.
