# Proportion pass: a clean-up of the creative Register

This session continues your work on the Osorio Explorer. The creative pass is on the branch `register-creative`, commit `c6e0447`, and the owner has reviewed it. This brief is a clean-up, with one goal:

> Everything looks proportionate. Nothing is too big or too small. Each screen fits together and has a purpose.

This is not a redesign. Keep the colourways, the deep fields, the type families, the drawings and all their interactions. Change sizes, spacing and the arrangement inside each page's existing structure, and remove what doesn't earn its place. Add no new features and no new decoration.

If something is unclear, make a reasonable call, note it, and keep going rather than stopping to ask.

## What we measured

The figures below come from the preview on port 4180 in the ultramarine colourway. Each page was loaded at fixed viewport sizes and measured in the browser. Treat them as a starting point, and confirm them with your own measurements.

**A page can look fine on one screen and not on another.** The owner's own browser is a 1920×1080 screen at 90% zoom, a viewport of 2133×1012. Most visitors will have less room:
- a 1440×900 laptop leaves about 1440×800 once the browser's own bars are drawn;
- a common Windows laptop leaves about 1536×730.

Several problems below only show up at those sizes.

**Too big:**
- **The home page.** "1,000" is set at 173 px at 1440×800, 22% of the screen's height, and at 202 px at 1920. The globe is 749 px tall and starts 123 px down, so its bottom and its caption fall below the first screen. At 1920×960 it is 891 px tall, and is cut off there too.
- **Organization.**
  - A 96 px "Organization" and a 121 px "380" compete above the drawing.
  - The orbit starts 478 px down at 1440×800, so only 39% of it is on the first screen.
  - The page's whole reason for existing is mostly below the fold. Before Register it fitted on the first screen, zoom buttons included.
- **Person (EMP-000006).** The header field takes the whole first screen at 1440×800:
  - a 216 px portrait;
  - an 81 px name, starting 349 px down;
  - a 22 px job title.

  "Reporting", the page's content, starts at 810 px, below the fold.
- **Engagement (ENG-003).** The header field takes the whole first screen: a 73 px title and a fixed 470 px team plate. "Client" starts at 983 px.
- **Directory titles.** People, Departments, Engagements, Systems and Documents all use a 96 px heading over 14 px tables, a ratio of nearly 7 to 1.
- **Not found.** "404" is set at 216 px.

**Broken:**
- **The People heading breaks inside the word, "Peopl / e", at every width from about 1024 to 1440 px.** The row of six avatars squeezes the heading into a 205 to 340 px box. It looks fine at 1920 and on the owner's screen, which is why it was missed.

**Too small, or too many sizes:**
- **37 different font sizes.** The stylesheets declare 37 distinct `font-size` values, about 20 of them one-off `clamp()` or `min()` formulas, and a page uses up to 12 sizes. Ten display sizes appear across the pages: 53, 58, 60, 72, 73, 81, 82, 84, 96 and 121 px.
- **Section headings that don't match.** The same kind of heading is 22 px on person and engagement pages, and 36 px on department, system and document pages.
- **Small text at a wide measure.** Tables are 14 px across lines up to 1,300 px wide. Hints such as "Scroll to zoom · drag to move" are 12 px.

**Repeated or empty:**
- **Facts stated twice.** Technology Consulting shows "245 employees" in the header, then "Headcount 245 people" in the facts directly beneath it. A person's department appears in the header field and again in the facts.
- **Wasted vertical space.** There are empty gaps of 100 to 160 px between groups:
  - after the home page cover;
  - between Firm figures and Client engagements;
  - under the engagement header.
- **Very long phone pages.** People runs to 41.6 screens at 390×750, because each person reflows into a tall ruled record. The engagement page runs to 9.7 screens.

## What "proportionate" means here

### Reference screens

Check every page at these viewport sizes, measured inside the browser window:

| Name | Viewport | Why |
|---|---|---|
| Small laptop | 1280×720 | The smallest common desktop |
| Windows laptop | 1536×730 | A common screen with 125% display scaling |
| Laptop | 1440×800 | A 1440×900 screen, minus the browser's bars |
| Desktop | 1920×960 | A 1080p monitor |
| Owner | 2133×1012 | The owner's browser |
| Phone | 390×750 and 360×640 | Common phones, with browser bars showing |

### The first screen of each page

At every desktop reference screen, the first screen holds:

| Page | Fully visible on the first screen |
|---|---|
| Home | Masthead, the headline figure and its line, and the whole globe with its caption |
| Organization | Title, headline sentence, the whole orbit with its zoom buttons, and the search panel beside it |
| Person | Breadcrumb, portrait, name, title, the facts, and the start of the two lines |
| Engagement | Title, codes and dates, the team constellation, and the start of the first section |
| Directories | Title and count, the filters, and at least the first eight rows |
| Department, system, workstream | Header, facts, and the start of the first section |
| Statement of work | Title, the opening fields, and the start of Scope |
| Not found | The whole page |

On phones, the first screen holds the title and the page's key figure or drawing. A drawing fills the width without being cropped.

### One type scale

- **Size tokens.** Define about seven sizes as tokens, and make every `font-size` in the CSS refer to one. Display sizes may grow with the viewport, but each must be capped by both width and height, for example `min(…vw, …vh, …px)`, so short screens don't crowd. Document the scale in `DESIGN.md`.
- **Starting targets at 1440×800.** Change them where there's a reason, and say what it is.

  | Role | Size |
  |---|---|
  | Body | 16 px |
  | Tables | 15 px |
  | Small text | 13 px. Nothing smaller in HTML; SVG labels at least 12 px as rendered |
  | Section headings | One size everywhere, about 28 to 32 px |
  | Page titles | About 56 to 72 px |
  | The home page's figure | At most about 140 px |
  | Not found | No bigger than a page title |
- **One hero per screen.** No two display-sized items compete on one screen. Where a page has a big title and a big figure, one of them steps down.

### Space and drawings

- **A spacing scale.** Define one, based on 8 px, with section gaps that respond to the viewport's height as well as its width. Empty space inside a page should come from the scale, never from leftovers.
- **Drawings sized to the room available.** Size each drawing from the width available and the height left on the screen, so it is never cut off on the first screen and never shrinks to a token. The globe, the orbit and the engagement team plates need this.
  - Keep the constellations' rule that one dot is the same size in every team. Within that rule, size the engagement header's plate so that the header fits.
- **Headers in proportion.** A record's header field should take roughly half of the first screen, not all of it. Size the portrait for a header, at about 120 to 160 px on desktop, not as the subject of the page.
- **Every element earns its place.**
  - Remove anything decorative that crowds out content, or make it smaller. The six avatars beside the People title are an example.
  - State each fact once on a page, in the place where it does the most work.
- **No word breaks inside itself.** This applies to every heading, figure and label, at every width. If a heading doesn't fit, the type steps down.

### Phones

- **Compact records.** Make directory records compact: about three lines per person (name; title and department; office and status), still labelled for assistive technology. The first 100 people on a phone should take no more than about 12 screens.
- **Record pages.** Tighten them in the same spirit, without dropping any fact.

## What stays fixed

- **Everything the creative pass added.** The colourways and their switch: the owner hasn't chosen one yet, so every change must work in all three. The fields, the type families, the annotations, the portraits on department colour, and the two lines on their own surface.
- **The drawings.** Their geometry, data and every interaction in `apps/explorer/DESIGN.md`.
- **Layout and content.**
  - Every route, the order of sections, the grid and every fact, column, filter, link and shortcut stay.
  - The People directory still starts with 100 records.
  - `src/test/pages.test.tsx` is the content contract, and you must not weaken it. If you reword a headline that `src/test/register.test.tsx` checks, update that test to the new wording, still computed from the data.
- **Engineering rules.**
  - Pre-rendered HTML.
  - Nothing touches `window` or `document` during render.
  - Plain `<h1>` elements.
  - Reduced motion.
  - WCAG AA contrast.
  - Controls at least 44 px tall.
  - No requests to other hosts.
  - No new dependencies.
- **Scope and git.** Change only `apps/explorer/` and `apps/design-studies/`.
  - Create the branch `register-proportion` from `register-creative` and commit after each phase.
  - Don't push, merge or open a pull request.
  - Leave the untracked `codex-*.md` briefs out of your commits.

## Phases

Commit after each phase, with `npm run typecheck`, `npm test` and `npm run build` passing.

0. **Measure first.**
   - Write a script in `apps/design-studies/` that loads every page type at each reference screen with Playwright and records:
     - how many screens the page runs to;
     - whether each item in "The first screen of each page" is fully visible;
     - every font size used and how much text is set in each;
     - text under 13 px;
     - the largest text as a share of the viewport's height;
     - any word broken inside itself;
     - empty vertical gaps taller than about a sixth of the viewport.
   - Run it on `register-creative`, and write the results as the "before" columns of `apps/design-studies/proportion-report.md`.
1. **Type and spacing scales.** Define the tokens and move every `font-size` and every section gap onto them. Fix the People heading.
2. **First screens.**
   - The home page cover and globe.
   - Organization: the header and the orbit together.
   - The person and engagement headers.
   - The directory headers.
   - Detail pages, the statement of work, and Not found.
3. **Repetition and empty space.** State each fact once, remove decoration that doesn't earn its place, and close the leftover gaps.
4. **Phones.** Compact directory records, tighter record pages, and drawings that fill the width.
5. **Measure again and record.**
   - Rerun the script, and complete `proportion-report.md` with "after" columns beside "before".
   - Look at every page at every reference screen in each colourway, and fix anything the numbers miss.
   - Update `DESIGN.md` with the type scale, the spacing scale and the first-screen rules.
   - Refresh `social/screenshots/`.

If you can't run a browser, say so plainly rather than describing visuals you haven't seen.

## Done means

- Every `font-size` comes from about seven tokens, and no HTML text is smaller than 13 px.
- At every desktop reference screen, the first-screen table holds for every page.
- No word breaks inside itself at any reference width.
- The first 100 people on a phone take about 12 screens or fewer.
- No fact is repeated within a page, and no unexplained gap is taller than a sixth of the screen.
- `proportion-report.md` shows before and after for every page and screen.
- The build is served with `npm run preview -- --port 4180`, so the owner can review it at the same address. Anything already on that port is the previous preview, and you can replace it.
- Your final report covers:
  - the type scale;
  - the biggest changes, page by page;
  - anything you departed from in this brief, and why;
  - anything you couldn't check.
