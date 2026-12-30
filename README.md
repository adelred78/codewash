# CodeWash

[![CI](https://github.com/adelred78/codewash/actions/workflows/ci.yml/badge.svg)](https://github.com/adelred78/codewash/actions/workflows/ci.yml)

**How two students took over a React game with no tests and a 1,492-line main file, and made it safe to change.** EPITECH Paris, two weeks in November 2026.

![Filling in the bug report form, the report arriving on the server, then the 255 tests of the project](docs/media/demo.gif)

> **What is in this repository.** The game was given to us by the school and contains images that belong to other people, so it is not published here. You will find how we worked, what we measured, and one feature that runs on its own: the bug report form.

## Before and after

| | 16 November | 29 November |
|---|---|---|
| Automated tests | 0 | **255** |
| Test coverage (statements) | 0% | **about 70%** |
| Main file, `App.jsx` | 1,492 lines | **882 lines** |
| Duplicated lines | 2.53% | **0.47%** |
| Lighthouse performance, mobile | 65 | **85** |

`App.jsx` first grew to 1,704 lines with the new features, before we split it. Not everything improved: the most complex function went from 107 to 110. All the numbers, and how to measure them again, are in [BASELINE.md](docs/metrics/BASELINE.md).

## How we worked

```mermaid
flowchart LR
  A[Measure] --> B[Write down the debt] --> C[Protect with tests] --> D[Change one thing] --> E[Review and CI]
  E --> D
```

1. **Measure first.** Size, complexity, duplication and coverage, before touching anything.
2. **Write down the debt.** 37 entries, each with its impact, its effort and its status: [DEBT.md](docs/DEBT.md).
3. **Protect.** Tests that freeze what the game does today, even when it is odd: [TESTING.md](docs/TESTING.md).
4. **Change in small steps.** One topic per pull request, and coverage thresholds that only go up.
5. **Explain the choices.** Four short decision records: [docs/adr](docs/adr).

Two decisions worth a look: [running the CI on a mirror repository](docs/adr/0003-ci-on-mirror-repository.md) when GitHub Actions was blocked on the school account, and [splitting `App.jsx`](docs/adr/0004-split-app-jsx.md), with [diagrams before and after](docs/architecture/UML.md).

## The bug report form

The game had a "Discovered a bug?" button that opened an empty window. It now opens a real form:

- a description, up to 3 screenshots, the saved game and the last 50 JavaScript errors;
- nothing is sent until the player clicks, and each attachment can be left out;
- the contact is a setting, not written in the code: a server address, or an email as a fallback;
- in English and French.

The form, the report and the error log are three separate parts, and everything they depend on can be replaced in a test. No test sends a real request.

| File | Role |
|---|---|
| [`BugReportModal.jsx`](src/components/modals/BugReportModal.jsx) | The form |
| [`bugReport.js`](src/services/bugReport.js) | Checks, builds and sends the report |
| [`errorLog.js`](src/services/errorLog.js) | Keeps the last errors |
| [`bug-report-server.mjs`](scripts/bug-report-server.mjs) | Small server to receive reports locally |

### Try it

You need Node.js 22.12 or later.

```bash
npm ci
cp .env.example .env.local
npm run server     # first terminal
npm run dev        # second terminal, then open http://localhost:5173
```

`npm run coverage` runs its 40 tests, which are part of the 255.

## Team

- **[Adel Redjemi](https://github.com/adelred78):** team lead, test setup and first characterization tests, CI and coverage thresholds, bug report form.
- **[Youssef Zouaoui](https://github.com/youssefzouaouii20-hub):** splitting `App.jsx`, performance, trivia game, translation, tests of those parts, most of the documentation.

The documents in `docs/` are in French.
