# Diagrammes de classes UML — App.jsx avant et après le refactoring

Chaque fichier (module) est représenté comme une classe : ses fonctions sont ses méthodes,
et une flèche `A --> B` veut dire « A appelle des fonctions de B ».
Contexte et choix : [ADR 0004](../adr/0004-split-app-jsx.md). Images : [`images/`](images/).

## Avant

![Avant](images/uml-avant.png)

```mermaid
---
title: AVANT — App.jsx (1 704 lignes) fait tout lui-même
---
classDiagram
    direction TB

    class App {
        <<component — 1 704 lignes>>
        -28 useState / useRef
        %% sauvegarde
        -getStorageKey(profileId)
        -loadSkills(profileId)
        -loadTheme(profileId)
        -loadStats(profileId)
        -getProfileStats(id, liveSkills)
        -handleReset()
        %% combat
        +handleSuccessHit(skillId, isWrong)
        -generateChallenge(type, diff)
        -getAuraForSkill(skillConfig, userSkill)
        -checkAchievements(old, new)
        +startBattle(id)
        +endBattle()
        %% micro
        -startVoiceListener(targetId)
        -stopVoiceRecognition()
        -toggleMicListener(targetId)
        %% carrousel
        -getVisibleItems()
        -handleDragStart(x)
        -handleDragMove(x)
        -handleDragEnd()
        -handleCardClick(offset)
        %% écran
        -toggleFullscreen()
        -startBGM()
        +render() ≈ 410 lignes de JSX
    }

    class localStorage {
        <<navigateur>>
        +getItem(key)
        +setItem(key, value)
        +removeItem(key)
    }
    class WebSpeechAPI {
        <<navigateur>>
        +webkitSpeechRecognition
        +start() / stop()
        +onresult / onend / onerror
    }
    class Document {
        <<navigateur>>
        +requestFullscreen()
        +exitFullscreen()
    }

    class gameUtils {
        <<utils>>
        +getRandomMob() +getRandomFriendlyMob()
        +getRandomMiniboss() +getRandomBoss()
        +getMobForSkill() +getEncounterType()
        +generateMathProblem() +getReadingWord()
        +getWordForDifficulty()
        +calculateDamage() +calculateMobHealth()
        +calculateXPReward() +calculateXPToLevel()
    }
    class soundManager {
        <<utils>>
        +getBGMManager() +setSfxVolume()
        +playClick() +playFail() +playDeath()
        +playLevelUp() +playNotification()
        +playMobHurt() +playMobDeath()
        +playActionCardLeft/Right() ...
    }
    class achievementUtils {
        <<utils>>
        +getDefaultStats()
        +isAchievementUnlocked()
        +getNewlyUnlockedAchievements()
        +getNewTierAchievements()
        +addUniqueToArray()
    }
    class mobDisplayUtils {
        <<utils>>
        +getRandomAura()
    }
    class preloadAssets {
        <<utils>>
        +preloadAssets(urls, onProgress)
        +getCriticalAssets(theme)
    }
    class gameData {
        <<constants>>
        SKILL_DATA, THEME_CONFIG, BASE_ASSETS
        HOMOPHONES, DIFFICULTY_CONTENT ...
    }
    class Composants {
        <<13 composants importés>>
        SkillCard, PhantomEvent
        SettingsDrawer, CosmeticsDrawer, MenuDrawer
        ResetModal, BugReportModal
        LoadingScreen, LanguageSelector, AchievementToast
        GlobalStyles, SafeImage, PixelHeart
    }

    App --> localStorage : 28 appels directs, JSON.parse sans try-catch
    App --> WebSpeechAPI : new webkitSpeechRecognition()
    App --> Document : plein écran
    App --> gameUtils : 13 fonctions
    App --> soundManager : 13 fonctions
    App --> achievementUtils : 5 fonctions
    App --> mobDisplayUtils
    App --> preloadAssets
    App --> gameData
    App --> Composants : affiche (props)
```

## Après

![Après](images/uml-apres.png)

```mermaid
---
title: APRÈS — App.jsx (882 lignes) délègue à des modules testés
---
classDiagram
    direction TB

    class App {
        <<component — 882 lignes>>
        -état de la partie (skills, stats, theme, combat)
        +handleSuccessHit(skillId, isWrong)
        +startBattle(id)
        +endBattle()
        -checkAchievements(old, new)
        -openPanel(panel)
        -closePanel(setOpen)
        -handleReset()
        +render() → composants
    }

    class storage {
        <<service — nouveau>>
        +loadCurrentProfile()
        +loadProfileNames()
        +loadParentStatus()
        +loadProfileSave(id)
        +saveProfile(id, data)
        +saveSettings(settings)
        +loadBorder(id) +saveBorder(id, border)
        +resetProfile(id)
        -readJson() try/catch
    }
    class profileData {
        <<utils — nouveau>>
        +createDefaultSkills()
        +mergeSavedSkills(initial, data)
        +loadSkills(id) +loadTheme(id) +loadStats(id)
        +getProfileStats(id, liveSkills, theme)
    }
    class combat {
        <<utils — nouveau>>
        +getAuraForSkill(config, skill)
        +recordMobDefeat(stats, type, skill)
        +rerollMobsAfterDefeat(id, skill, type)
    }
    class challenges {
        <<utils — nouveau>>
        +generateChallenge(type, diff)
    }
    class unlocks {
        <<utils — nouveau>>
        +getUnlockedBorders(skills)
        +getUnlockedAchievementIds(stats, skills)
    }
    class useVoiceRecognition {
        <<hook — nouveau>>
        +isListening +spokenText
        +startVoiceListener(id)
        +stopVoiceRecognition()
        +toggleMicListener(id)
    }
    class useCarousel {
        <<hook — nouveau>>
        +visibleItems +isDragging
        +goPrev() +goNext()
        +handleDragStart/Move/End()
        +handleCardClick(offset)
        +getCardLayout(offset)
    }
    class useFullscreen {
        <<hook — nouveau>>
        +isFullscreen
        +toggleFullscreen()
    }
    class usePreloadAssets {
        <<hook — nouveau>>
        +isLoading +loadProgress
    }
    class HUD {
        <<7 composants — nouveaux>>
        HudButton, Backdrop, PlayerHealth
        LootToast, DeathOverlay, LevelRestoredOverlay
        SkillCarousel(renderCard), CarouselChevron
    }

    class localStorage {
        <<navigateur>>
    }
    class WebSpeechAPI {
        <<navigateur>>
    }
    class Existants {
        <<inchangés>>
        gameUtils (7 fonctions utilisées)
        soundManager, achievementUtils, gameData
        SkillCard, tiroirs, modales, PhantomEvent...
    }

    App --> storage : charge / sauvegarde
    App --> profileData
    App --> combat : handleSuccessHit
    App --> challenges
    App --> unlocks : useMemo
    App --> useVoiceRecognition : onAnswer (callback)
    App --> useCarousel : locked
    App --> useFullscreen
    App --> usePreloadAssets
    App --> HUD : props
    App --> Existants

    profileData --> storage : loadProfileSave
    storage --> localStorage : seul accès, protégé
    useVoiceRecognition --> WebSpeechAPI
    combat --> Existants : gameUtils
    challenges --> Existants : gameUtils
```

## Ce qui a changé

| | Avant | Après |
|---|---|---|
| Lignes d'`App.jsx` | 1 704 | 882 |
| Méthodes internes d'`App` | ≈ 30 (sauvegarde, combat, micro, carrousel, écran) | 8 (combat et coordination) |
| Accès à `localStorage` | 28 appels directs depuis `App`, `JSON.parse` sans protection | 0 dans `App` ; un seul module, `storage.js`, protégé par `try/catch` |
| Micro (Web Speech API) | dans `App` | hook `useVoiceRecognition`, qui prévient `App` par le callback `onAnswer` |
| Fonctions de `gameUtils` appelées par `App` | 13 | 7 (les autres sont appelées par `combat.js` et `challenges.js`) |
| Nouveaux modules | — | 1 service, 4 utils, 4 hooks, 7 composants, tous testés |
| Tests | 114 | 199 |
