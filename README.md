# Oracle Practice

A governance and knowledge hub for an Oracle Fusion practice: every project and its health, module setups,
process flows, UAT and RAID, plus a knowledge base that surfaces itself when a risk or a failing script needs it.

It is an **Oracle Visual Builder app** (`webApps/practice`) built on **Build.Rite's framework**
([javeedin/vbsbuild.rite](https://github.com/javeedin/vbsbuild.rite)). It uses the same shell, tab model, menu,
search box, colour themes, design system, chain conventions, local server and test style, carrying Oracle Practice's
own product. The first single-file prototype is kept in `prototype/index.html`.

## What it does

| Menu | Screens |
|---|---|
| **Practice** | **Dashboard** (the first screen, pinned): four figures, each opening what it summarises; every project by delivery health with its **health signal**; and **Needs attention**, the open risks and issues across the practice, each with the **lesson** from the knowledge base that bears on it. **Projects**: every engagement as a card, filtered by health, by *signals differ*, or by words. |
| **Delivery** | **Setup tracker**: setup progress for every project, plus a **module heat map** of how far each module is set up across the practice, weakest first. **UAT tracker**: pass rate by project, and every failing or blocked script with its lesson. |
| **Knowledge** | **Knowledge base**: how-tos, concepts, decisions, known issues and SQL, filtered by category and words. |
| *Records* | **A project** opens in a tab of its own, with **Overview** (figures, scope and modules, the milestone rail, the health signal, the lessons that may help), **Setups**, **Flows**, **UAT** and **RAID**. **An article** opens in a tab of its own, beside where the practice has hit its subject, the projects it applies to, and related articles. |

Search everything with **Ctrl K**: the screens, plus every project, setup task, flow, UAT script and article. A
setup task opens its project on Setups, and a script opens it on UAT.

### Beyond the prototype

- **Health signal.** Every project's own figures produce a RAG of their own: open high and medium risks, overdue
  RAID items, blocked setups, UAT pass rate, and how close go-live is. That RAG sits beside the declared one, with
  the reasons. A project declared *watch* whose signals say *at risk* is the one to look at first (*Signals differ*
  on Projects).
- **Lessons that find you.** Open risks, issues and failing scripts are matched against the knowledge base, using
  their words and module. The articles that bear on them are offered right where the problem shows: Needs
  attention, the project's Overview, its UAT and RAID rows, and the UAT tracker. An article shows the reverse view:
  where the practice is hitting its subject now. When nothing matches, no lesson is shown, and that gap is worth
  writing up.
- **Change it in place.** On a project's Setups, UAT and RAID, a status is a select box: mark a task done, a script
  passed, a risk closed. The change is kept on this computer (the top bar shows how many). **Every open tab follows
  at once**: the dashboard, the trackers, the signals and the menu. Your menu's **Reset** puts the shipped portfolio
  back.
- **Tabs, not pages** (from Build.Rite). Every screen and record keeps its page alive in a tab, so filters,
  scroll position and the section a project is open on survive switching. Tabs are kept for next time, and up to
  twelve stay open. `?open=kb` or `?open=project&id=gulf-scm` opens one directly.

## Start

You need Node.js 20 or later.

```bash
npm install
```

```bash
npm run serve
```

`serve` builds the app with Oracle's Visual Builder build tool (`grunt vb-process-local`, the same 2701 tool
Build.Rite uses), then serves it at `http://localhost:8890` (set `PRACTICE_PORT` to change it). After that,
`npm start` serves the last build without rebuilding. You appear by your git name (`git config user.name`), or by
`PRACTICE_USER` / `PRACTICE_EMAIL`.

To run it in **Visual Builder Studio**, push this repository to a VB Studio project's Git repository and open it in
a workspace. It is a standard VB project: `visual-application.json`, `webApps/practice`, `services/`, `settings/`.

## What it inherits from Build.Rite

| From Build.Rite | Here |
|---|---|
| The shell: top bar, collapsible menu, tab strip with `oj-vb-switcher`, profile panel, toast | `pages/shell-page.*` and its chains |
| The tab model and the line between tabs | `resources/js/tabs.js`, `shellTabs.js`, `shellBus.js` (as there, re-keyed) |
| The menu, records and search conventions | `resources/js/nav.js` (Oracle Practice's screens) |
| Colour themes and menu modes | `resources/js/theme.js`, with **Practice navy** added as the default |
| The design system: tokens, shell, page head band, cards, buttons, chips, KPIs, grid | `resources/css/next.css` and `next-search.css`, copied as they are (keep them in step with Build.Rite) |
| Page conventions: `$variables` / `$functions` / `$listeners`, `data-act` → `actChain`, `loadChain`, `setChain`, clients that resolve `{ ok, body }` and never throw | every page under `flows/practice` |
| The local server's VB jobs (`/_currentuser`, app-flow placeholders, catalog, path routing) | `server/devserver.js` (lean: no backends yet) |
| The build preflight, the dependency-free test harness, Playwright e2e | `tools/check-tools.js`, `tests/` |

## Layout

| Path | What |
|---|---|
| `webApps/practice/` | the Visual Builder app: `app-flow.*`, `pages/shell-page*`, `flows/practice` (dashboard, projects, project, setups, uat, kb, article), `resources/js`, `resources/css`, `resources/data/practice.json` (the sample portfolio) |
| `webApps/practice/resources/js/practiceModel.js` | everything the screens show, worked out from the portfolio: figures, health signal, lessons, attention, trackers, search, status changes. Pure and tested in Node |
| `webApps/practice/resources/js/practiceStore.js` | the portfolio for every screen: the shipped one plus the changes kept on this computer, with every tab told when something changes |
| `server/devserver.js` | the local server |
| `tests/` | dependency-free `node` suites (`npm test`) and browser suites in `tests/e2e` (Playwright) |
| `prototype/index.html` | the first single-file prototype, kept for reference |

## Tests

```bash
npm test
```

```bash
npm run build
```

```bash
npm run test:e2e
```

The unit suites need only Node. They cover the menu, the tabs, the model on the shipped portfolio, the store,
the local server, the colours, and the app's wiring. The wiring suite checks every chain a listener names, every
`$variables` / `$functions` / `$listeners` the markup uses, every `data-act` a button sends, and that every page
module copes with no data yet. The e2e suites drive the built app in Chromium at desktop and phone width.

## Status

The data is illustrative sample data, not a real portfolio. Status changes are kept per browser. Next steps:
- Give the portfolio a service connection, so changes are shared by the team (with sign-in).
- Link the Setups checklist, Process Flows and the FDD library to Build.Rite's own screens.
- Let the knowledge base be written in the app.
