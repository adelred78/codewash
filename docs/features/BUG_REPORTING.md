# Bug Reporting (signalement de bug)

> Fonctionnalité 4/4 du projet CodeWash. Dette résolue : **DEBT-13** (la modale « Discovered a bug? » était vide).

## 1. Pour le joueur : comment signaler un bug

1. Ouvrir le menu du jeu et cliquer sur le bouton de signalement de bug.
2. Décrire ce qui s'est passé (au moins 10 caractères) : ce que tu faisais, ce que tu attendais, ce que tu as vu.
3. Facultatif : ajouter jusqu'à **3 captures d'écran** (images de moins de 2 Mo chacune).
4. Choisir ce qui est joint :
    - **Fichiers de jeu** : la sauvegarde (contenu du `localStorage`), pour reproduire le bug dans le même état ;
    - **Journal d'erreurs** : les 50 dernières erreurs JavaScript du jeu.
5. Cliquer sur **Envoyer le rapport**. Un numéro s'affiche (ex. `BUG-20261129-123456`) : c'est la référence à donner si on te pose des questions.

Rien n'est envoyé sans clic sur **Envoyer**, et les deux cases peuvent être décochées.

## 2. Pour l'équipe : configurer qui reçoit les rapports

Le contact n'est **pas codé en dur** : il est lu dans les variables d'environnement Vite (`src/config/bugReport.js`).

```bash
cp .env.example .env.local   # .env.local n'est pas versionné
```

| Variable                   | Rôle                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| `VITE_BUG_REPORT_ENDPOINT` | **Envoi complet** : le rapport (description, captures, fichiers de jeu, journal) est envoyé en `POST` JSON à cette adresse. |
| `VITE_BUG_REPORT_EMAIL`    | **Secours** si aucune adresse HTTP : ouvre la messagerie avec un résumé + les 5 dernières erreurs.  |

- Si les deux sont définies, l'envoi HTTP est utilisé.
- Si aucune n'est définie, la modale affiche « Le signalement n'est pas configuré » et le bouton d'envoi est désactivé.
- Les variables Vite sont lues **au build** : après une modification, relancer `npm run dev` ou `npm run build`.

## 3. Prouver que le rapport est bien reçu (démo locale)

Un petit serveur Node reçoit les rapports et les enregistre sur le disque :

```bash
# Terminal 1 : le serveur qui reçoit
npm run bugreport:server
# → Serveur de rapports de bug prêt : http://localhost:4545/bug-reports

# .env.local
VITE_BUG_REPORT_ENDPOINT=http://localhost:4545/bug-reports

# Terminal 2 : le jeu
npm run dev
```

Envoyer un rapport depuis le jeu : le terminal 1 affiche
`Rapport reçu : reports/bug-reports/BUG-….json | 1 capture(s), 2 fichier(s) de jeu, 0 erreur(s)`
et le fichier JSON complet est dans `reports/bug-reports/` (non versionné).

En production, remplacer l'adresse par celle du vrai service de l'équipe (même format : `POST` JSON, réponse `2xx`).

## 4. Format du rapport

```json
{
  "id": "BUG-20261129-123456",
  "createdAt": "2026-11-29T16:00:00.000Z",
  "description": "Le boss du niveau 3 ne perd jamais de PV",
  "environment": { "userAgent": "…", "language": "fr-FR", "url": "…", "viewport": "1280x720" },
  "screenshots": [{ "name": "boss.png", "type": "image/png", "size": 48213, "dataUrl": "data:image/png;base64,…" }],
  "gameFiles": { "<clé localStorage>": "<valeur>" },
  "errorLogs": [{ "at": "…", "source": "error", "message": "TypeError: …" }]
}
```

## 5. Architecture

| Fichier                                     | Rôle                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `src/components/modals/BugReportModal.jsx`  | Le formulaire (aucune logique d'envoi). Ses dépendances sont des props remplaçables en test. |
| `src/services/bugReport.js`                 | Validation, collecte des pièces jointes, construction et envoi du rapport.                 |
| `src/services/errorLog.js`                  | Journal des erreurs : écoute `error` et `unhandledrejection` dès le chargement du jeu.     |
| `src/config/bugReport.js`                   | Lecture du contact dans les variables d'environnement.                                     |
| `scripts/bug-report-server.mjs`             | Serveur local de réception, pour la démo et les tests manuels.                             |
| `src/i18n/locales/{en,fr}.json` → `bugReport` | Tous les textes (rien n'est écrit en dur dans le composant).                              |

`App.jsx` n'a pas été modifié : il ouvre déjà la modale avec `isOpen` et `onClose`.

## 6. Tests

- `src/services/__tests__/bugReport.send.test.js` : validation, collecte, construction, envoi HTTP avec un **faux `fetch`** (on relit le corps envoyé pour prouver que tout est transmis), erreur serveur, secours e-mail, absence de contact.
- `src/services/__tests__/errorLog.capture.test.js` : capture des erreurs et des promesses rejetées, limite de 50, installation unique.
- `src/config/__tests__/bugReport.config.test.js` : lecture des variables d'environnement.
- `src/components/modals/__tests__/BugReportModal.form.test.jsx` : parcours complet du joueur dans la modale.

Aucun test n'envoie de vraie requête réseau. Couverture des nouveaux fichiers : 100 % pour `services/` et `config/`, environ 98 % pour la modale.
