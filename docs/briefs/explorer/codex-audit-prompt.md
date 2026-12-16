# Audit: cleanup, structure, redundant code and speed

This is a long, read-only session. You audit the whole repository and come back with a report.

- **Change nothing.** The owner decides what to act on, and a later session applies the approved items.
- **Take the time to be thorough.** Go wide first, then dig into the items that would pay off most.
- **Back every finding with evidence**, as set out under "Evidence rules".

## The project

The project is a portfolio piece. Its owner is a Computer Science graduate and technology consultant who works with coding agents. A recruiter should understand within seconds what was built and why it is good.

It is a digital twin of Osorio Consulting Group, a fictional firm of 1,000 people. It has three parts.

- **The data:**
  - `data/` holds two releases. `scripts/generate.py` builds them and `scripts/verify.py` rebuilds and compares them byte for byte.
  - `config/` holds the approved company settings.
  - `scenarios/` holds eight outage and savings scenarios and their answer key.
  - `tests/` holds acceptance tests that recalculate the figures independently, plus the scenario engine.
- **The explorer:** `apps/explorer/`.
  - Stack: React 19, React Router 8, Vite 8, TypeScript 7 and Vitest 5.
  - Every page with a fixed address is pre-rendered to HTML, 1,135 pages in all, and the app then hydrates that HTML.
  - Vercel deploys it from `main`.
- **The design studies:** `apps/design-studies/`.
  - A separate Vite app with capture scripts.
  - It is left over from exploring design directions that have since been decided.

### Where things stand

- **`main`** is at `a1bc014`. It is the only branch, and it is what's deployed.
- **Both GitHub workflows pass:**
  - *Explorer*: npm ci, typecheck, test and build, on Node 24.
  - *Verify data*: `scripts/verify.py`, on Python 3.12.
- **Explorer tests:** 13 test files with 115 tests.
- **Recent work, oldest first:**
  1. the illustrated portraits, restored;
  2. the client teams blooming on the Overview;
  3. motion in the lists;
  4. fades between pages;
  5. the Departments page drawn as globes on two shelves;
  6. the Simulations page and the About guide, both written by Codex;
  7. the Codex briefs.

## The owner's questions

1. **Files:** which files are unnecessary, and can be removed or archived?
2. **Structure:** should the directories be reorganized? If so, into what, and in what order?
3. **Redundant code:** what is duplicated or dead, or more complicated than it needs to be?
4. **Speed:** how can the current code be made faster? Visitors come first, then builds and CI.
5. **Best practice:** throughout, do the app and the repository around it follow current best practice? Where they don't, what would close the gap, and is it worth it for a project of this size?

## What read-only means

**You may:**

- read any file;
- use git only to look: `log`, `show`, `diff`, `blame`, `ls-files`, `grep` and `count-objects`;
- run the checks and measurements listed under "Baseline";
- run `npm run build` in `apps/explorer`, which writes to the git-ignored `dist/`;
- start a preview server and a browser to take measurements;
- run analysis tools through `npx` from the npm cache, as long as nothing is added to a `package.json` or a lockfile;
- read any script before you run it, and run it only if it writes to no tracked file.

**You may not:**

- edit, create, move, rename or delete any file in the repository, except the report;
- use any git command that changes state: no `add`, `commit`, `stash`, `checkout`, `switch`, `reset`, `clean`, `branch`, `tag`, `gc` or `push`;
- run `npm install`, `npm ci`, `npm update`, `npm audit fix` or `pip install`, or anything else that rewrites `node_modules` or a lockfile;
- apply a fix to try it out. To show a change, put it in the report as a diff or a snippet;
- deploy, push, or open issues or pull requests;
- stop any process you did not start.
  - On Windows, stopping `vite preview` can leave its `node` child running. Find that child and stop it by its process ID.

**When you finish,** `git status --porcelain` must list only the report.

**If you cannot run something,** such as a browser, a command or a tool, say so plainly in the report. Don't describe what you haven't seen or run.

## What is settled

Don't recommend against any of the following. Do judge how well each is done, and what it costs.

1. **The design.**
   - The look is quiet paper, stone and ink.
   - Source Serif 4 sets display text and Archivo sets the reading text.
   - Colour belongs to the data.
   - `apps/explorer/DESIGN.md` is the reference.
   - The audit proposes no new features, visuals or animations, and no restyling.
2. **The portraits.**
   - The illustrated DiceBear portraits were put back on purpose in commit `eef8558`.
   - So all of the following are in use:
     - `plugins/avatars.ts`;
     - `plugins/firstNames.ts`;
     - `src/avatars.d.ts`;
     - the two `@dicebear` dev dependencies;
     - the `avatars/` rules in `vercel.json`.
   - Their cost is fair game. Removing them is not.
3. **Motion.**
   - Every animation is deliberate and respects reduced motion.
   - You may propose cheaper ways to run them, not fewer of them.
4. **Pre-rendering.**
   - Every page reads without JavaScript.
   - Nothing touches `window` or `document` during render.
   - The app adopts the pre-rendered HTML through `hydrateRoot` (`src/main.tsx`).
   - Any speed proposal must keep all of this working, and must say how.
5. **The data contract.**
   - `data/`, `config/`, `scripts/`, `tests/` and `scenarios/` are rebuilt and compared byte for byte.
   - Report findings there together with their knock-on effects: tests, answers, documents and explorer pages.
   - `tests/` recalculates figures independently of `scripts/` on purpose. That duplication is not redundancy.
6. **The blind-test rule.**
   - The shipped app never imports `scenarios/` or the answer key (see `src/data/snapshot.ts`), so the data can still be used to test AI systems blind.
   - Check that the Simulations page keeps to the rule, in the source and in the built JavaScript.
7. **No requests to other hosts** from the app.
8. **Declined.** The owner turned down the Organization orbit's phase-2 extras: names appearing on zoom, and walking the orbit with the keyboard. Don't bring them back.

## Starting points

These were measured on 2026-12-15. Confirm each one before you rely on it: they are leads, not findings.

### Repository weight

- Git tracks 319 files, about 28.8 MB.
- `apps/design-studies/` accounts for 108 of those files and 22.3 MB of the total.
  - 66 of its files are screenshots, in five folders: `colourways`, `counsel`, `dispatch`, `register` and `today`. All five folders show design directions that have been superseded.
  - It has its own `package.json` and lockfile, with five font packages and DiceBear.
  - `apps/explorer/README.md` links to its `proportion-report.md` and to its colourway captures.

### Possibly stale assets

- `apps/explorer/social/screenshots/` holds about 44 PNGs.
  - Like `public/og-image.png`, they were last changed on 2026-12-14. That was before the quiet design, the department globes and the Simulations page.
  - `social/preview-card.html` is in the same folder.

### Undocumented files

- `outputs/osorio-name-inventory/Osorio name inventory.xlsx` is undocumented. How does it relate to `data/names.csv`?

### Briefs

- Six `codex-*-prompt.md` briefs, this one included, sit at the top of `apps/explorer/`.

### Out-of-date documents

- **`apps/explorer/README.md`** still describes the Register design: Literata, colourways, a `?review` selector and a preview on port 4180. It also calls the favicon a monogram.
- **The root `README.md`** calls the explorer plain HTML with a sidebar.

### The built JavaScript

- The build ships one JavaScript file of 1,016,458 bytes, and `vite.config.ts` raises `chunkSizeWarningLimit` to 1200 to allow it.
- `src/data/snapshot.ts` bundles every release 2 CSV and statement of work as raw text.
  - `buildCompany()` parses them on every page load.

### The build output

- `dist/` holds 1,135 HTML pages and 1,035 portrait SVGs, about 39 MB in all.

### Fonts

- `src/foundation.css` imports three faces:
  - Archivo `standard`;
  - Source Serif 4 `opsz`;
  - Source Serif 4 `opsz-italic`.
- The build emits latin, latin-ext and cyrillic files of each face, 90 to 130 KB apiece.

### The largest source files

- `src/components/EmployeeField.tsx`: 1,301 lines.
- `src/components/ReportingOrbit.tsx`: 1,243 lines.

### Canvas drawings and animation loops

- Separate animation loops or observers live in:
  - `EmployeeField`, the Overview globe;
  - `ReportingOrbit`;
  - `EngagementConstellations`;
  - `DepartmentGlobes`;
  - `SimulationGlobe`;
  - `pages/Simulations.tsx`;
  - `OnThisPage`;
  - `components/motion.ts`.

### Source layout

- `src/components/` mixes three kinds of file:
  - React components;
  - pure geometry modules: `globe.ts`, `orbit.ts`, `constellation.ts`, `lines.ts`, `departmentGlobe.ts`, `simulationPreview.ts` and `motion.ts`;
  - style sheets.
- Seven global style sheets are imported in `main.tsx`. Three more live beside the components that import them.

### Tooling

- The repository has no ESLint, Prettier, Biome or Ruff configuration, only `.editorconfig`.
- `.gitattributes` asks for LF line endings, yet several working copies on the owner's Windows machine have CRLF.

### Versions

- Node: `engines` asks for 22.22 or newer, and CI uses 24.
- Python: the root README asks for 3.11 or newer, and CI uses 3.12.

### Hosting

- `vercel.json` sends every unknown path to the app shell.
- It sets no security headers.

## How to work

### 1. Orient

Read the following:

- the root `README.md`;
- `docs/development.md`;
- `apps/explorer/README.md`;
- `apps/explorer/DESIGN.md`;
- the earlier briefs, especially `codex-project-review-prompt.md`;
- `git log --oneline` back to the first commit.

Then write down how the repository is actually used:

- what builds what;
- what CI runs;
- what Vercel deploys;
- what reads which file.

### 2. Baseline

Run these, time them, and record the results. Python is not on `PATH` on the owner's machine: on Windows, run `scripts\python.cmd` with `PYTHON` set to CPython 3.11 or newer (for example the path `uv python find` prints).

- **Checks:**
  - In `apps/explorer`, run `npm run typecheck`, `npm test` and `npm run build`. Record each command's time.
  - From the repository root, run `scripts/verify.py`. Record its time.
- **Build output:**
  - Record the raw, gzip and Brotli size of every file in `dist/assets/`.
  - Break down what the JavaScript contains, by module and by data. One way: build once more with `--sourcemap` into a folder outside the repository, then analyse it with `source-map-explorer` through npx.
  - Give the share of that JavaScript that is CSV text.
  - Record the median and largest size of a pre-rendered HTML page, the total size of `dist/`, and the number and sizes of the portrait files.
- **Data model:** time `buildCompany()` in Node over the release 2 files. The browser pays this on every page load.
- **In the browser,** on the production preview (`npm run preview`, which serves `dist/` the way Vercel does):
  - **Pages:**
    - `/`
    - `/people`
    - `/people/EMP-000006`
    - `/organization`
    - `/departments`
    - `/departments/TECH`
    - `/engagements`
    - `/engagements/ENG-003`
    - `/workstreams/WS-003-INT`
    - `/systems`
    - `/systems/SYS-008`
    - `/documents/ENG-003`
    - `/search?q=fairmont`
    - `/simulations`, with a scenario open
    - an unknown address
  - **Screens:**
    - 2133 × 1012, the owner's browser;
    - 1440 × 800;
    - 390 × 750, with a 4× CPU slowdown.
  - **Per page:** load each page cold, three times, and take the median of each of these:
    - LCP, CLS and total blocking time;
    - script parse, execution and hydration time;
    - the number of requests;
    - the bytes transferred, by type;
    - which font files are downloaded.
  - **Per drawing:** for each canvas drawing, record:
    - frame time while it animates;
    - CPU use over ten seconds once it has settled;
    - whether its loop stops when the drawing has finished, is scrolled off screen, or sits in a hidden tab;
    - INP for its main interaction.

### 3. Inventory

Build an inventory of every tracked file. You may group the CSVs of each data release, and the screenshots of each folder. For each entry, give:

- its purpose;
- what uses it, through any of these:
  - imports;
  - scripts;
  - CI;
  - `vercel.json`;
  - `index.html`;
  - the pre-render route list;
  - documentation links;
- when it last changed;
- its size.

List the local, git-ignored folders separately: `scratch/`, the `dist/` folders and `node_modules/`. They are for local cleanup only.

### 4. Files to remove

**Candidates.** Examine at least the following:

- `apps/design-studies/` and its screenshots;
- `social/screenshots/`, `social/preview-card.html` and `public/og-image.png`;
- `outputs/`;
- `data/names.csv`;
- the briefs;
- release 1 in `data/2026-12-31/`. `verify.py` rebuilds it, so it is probably part of the contract;
- any doc, script or test that nothing reaches.

**For each candidate, give:**

- **What:** the paths, the number of files and the bytes.
- **Why** it's unnecessary.
- **References:** every place it is referenced, or the searches that found none.
- **Knock-on changes:** links, documents, CI and configuration that would change with it.
- **Recommendation:** one of the following:
  - delete;
  - archive, as a tag, a branch, a release asset or a separate repository;
  - replace with a current version;
  - keep.
- **Size effect.** History keeps every byte, so say:
  - what a clone costs today (`git count-objects -vH`);
  - what removing the file from the current tree would save in a checkout;
  - what rewriting history would involve. That is the owner's decision. `main` is public and deployed, so recommend it only with a strong reason.

### 5. Directory structure

**The standard.** Judge the layout against two things:

- the usual conventions for a small repository that pairs a Python data pipeline with a Vite and React app;
- how this repository is actually used.

Propose a move only when it makes something easier to find, build, test or explain to a reader of the repository. Moving files for neatness alone is not a reason.

**Questions to answer, at least:**

- **The root:** should it become an npm workspace, or should the two Node projects stay separate?
- **Supporting material:** where should briefs, studies, screenshots, reports and audit outputs live?
- **`src/`:** should it separate:
  - pages;
  - React components;
  - the pure geometry and drawing modules;
  - the data model;
  - styles?
- **Styles:** should they sit beside their components, or stay as global sheets? One rule should cover all of them.
- **Tests:** should they sit beside the code, or stay in `src/test/`?
- **Large components:** should `EmployeeField.tsx` and `ReportingOrbit.tsx` be split? If so, along which seams?
- **Python:** is the layout of `scripts/` and `tests/` right? Would a `pyproject.toml` help, given that the code uses only the standard library?

**Deliver:**

- the current tree, abridged;
- the proposed tree;
- a move map from each old path to its new path;
- every import, alias, `tsconfig` path, `vercel.json` rule, CI path and documentation link that would change;
- an order of moves that keeps the checks passing at every step;
- how file history is kept: whether `git log --follow` will still trace each moved file.

### 6. Redundant code

**Dead code.** Look for:

- unused exports, files, components, props and branches;
- style rules with no matching markup;
- custom properties and keyframes that nothing uses;
- data fields that nothing reads;
- dependencies that nothing imports;
- leftovers from superseded designs:
  - the colourways and the `?review` selector;
  - Register's dark plates;
  - monograms, now replaced by portraits;
  - the Departments pyramid, now replaced by globes.

**Duplication.** Look for:

- **Canvas setup shared across the drawings:**
  - sizing to the device pixel ratio;
  - resize and intersection observers;
  - animation loops;
  - reduced-motion checks;
  - the arrival gating through `data-arrive`;
  - pointer and touch handling;
  - reading colours from CSS.
- **Geometry repeated between modules.** For example, `SimulationGlobe` reuses the Overview's positions. How does it do that?
- **Repeated table, filter and list patterns** across the directory pages.
- **Repeated styles:** spacing, type and hairline rules that the tokens already cover, and hard-coded colours that should be tokens.

**Over-complication:** code that could be simpler without changing what it does.

**For each finding, give:**

- the files and lines;
- the shared or simpler form you propose;
- the lines it would save;
- the tests that protect it now, and any it would need;
- the risk.

**Tools** that may help:

- TypeScript's unused-code checks, which are already on;
- `knip` or `ts-prune` through npx, for unused exports and dependencies;
- browser CSS coverage across every page type.

Coverage on one page misses states: hover, an open menu, active filters, phone layouts and open scenarios. Confirm every unused selector by searching for it before you list it.

### 7. Speed

**Visitors first.** Rank every option by the gain it brings for the effort it takes. Never propose anything that changes how the site looks or moves.

**The JavaScript bundle.** One file of about 1 MB holds:

- every page;
- the Simulations scene;
- the release 2 data as text that is parsed on each load.

Weigh at least these options:

- **Route-level code splitting.** A lazily loaded route must arrive before `hydrateRoot` runs, or hydration fails to match the HTML. Say how to load it in time.
- **Precomputing the company model at build time**, as JSON, or as per-page data embedded in the pre-rendered HTML.
- **Splitting the data**, so that each page loads only what it shows.
- **Moving the drawings and Simulations** out of the main chunk.

For each option, give:

- the saving in bytes and in milliseconds, measured or estimated (say which);
- its effect on pages without JavaScript and on search engines;
- the complexity it adds;
- the risk.

**Fonts:**

- what each page downloads;
- which subsets are actually needed;
- where the italic is used;
- whether to preload the critical face, and the `font-display` setting;
- layout shift when the serif arrives.

**Portraits:**

- how they load on pages and on the globe's canvas;
- how many requests the People directory makes for them;
- their caching;
- the decoding cost;
- whether a sprite, an atlas or inlining would be better.

**HTML:**

- the size of each page;
- anything heavy inlined into it;
- what makes `dist/` 39 MB.

**Runtime:**

- work and allocations per frame in each canvas loop;
- batching paths;
- caching static layers off screen;
- pausing loops when a drawing is off screen or the tab is hidden;
- React re-renders on pointer moves;
- memoising `src/data/queries.ts`;
- parsing the CSVs at startup.

**Builds and CI:**

- **Build:**
  - its time;
  - the cost of pre-rendering 1,135 pages;
  - the portraits being regenerated on every build;
  - `tsc` running both in `npm run build` and as its own CI step.
- **CI:**
  - caching;
  - `verify.py` running on pushes that touch only the app;
  - concurrency.

### 8. Best practice

Make a checklist. Mark each item pass, partial or fail, with evidence.

**The app:**

- **React 19:**
  - effects clean up after themselves;
  - code is safe under StrictMode's double invocation;
  - keys are stable;
  - no state is derived in effects when it could be computed during render;
  - route errors have an error boundary.
- **Accessibility:**
  - landmarks, and the order of headings;
  - where focus goes after navigation;
  - text alternatives for the canvases;
  - keyboard paths;
  - targets at least 44 px;
  - contrast;
  - reduced motion.
- **Search and sharing:**
  - a title and a description for each page;
  - canonical URLs;
  - an Open Graph image that shows the current design;
  - `sitemap.xml` and `robots.txt`;
  - whether an unknown address returns a 404 status or a 200 with "Not found" in the page.
- **Security headers on Vercel:**
  - Content-Security-Policy, including what the app would need it to allow;
  - Referrer-Policy;
  - X-Content-Type-Options;
  - Permissions-Policy;
  - `frame-ancestors`.
- **Cache headers:** pages compared with fingerprinted assets.
- **The `#/` rewrite** for old links: is it still worth keeping?

**TypeScript.** Strict mode is on. Look for:

- `as` casts;
- non-null assertions;
- `any`;
- `@ts-expect-error`.

**Linting and formatting.** Either recommend a minimal setup, or argue against one.

- If you recommend one, name the rules that are worth having.
- Estimate how many lines the first run would change.

**Dependencies:**

- run `npm outdated` and `npm audit` for both Node projects;
- find unused dependencies;
- compare version ranges with exact pins;
- align the `engines` field, the Node version in CI and the Node version on Vercel;
- align the Python version across the README and CI.

**Git:**

- line endings;
- what `.gitignore` covers;
- large binary files;
- whether Git LFS fits.

**CI:**

- actions pinned by tag or by commit SHA;
- permissions;
- path filters;
- caching;
- whether the design studies or Python linting should run.

**Documents.** Check each README and document against the code. That includes:

- the data dictionary against the CSV headers;
- every link.

For each inaccuracy, give the corrected sentence. Don't edit the document.

**Licences:**

- the MIT licence;
- the fonts' OFL;
- the DiceBear Avataaars terms, and whether they ask for attribution.

**Python:**

- the layout;
- type hints;
- how the tests are run.

The code uses only the standard library. Keep it that way.

### 9. Check your own findings

- **Repeat the search behind every "unused" claim.** Look in particular for references built at run time:
  - class names assembled from strings;
  - data attributes used in CSS;
  - `import.meta.glob`;
  - the route list in `src/prerender.tsx`;
  - `index.html`, `vercel.json` and the workflows;
  - paths written as strings in Python;
  - documentation links;
  - tests.
- **For every measurement,** record the method, the environment and the number of runs.
- **Label every estimate** as an estimate, and give the reasoning behind it.
- **Drop any finding you can't support,** or move it to "Not checked".

## Evidence rules

- **Evidence:** every finding carries `path:line`, the command you ran and its output, or a measurement.
- **"Unused"** means you searched the whole repository, its configuration and the built output, and found nothing.
- **"Faster"** comes with a number: measured, or estimated and labelled as an estimate.
- **Confidence:** say how sure you are of each finding: high, medium or low.
- **Taste:** keep findings of fact apart from matters of taste, and mark matters of taste as such.

## The report

Write `docs/audit-report.md`, with these sections in this order.

1. **Summary.**
   - Answer each of the five questions in one paragraph.
   - List the top ten recommendations by value for effort.
   - Give the total that could be removed, in files and megabytes.
   - Give the expected gains in load time and bundle size.
2. **Baseline.** Every measurement in one table, with its method.
3. **Findings.** One table with these columns:
   - **ID:** `F` for files, `S` for structure, `C` for code, `P` for speed, `B` for best practice and `D` for documents, followed by a number.
   - **Area.**
   - **Title.**
   - **Severity:** high, medium or low.
   - **Effort:** S (under an hour), M (a session) or L (several sessions).
   - **Risk.**
   - **Evidence.**
   - **Recommendation.**
   - **Expected gain.**
   - **Owner decision needed:** yes or no.
4. **Removal list.** One entry for each candidate, as set out in phase 4.
5. **Proposed structure.**
   - the current and proposed trees;
   - the move map;
   - the references that change;
   - the order of moves.
6. **Redundant code.** One entry for each finding, as set out in phase 6.
7. **Speed.**
   - the measured baseline;
   - each option with its gain, the proof for it and its risks;
   - a recommended order.
8. **Best-practice checklist.**
9. **Implementation plan.** Batches of one commit each, in order. For each batch, give:
   - a title in the repository's style, `Word - Sentence`. For example: `Cleanup - Remove the superseded design-study screenshots`;
   - the findings it closes;
   - the files it touches;
   - the checks to run:
     - typecheck, tests and build;
     - `verify.py`, if the batch touches the data folders;
     - a pass in the browser over the listed pages, if anything visual or moving could change;
   - how to undo it;
   - whether an agent can do it without the owner's input.
10. **Decisions for the owner.** Each decision with its options and your recommendation.
11. **Not checked.** Everything you could not check, and why.

## Your final message

Keep it short. Give:

- one sentence for each of the five questions;
- the five recommendations worth the most;
- how many megabytes could be removed;
- the expected gain in load time;
- the decisions waiting for the owner;
- the path to the report;
- confirmation that `git status` shows only the report.
