# Osorio Explorer

A web app for browsing the Osorio Consulting Group snapshot: its people, reporting lines, departments, client engagements, workstreams, systems and statements of work. Every name links to its own page, so you can follow a client agreement down to the people and systems doing the work.

The pages are plain HTML with one stylesheet (`src/styles.css`): a warm off-white theme with near-white cards and one blue accent. On wide screens a sticky sidebar holds the menu, the search box and an "On this page" list that marks the section you are reading; on narrow screens the menu becomes a top bar. Press `/` anywhere to jump to search.

## Run it

Node.js 22.22 or newer.

```sh
cd apps/explorer
npm install
npm run dev        # http://localhost:5173
npm test           # data checks, plus a render of every page for every record
npm run build      # static site in dist/
```

## Pages

| URL | Shows |
|---|---|
| `#/` | The firm at a glance, its engagements and departments |
| `#/people` | Directory of everyone, filterable by department, office and status (filters are in the URL) |
| `#/people/EMP-000006` | One person: role, line and delivery reporting, accounts, owned systems and the systems their work needs |
| `#/organization` | Line-reporting tree from the managing partner down |
| `#/departments`, `#/departments/TECH` | Departments; one department's headcount, managers, systems and client work |
| `#/engagements`, `#/engagements/ENG-003` | Engagements; one engagement's client, leadership, status, workstreams, staffing, milestones, invoices and system needs |
| `#/workstreams/WS-003-INT` | One delivery team: roster, leavers and system needs |
| `#/systems`, `#/systems/SYS-008` | System catalog; one system's owner, accounts, dependents, contract and dependencies |
| `#/documents`, `#/documents/ENG-003` | Statements of work, rendered from the published Markdown |
| `#/search?q=fairmont` | Matches on names and IDs, grouped by type |

URLs use hash routing so the built site works on any static host, including GitHub Pages, without server rewrites.

## How it reads the data

The app imports the release 2 CSVs, manifest and statements of work directly from [`data/2026-12-31-r2`](../../data/2026-12-31-r2/) at build time ([`src/data/snapshot.ts`](src/data/snapshot.ts)). Nothing is copied or converted on disk, so the explorer always shows exactly what was published. [`src/data/model.ts`](src/data/model.ts) types every record and builds the lookups the pages share, applying the data dictionary's rules: a period includes its start date and excludes its end date, and an assignment is active only while it, the employment and the engagement all cover December 31, 2026.

The explorer shows recorded facts only. It never reads `scenarios/` or the answer key, and it shows no savings figures or outage estimates, so it can sit beside a system under test without giving answers away.

## Layout

```
src/
  data/        CSV parsing, typed model, date rules, labels, search, statement-of-work parsing
  components/  Layout, links between records, breadcrumbs, fact lists and menu icons
  pages/       One component per page
  test/        Unit tests, checks against the published figures, and page rendering
  styles.css   The whole design: colours, type, spacing, cards, sidebar and top bar
```
