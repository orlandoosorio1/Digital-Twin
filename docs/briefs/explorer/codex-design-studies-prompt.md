# Design studies for the Osorio Explorer

This is a long design session. Make three design studies for the Osorio Explorer, the React app in `apps/explorer/`. Each study is a distinct visual direction that would make the site feel elegant, premium and deliberately made, and each is demonstrated on real pages with the real content.

Do not change the app. The owner will compare the studies and choose one. A later brief will bring the chosen direction into the app.

Take your time. A few pages made with real care are worth more than many made quickly. If something here is unclear, make a reasonable call, note it, and keep going rather than stopping to ask.

## Why this brief exists

The Explorer is a portfolio piece. Recruiters and hiring managers open it from a LinkedIn profile and judge it in seconds. It should look like the work of someone with taste and judgment, not like a template, and not like something a model produced on its first try.

Today it falls short of that. Its look was modelled closely on an AI company's website:
- warm ivory paper;
- a serif display face over a grotesque;
- pill-shaped navigation;
- soft rounded panels.

That combination has since become the default look of AI-generated sites. So the Explorer reads as generic, even where the work underneath is careful.

The data drawings are the strongest thing on the site, and they deserve a setting that matches them:
- the employee globe;
- the engagement constellations;
- the reporting orbit;
- each person's two lines to the top.

## Ground rules

1. **Don't change the app.** Nothing under `apps/explorer/` changes. Leave `data/`, `scripts/`, `docs/`, `tests/`, `scenarios/` and `.github/` alone too. All of your work lives in a new folder, `apps/design-studies/`.
   - Two untracked briefs sit in `apps/explorer/`: `codex-redesign-prompt.md` and this file. Leave both where they are, and keep them out of your commits.
2. **Real content only.** Every name, title, number, date, amount and statement about the firm comes from the release 2 data. Read it through the Explorer's own data layer, as described under "How to reach the data".
   - Use no lorem ipsum, and invent no figures, quotes, client logos or testimonials. Show no feature the data can't back.
   - You may rewrite interface copy such as headings, introductions, labels and captions, and you should wherever it's flat. Every fact in the new copy must still be computed from the data.
   - Like the Explorer, show recorded facts only. Never read `scenarios/` or its answer key, and show no outage estimates or savings figures.
3. **Reference genres, not brands.** Draw on kinds of design, such as the genres named under each direction, rather than on any one company's site.
   - Use no real organization's name, logo, typefaces, photography or copy.
   - The firm is Osorio Consulting Group: fictional, with its own name and monogram.
4. **Light, local, open.**
   - Fonts are open-licence families, self-hosted through `@fontsource` packages. Check that each package exists and has the weights, italics and OpenType features you rely on.
   - Use no CSS frameworks, UI kits or animation libraries.
   - The studies make no requests to other hosts.
5. **Git.** Create the branch `design-studies` from `main`. Commit after each phase with a clear message. Do not push, merge or open a pull request.

## Read before designing

Read these in order:
1. `apps/explorer/README.md` and `apps/explorer/DESIGN.md`: what the site does, and the current design system in detail.
2. `apps/explorer/social/screenshots/`: every page type at 1440 and 390 px. Some of these predate recent changes, so treat them as a guide and look at the running app too.
3. `apps/explorer/src/pages/`: the components for the pages you'll study, to see every fact each page shows.
4. `apps/explorer/src/data/model.ts`, `queries.ts`, `labels.ts` and `dates.ts`: the typed model, the shared queries and the formatting.
5. `docs/data-dictionary.md`: what each field means.

**Stack:** Vite 8, React 19, TypeScript 7 in strict mode, Node 22.22 or newer. The repository uses LF line endings.

**Running the Explorer:** `npm run dev` in `apps/explorer/` serves it. Port 5173 may already be taken; if so, use `--port 5180`.

**The firm:**
- 1,035 people: 1,000 employed and 35 who left.
- 13 departments: six client practices and seven internal departments.
- 5 offices.
- 7 clients, each with one engagement and its statement of work.
- 34 workstreams and 30 systems.
- The snapshot date is December 31, 2026.

## How to reach the data

Build the studies as a small app of their own in `apps/design-studies/`: Vite, React and TypeScript in strict mode, at the Explorer's versions, with their own `package.json` and lockfile.

- **The data alias.** Use the same `@snapshot` alias as the Explorer: it is set in `apps/explorer/vite.config.ts` and in the `paths` of its `tsconfig.json`. Also let Vite read files from the repository root.
- **The data layer, read-only.** Import these files from `apps/explorer/src/data/` by relative path, or through an alias such as `@explorer`:
  - `snapshot.ts`, which builds `company`;
  - `model.ts`, `queries.ts`, `labels.ts`, `dates.ts`, `sow.ts` and `departmentColors.ts`.
- **The drawing geometry.** You may import the pure layout code behind the drawings: `globe.ts`, `constellation.ts`, `orbit.ts` and `lines.ts` in `apps/explorer/src/components/`. These files compute positions only, with no DOM work and no styling. Draw with your own SVG markup and styles.
- **No Explorer components or styles.** Don't import any of the Explorer's `.tsx` components or its CSS. The point is to design from scratch.
- **The avatars.** Reuse the build-time avatar plugin, `apps/explorer/plugins/avatars.ts`, from your own Vite config. Add the same pinned `@dicebear` versions to your `devDependencies`. Don't copy the plugin or change it. Pages find the avatar folder through `import { avatarBase } from "virtual:avatars"`.
- **Anything missing.** If you need something the data layer doesn't provide, compute it in your own folder. Never edit the Explorer's files to make an import easier.

`npm run build` in `apps/design-studies/` should write a static site to `dist/` that works when served from any folder:
- relative paths for every asset, the avatars included;
- one HTML file per page;
- no server rewrites.

That way the studies can be shared exactly as they are.

## The three directions

Each direction is one idea, carried through every page. The three should differ in thinking, not just in fonts and colours. Someone flicking between them should see the sensibilities of three different firms, all of them serious. Give each one a name of your own; the names below are working titles for this brief.

### A. Annual report

The idea is Swiss rigour. The genre is a well-made printed annual report, or a museum catalogue in the International Typographic Style.
- A strict grid you can feel.
- One grotesque family in a few weights, set flush left and ragged right.
- Large numerals that carry the page.
- Black and white, plus one accent with a single job.
- Hierarchy from scale and position, and rules in two weights.
- The drawings set like plates in a report, with numbered captions.

### B. Partner's dossier

The idea is quiet confidence. The genre is a bound strategy report delivered to a board, or a private bank's letter to a client.
- A classical text serif with true small caps and oldstyle figures.
- Generous margins, running heads, section numbers, and notes in the margin beside the text.
- A deep structural colour, such as an ink blue or a bottle green, for the masthead, the footer and the plates the drawings sit on.
- A cool paper white rather than cream.
- The statement of work reads like a document someone would sign.

### C. Data desk

The idea is precision and density. The genre is the data pages of a serious financial newspaper.
- The drawings lead. Every chart is labelled in place rather than through a legend, and each caption states its finding in a sentence.
- Tables are compact and immaculate.
- Small multiples compare the seven engagements at a glance.
- A compact or condensed sans for headings, a highly legible face for text, and tabular figures everywhere.
- This direction may add small drawings that the data supports, such as a milestone timeline or a billing history on the engagement page. Each one must earn its place.

If you have a stronger idea than one of these, replace it, and say why in `STUDIES.md`. Make three directions, no more.

## What every study shows

Each direction designs the same pages from the same records, so the directions compare like for like. Each page is one responsive page: design it, check it and capture it at 1440 px and at 390 px.

| Page | Record | What it must show |
|---|---|---|
| Home | The firm | Masthead; introduction and snapshot date; the employee globe with its department list and counts; the four headline figures; the seven engagement constellations with the practice key; closing navigation; footer |
| People | Everyone employed | Heading; the three filters (department, office, status); the count, "1,000 people"; the first 25 rows with every column; "See more" |
| Person | EMP-000006, María Elena García | Avatar, name, title, ID and status; facts; the two lines to the top (reporting and client work); the Systems section |
| Engagement | ENG-003, Commercial loan integration | Every section it has today: Client, Leadership, Scope, Status, Workstreams, Staffing, Commercial terms (with its milestones and invoices) and Systems the work needs |
| Statement of work | ENG-003 | The whole document, with its related facts beside it |
| Organization | The firm | The reporting orbit; the person panel at rest, showing the managing partner; the department key |

Check this table against the page components. If a page today shows something the table leaves out, include it.

**For each direction, also make:**
- **A specimen page:**
  - every type size in use, with the scale it comes from;
  - the colour tokens, with their contrast ratios;
  - the department palette;
  - the components:
    - the masthead, on desktop and with the phone menu open;
    - links in prose and in tables;
    - buttons and selects;
    - a table row with its hover state;
    - a fact;
    - a section opener;
    - a figure with its caption;
    - codes such as ENG-003 and HAR-BRANCH;
    - the focus state.
- **Faces.** The illustrated avatars were chosen deliberately. Every direction shows the person page with them, in a setting that makes them feel considered. A direction may show one alternative beside them, and say what it would gain and what it would lose.
- **Motion, only if the idea needs it.** If a direction depends on motion, demonstrate one moment and describe the rest in `STUDIES.md`. Respect `prefers-reduced-motion`.

**The drawings can be static.** Render each one as SVG from the shared geometry:
- the globe at its resting angle;
- the orbit whole;
- the constellations;
- the two lines.

Interaction isn't required. What matters is how each drawing is framed, coloured, captioned and keyed.

**A contact sheet** goes at the root of the studies. It has one row per page and these columns:
- Today, from your fresh screenshots;
- one column for each direction, linking to its full pages.

This is the page the owner will use to choose.

## Premium, not generated

The whole session turns on this section. Read it before you start each direction, and again before you call one done.

### Avoid: the marks of a generated site

Use none of these unless a direction has a specific reason, written down in `STUDIES.md`:
- Ivory or cream paper with a serif display face and pill-shaped navigation: the look the site has now.
- Rounded tinted panels around every drawing; uniform grids of identical cards; drop shadows; frosted glass; gradients of any kind; glows; decorative noise.
- Chips and badges for codes and tags, such as today's HAR-BRANCH pills on the home page.
- Small uppercase monospace labels, and "eyebrow" kickers over headings.
- Icons in coloured circles, emoji, sparkles, or an arrow on the end of every link.
- Bright default chart colours, donut charts, and metric tiles with up and down arrows.
- Blue underlined links on every name in a table.
- Copy that could sit on any site: "Explore the…", "Unlock", "Seamless", "at a glance", "Welcome to".
- The same gap between everything; everything centred; three-column feature grids.
- Every section fading up as you scroll; numbers that count up; parallax.
- Typefaces that now signal a default: Inter, Roboto, Open Sans, Lato, Poppins, Montserrat, DM Sans, Manrope, Plus Jakarta Sans, Figtree, Outfit, Space Grotesk, Geist, Playfair Display and Instrument Serif. Also avoid today's pairing of Newsreader with Instrument Sans.

### Aim for: the marks of care

- **One idea per direction.** It shows on every page, so that a viewer could name it after a minute.
- **Type does the work.**
  - Use two families at most. A third, such as a monospace, only with a reason.
  - Keep a short scale of about six sizes, and use it consistently.
  - Use optical sizes where the family has them.
  - Tighten the tracking on large display text, and loosen it on small caps.
  - Use real italics.
- **Typographic finish.**
  - Tabular lining figures in tables and headline figures; oldstyle figures in running text where the face has them.
  - Small caps for codes and acronyms.
  - Correct quotation marks, apostrophes, dashes and multiplication signs.
  - Balanced headings, and no single word alone on the last line of a heading or caption.
  - Long titles that break at sensible points. Today, the second line of the statement of work's title begins with a dash.
- **Structure from alignment and rules, not boxes.** Everything sits on the grid and on a consistent vertical rhythm. Spacing varies on purpose: tight within a group, generous between groups.
- **Colour with restraint.** A ground that isn't today's ivory, an ink, and one accent with a defined job. Interface colour and data colour are separate systems.
- **A department palette that belongs to the direction.**
  - The six client practices mix on the engagement teams, so their colours must stay distinguishable from one another, colour-blind readers included.
  - Consider setting the seven internal departments in quieter tones, so that the practices stand out.
  - Check the palette, and say how you checked it.
- **Captions that say what a drawing shows**, in a sentence computed from the data. For example: how many of the 650 people on client work the three largest teams account for. Put keys next to what they describe.
- **Links that look like part of the design.**
  - In a table, a name can be the link without blue or an underline, as long as hover and focus make clear that it is one.
  - In prose, use a quiet, well-set underline.
- **Designed details:**
  - hover and pressed states;
  - focus rings that belong to the direction;
  - the colour of selected text;
  - sticky table headings;
  - the "—" in an empty cell;
  - the phone menu.
- **Restraint.** If an element carries neither information nor structure, remove it.
- **Accessibility holds.**
  - WCAG AA contrast for every pair of text and background, with the ratios reported.
  - Controls at least 44 px tall.
  - Visible focus.
  - Nothing conveyed by colour alone.

## Phases

Commit after each phase.

0. **Audit.**
   - Run the Explorer and look at every page at 1440 and 390 px.
   - Write the first section of `apps/design-studies/STUDIES.md`: the 10 to 15 specific things that make today's site read as generic or generated rather than made. Tie each one to a page and an element, and say what it costs the impression.
   - Capture fresh screenshots of the six study pages, as they are today, into `apps/design-studies/screenshots/today/`.
1. **Scaffold and content.**
   - Set up the app, the data access and the avatars.
   - Build one unstyled page for each study page, listing every fact that page will show, taken from the data. This list is the content contract: every direction shows all of it.
   - Add a small Vitest check that renders each direction's pages and confirms they contain the facts on the list. Extend it as each direction arrives, so that none quietly drops a fact.
2. **Direction A.**
   - Make the specimen first, then the six pages at both widths.
   - Before moving on, compare your screenshots with the genre you're drawing on. List three things that still look templated, and fix them.
3. **Direction B.** The same steps as A.
4. **Direction C.** The same steps as A.
5. **Contact sheet and write-up.**
   - Build the contact sheet.
   - Capture every page of every direction as a full-page screenshot, 1440 px and 390 px wide, into `apps/design-studies/screenshots/<direction>/`. Commit them at 1× scale.
   - Finish `STUDIES.md`.

## STUDIES.md

It contains:
- **The audit** from phase 0.
- **For each direction:**
  - its idea, in two sentences;
  - the genre it draws on;
  - its type: the families, why you chose them, and the scale;
  - its colour: the tokens, and the accent's job;
  - its grid and spacing;
  - how it treats the drawings;
  - what it does with the avatars;
  - the three decisions you're proudest of;
  - its weaknesses.
- **The cost of bringing each direction into the Explorer:**
  - which CSS files and components would change;
  - roughly how big the job is;
  - anything that would collide with the Explorer's tests.

  In particular, `apps/explorer/src/test/pages.test.tsx` requires every page's `<h1>` to stay plain text, with no attributes or child elements, and fixes the text of some paragraphs. Design headings that can survive those rules.
- **Your recommendation,** and why, in one paragraph.

## Check your work

- `npm run typecheck`, `npm test` and `npm run build` pass in `apps/design-studies/`, with no warnings.
- `git status` and `git diff main --stat` show changes only under `apps/design-studies/`, apart from the two untracked briefs. At the end, run `npm test` in `apps/explorer/` once to confirm the Explorer is untouched.
- Look at every page in a real browser, such as Playwright or headless Chrome:
  - every page at 1440 and 390 px;
  - the home page also at 1920 and 360 px.

  Check that nothing scrolls sideways, overlaps or is cut off. If you can't run a browser, say so plainly rather than describing visuals you haven't seen.
- The built `dist/` works when it is served from a folder other than the root.

## Done means

- Three directions. Each has a specimen and the six pages at both widths, built from real data, with no fact missing from the content list.
- The contact sheet, the screenshots and `STUDIES.md` are finished.
- The Explorer is unchanged, the commits are on `design-studies`, and nothing has been pushed.
- Your final report covers:
  - what each direction is;
  - where you departed from this brief, and why;
  - anything you couldn't check;
  - open questions for the owner.
