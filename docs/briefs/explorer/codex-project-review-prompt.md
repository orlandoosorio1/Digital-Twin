# Project review: the app, the data and the direction

This session continues your work on the Osorio Explorer, but this time the review covers the whole repository, not only the design.

## The project and its purpose

The project is a portfolio piece. Its owner is a Computer Science graduate and technology consultant who works with coding agents, and the project should show those skills to recruiters within seconds.

It is a digital enterprise twin of a fictional 1,000-person consulting firm. The parts are:

- **Data:** synthetic data in `data/`, built by `scripts/generate.py` and checked byte for byte by `scripts/verify.py`.
- **Explorer:** the web app in `apps/explorer/`, deployed on Vercel from `main`.
- **Scenarios:** eight outage and savings scenarios in `scenarios/`, with a Python engine and answer key in `tests/scenario_answers.py`.

The direction the owner wants is **incident simulation**:

- Show what happens when a system such as email or the meeting platform goes down: who is affected, which projects stall, and what it costs, drawn as pictures.
- Add a page that presents several scenarios and lets a visitor run them.

## Where things stand

- **`main`** is at `fe7cdcf` and is what's deployed.
- **The design passes are not merged yet.** Branch `register-quiet` is 25 commits ahead of `main` and can fast-forward. It holds:
  - the design studies;
  - the Register design;
  - the creative pass;
  - the proportion pass;
  - the quiet redesign (`48af2be`): paper, stone and ink, a serif for display, and initials instead of illustrated faces.
- **There is no scenarios page yet.**
- **An earlier proposal, the "Incident Room", is unapproved.** It had six phases:
  1. A TypeScript impact engine that must match the Python answer key to the cent.
  2. Scenario case files replayed over the existing drawings, plus a build-your-own simulator whose settings live in the URL.
  3. A resilience review with mitigation toggles.
  4. Data release 3, with deeper dependency chains, recovery targets and dated client events.
  5. A "how this was built" page.
  6. Packaging for recruiters.

## Your job

You are an independent reviewer. Answer the owner's three questions with evidence:

1. **Does everything work as intended?** The app, the design, the tests, the build and the documents.
2. **Does the data make sense?** Is it internally consistent, and would it convince a consultant who has worked inside a real firm?
3. **Are we heading in the right direction?** Can the data, the engine and the app support outage simulation and a scenarios page, and what is missing?

What you may change depends on the area:

- **Fix:** defects in the app and inaccurate statements in the documents.
- **Report only, don't edit:**
  - anything in `data/`, `config/`, `scripts/`, `tests/` or `scenarios/`;
  - any design choice that is a matter of taste.

  These files form a contract checked byte for byte, and the owner decides what changes.
- **Propose, don't build:** the scenarios page is a written proposal, not code.

## Part 1. The app and its design

### What the redesign intends

Anything on screen that contradicts one of these points is a defect.

1. **The interface has no hue.**
   - The page is paper (`#fbfaf7`).
   - Drawings and record headers sit on a stone plate (`#f1efea`, the `.on-field` class).
   - Text, rules, the current link, selection and focus are near-black ink (`#1b1c1e`).
   - The tokens `--accent` and `--signal` both equal ink on purpose.
2. **Colour belongs to the data.**
   - The six client practices take muted earthen tones. Internal departments take warm greys.
   - Each department has three values in `src/data/departmentColors.ts`: `strong` for marks beside text, `light` for marks in drawings, and `tint` behind monograms.
3. **One serif for display, one sans for reading.**
   - Source Serif 4 at regular weight sets titles, headings, large figures, the wordmark and the italic captions.
   - Archivo at normal width sets everything else.
4. **No illustrated faces.**
   - People appear as initials in the serif, on their department's tint.
   - This holds on pages and on the globe's canvas.
5. **Hairlines, not bars.** Rules are 1 px ink, department edges are 2 px, and labels are muted grey.
6. **Unchanged since `register-proportion`:**
   - routes, sections, facts and interactions;
   - the drawings' geometry;
   - the type and spacing scales and the first-screen rules in `apps/explorer/DESIGN.md`.

Start from `git diff register-proportion..register-quiet -- apps/explorer`.

### Known gaps to close

- **`apps/explorer/README.md` is out of date.**
  - It still documents the colourway selector, faces on the globe, and an "Avatars" section about illustrated portraits.
  - Rewrite those passages for the single palette and monograms.
- **The avatar generator still runs.**
  - `plugins/avatars.ts` still writes 1,000 unused DiceBear SVGs on every build.
  - **Leave it: the owner hasn't decided.**
  - In your report, list everything removal would involve:
    - the plugin;
    - `plugins/firstNames.ts`;
    - `src/test/avatars.test.ts`;
    - two `@dicebear` dev dependencies;
    - `src/avatars.d.ts`;
    - the `avatars/` rules in `vercel.json`;
    - the README section.
- **The measurement script will hang.** `apps/design-studies/proportion.mjs` waits for `dataset.colourway`, which is no longer set. Make it run the single palette and rerun it.
- **Old screenshots and share image.** `social/screenshots/` and `public/og-image.png` show the old blue design. Refresh the screenshots. Regenerate the share image only if the repository has a script for it; otherwise list it as an open item.
- **The root `README.md` is out of date.** It describes the explorer as plain HTML with a sidebar. Correct it.

### What to check

1. **Automated checks:**
   - In `apps/explorer`, run `npm run typecheck`, `npm test` and `npm run build`.
   - Both GitHub workflows run only on pushes to `main` and on pull requests, so `register-quiet` has never been through CI. Run what `.github/workflows/explorer.yml` and `verify.yml` run, locally, and report the results.
2. **Browser console:** expect no errors, no hydration warnings, no failed requests and no requests to other hosts.
3. **Static HTML:** pages must look right with JavaScript disabled.
4. **Leftovers from the dark plates.** The plates used to be deep blue with white type. Search for anything that still assumes that:
   - `white`, `#fff`, `rgba(255`;
   - `var(--signal)` and `var(--field)`;
   - SVG and canvas fills and strokes;
   - opacities tuned for a dark ground;
   - `::selection` rules.

   Pay particular attention to `EngagementConstellations.tsx`, `ReportingLines.tsx`, the globe's full-screen phone mode, the search page and Not found.
5. **States that relied on colour alone.** Because accent equals ink, a state that only changed colour is now invisible. Check that every hover, focus, current and active state still differs visibly:
   - in the masthead, footer and on-this-page links;
   - in table links;
   - in the orbit key, the search trigger and the orbit controls;
   - in the reporting lines' legend.

   On both canvases, `inkColor` and `accentColor` are now equal. Make sure nothing that meant two different things now looks the same, such as the traced line in the orbit or the chosen monogram on the globe.
6. **Monograms.**
   - `initials()` takes the first letter of the first and last words. Check it against every name in `employees.csv`, including:
     - "María Elena García";
     - "Elena de la Cruz";
     - "Jo Ann Hanley";
     - "Jean-Paul Dalton";
     - "Yvonne O'Connell".
   - Add a unit test for it.
   - Check the letters at every size they appear, where they are sized with `cqi` units.
   - On the globe:
     - zoom through dots, monograms, names and the card;
     - on a cold load, confirm that no tile stays in the fallback font after the serif arrives;
     - check at device pixel ratios 1 and 2.
7. **Every page type at every reference screen.** The reference screens are:
   - 1280 × 720;
   - 1536 × 730;
   - 1440 × 800;
   - 1920 × 960;
   - 2133 × 1012 (the owner's browser);
   - 390 × 750;
   - 360 × 640.

   For each, confirm that:
   - the first-screen rules hold;
   - no word breaks inside itself;
   - nothing overlaps or is cut off.

   Save captures in `apps/design-studies/screenshots/quiet/`.
8. **Accessibility:**
   - Verify the contrast figures in `DESIGN.md` against the computed colours.
   - Check colour-blind separation of the six practice colours. Technology Consulting and Data & Analytics are both blue-grey.
   - Focus must be visible on paper, on stone and on the ink tile.
   - Controls must be at least 44 px tall.
   - Reduced motion must be honoured.
9. **Interactions.** With mouse, keyboard and touch, the globe, the orbit, the two reporting lines, the engagement constellations, the filters, search and the menu must behave as they did on `register-proportion`.
10. **Speed:**
    - The build ships one JavaScript file of about 1 MB (213 kB compressed). Report what it contains and what splitting would save.
    - Measure the font bytes and any layout shift when the serif arrives.

## Part 2. The data

Read `docs/data-dictionary.md`, `docs/release-2-data-review.md` and `docs/development.md`.

Then run `scripts/verify.py` with Python 3.11 or newer. On Windows, use `.\scripts\python.cmd -B scripts/verify.py`.

### Consistency

Check that every figure the project states agrees with the data:

- the root README's "firm at a glance";
- the release 2 data review;
- the explorer's headlines and counts;
- the statements of work;
- `scenarios/answer_key.md`.

Also check that:

- joins resolve;
- dates follow the dictionary's rules;
- release 2 is a faithful extension of release 1.

### Plausibility

Judge the data as an experienced consulting operations lead would. Compute the figures, compare them with what is typical for a firm of this size, and say plainly where something would make an informed reader doubt it. At least cover:

- **The workforce:**
  - the level pyramid by practice;
  - spans of control and reporting depth;
  - titles against levels and specialties;
  - tenure;
  - 35 leavers in a quarter, as an annual rate;
  - offices and the remote share;
  - how believable and varied the names are.
- **The economics:**
  - $355M of contract value across seven engagements;
  - team sizes from 15 to 230;
  - revenue per head per year, compared with typical consulting figures;
  - utilization (650 of 1,000 on client work);
  - rates and discounts by level;
  - fixed fee against time and materials;
  - whether invoices, milestones and payment behaviour follow from the hours worked.
- **The systems:**
  - 30 systems at $3.39M a year, and the cost per head;
  - about 12.5 accounts per person;
  - the paired systems with the same capability, such as video meetings and e-signature: are they believable as a savings story?
  - owners;
  - the 31 dependency edges: are they acyclic, how deep do they go, and do they match how these systems really depend on each other?
  - who holds which access, and when they last used it.
- **The stories:**
  - Do the statements of work, workstreams and status notes read like real engagements?
  - Is anything implausible, repetitive or contradictory?

### How to report data findings

Do not edit the data, the generator, the tests or the scenarios. For each finding, give:

- the evidence: file, rows and the calculation;
- a severity:
  - **error**: contradicts itself or a document;
  - **implausible**: a knowledgeable reader would doubt it;
  - **thin**: true, but too shallow for the simulation the owner wants;
- the change you would make;
- its knock-on effects: which tests, answers, documents and explorer pages would change.

Group the changes into a candidate list for data release 3.

## Part 3. The direction: outage simulation and a scenarios page

### Assess readiness

1. **The data model.** Can the data answer the questions a simulation needs?
   - Who uses which system, and how recently (`system_access.csv`).
   - Which client work stops or slows without which system (`engagement_systems.csv`).
   - Who should hold which account (`access_policy.csv`).
   - How failures cascade (`system_dependencies.csv`).
   - Offices, remote staff and the working calendar.
   - Rates, billing, milestones and invoices.

   Name what is missing for compelling scenarios. For example:
   - **Recovery targets and incident timelines:** how long a system takes to come back.
   - **Internal work:** the scenario notes admit that internal staff's work is not modelled.
   - **Client-side events:** dated events on the client's side.
   - **Granularity:** anything finer than a whole day.

   The owner's own examples are email and the meeting platform going down. Check whether the eight scenarios cover them (look at S8) and whether the data could support them well.
2. **The engine.** `tests/scenario_answers.py` is the reference implementation.
   - Read it.
   - Reproduce two scenarios by hand: one office outage and one firm-wide outage.
   - Judge whether its assumptions in `scenarios/definitions.json` are sound and clearly stated.
   - Say whether a TypeScript engine could match it to the cent. Look for rounding, dates and time zones, and the order of totals.
   - Say what tests would hold the two engines together.
3. **The blind-test rule.**
   - `apps/explorer/src/data/snapshot.ts` states that the explorer imports only the base data, never `scenarios/` or its answer key. This keeps the data usable to test AI systems blind (`docs/scenarios.md`).
   - A scenarios page needs definitions and an engine in the shipped app. Set out the options and what each costs. Recommend one. Among the options:
     - ship the definitions without the expected answers, compute live, and keep the answer key only in the tests;
     - publish the answers and drop the blind test;
     - something better.
4. **The pictures.**
   - The drawing modules are pure and free of the DOM: `globe.ts`, `orbit.ts`, `constellation.ts` and `lines.ts`.
   - Assess how each could show an outage:
     - affected people on the globe;
     - affected reporting lines in the orbit;
     - stalled engagements in the constellations;
     - a dependency picture for systems, which doesn't exist yet.
   - Say what would need to change in each module.
5. **The story for recruiters.**
   - Look at the deployed `main` and at `register-quiet` the way a recruiter or hiring manager would.
   - Within 30 seconds, can they tell:
     - what this is (an enterprise twin built to simulate incidents);
     - what the owner built;
     - why it is impressive?
   - Say what is missing from the home page and the READMEs.
6. **The earlier "Incident Room" plan.** Is it still the right sequence? What would you cut, reorder or add?

### Write the proposal

Write `docs/scenarios-page-proposal.md`. Write no code. Cover:

- **What a visitor sees and does:**
  - the list of scenarios;
  - how one is run and what changes on screen;
  - the result: who is affected, which engagements stop or slow, hours and money lost, delayed invoices, milestones at risk and fallbacks;
  - how a visitor could change the system, office, date or duration.
- **The plan:**
  - the routes and where the page sits in the navigation;
  - the engine as a pure TypeScript module, and its cross-check against `scenarios/answer_key.json`;
  - which existing drawings it reuses, and the one new picture, if any, that the page needs.
- **What it depends on:**
  - the data gaps that block it, and the ones that can wait;
  - a phased plan with rough sizes;
  - the risks;
  - the decisions only the owner can make.

## Part 4. Engineering health and documents

- **CI:** both workflows run only on pushes to `main` and on pull requests. Branch work is never checked until a pull request opens. Is that the right trigger for how this repository is worked on?
- **Merging:** report what merging `register-quiet` into `main` would change for the deployed site. Don't merge.
- **Documents:** check every document against the code and data, including the data dictionary against the CSV headers, and the links. Fix inaccurate statements in `README.md`, `docs/*.md`, `apps/explorer/README.md` and `apps/explorer/DESIGN.md`. Don't rewrite them for style.
- **Repository hygiene:**
  - files whose purpose isn't documented, such as `outputs/`;
  - the four untracked `codex-*.md` briefs, which should stay out of commits;
  - unused dependencies;
  - dead code left by the colourway removal.

## Rules

- **Where you may change things:**
  - `apps/explorer/`, `apps/design-studies/` and `social/`;
  - accuracy fixes in `README.md` and `docs/`;
  - new files `docs/project-review.md` and `docs/scenarios-page-proposal.md`.
- **App rules:**
  - Fix only what is broken, inaccessible or contradicts the design intent.
  - Don't add hues, faces, type families, features or new dependencies.
  - Keep the layout, routes, content and drawing geometry unchanged.
- **Engineering rules:**
  - pre-rendered HTML;
  - nothing touches `window` or `document` during render;
  - plain `<h1>` elements;
  - `src/test/pages.test.tsx` stays as it is;
  - no requests to other hosts.
- **Git:**
  - Work on `register-quiet`, one commit per coherent fix, titled `Review N - …`.
  - Run typecheck, tests and build before each commit, and also `verify.py` if you touched anything it reads.
  - Don't push, merge or open a pull request.
- If you can't run a browser or a command, say so plainly. Don't describe what you haven't seen or run.

## Done means

- **`docs/project-review.md`** opens with a short, direct answer to each of the owner's three questions. Then it has:
  - **Findings:** a table across all areas, with an ID, an area (app, design, data, direction, engineering or documents), a severity, the evidence, and either the fixing commit or "for the owner".
  - **Data:** the plausibility figures, and the candidate list for release 3.
  - **Direction:** the readiness assessment, and your view of the Incident Room plan.
  - **Engineering:** the local CI results, bundle and font measurements, and what removing the avatar generator would involve.
  - **Not checked:** everything you could not check, and why.
- **`docs/scenarios-page-proposal.md`** is written.
- **Checks:**
  - Captures of every page type at every reference screen are in `apps/design-studies/screenshots/quiet/`.
  - `proportion-report.md` has a `register-quiet` column.
  - `verify.py`, typecheck, tests and build pass.
- **Preview:** the final build is served with `npm run preview -- --port 4180` in `apps/explorer`. Anything already on that port is the previous preview, and you can replace it.
- **Your final message** gives:
  - the three answers;
  - the defects you fixed;
  - the most important data findings;
  - your recommended next step toward the scenarios page;
  - what the owner needs to decide.
