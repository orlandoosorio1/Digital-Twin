# A more creative Register

This session continues your work on the Osorio Explorer. Your Register direction is now in the app on the branch `register-iteration-2` (commit `c02e1d3`). The owner has reviewed it in the browser. This brief is their response, followed by what to do next.

## The owner's verdict

- **What works:** Register reads better than the old site. The grid, the section structure, the tables and the large figures make the information clearer and easier to follow. Keep all of that.
- **What doesn't:** it's too bland. It's correct but cold: white paper, black type and one red, the same on every page. It could be much more creative.
- **The red has to go.** The owner dislikes it.

Your job is a creative pass over the Register site as it stands. Keep its layout, its pages and its three drawings, and give it colour, contrast, atmosphere and moments a visitor remembers. This is not a new direction, and not a rebuild.

Take your time. If something here is unclear, make a reasonable call, note it, and keep going rather than stopping to ask.

## What makes it bland today

Your own screenshots will show the same things:
- **One temperature.** Every page is white with black type. There are no colour fields and no change of surface anywhere, so nothing marks where one part of a page ends and the next begins, apart from rules.
- **One device, everywhere.** A large red section number opens every section of every page. It started as structure and has become wallpaper.
- **One voice.** Archivo at 400 and 600 does everything, so headings, figures, labels and captions differ only in size.
- **Small drawings on white.**
  - The globe, the reporting orbit and the engagement constellations are the most distinctive things on the site.
  - They sit on blank paper at modest sizes, so they read as figures in a report rather than as the heart of the site.
  - The cartoon avatars float on white with nothing around them.
- **Dead space that isn't doing anything.** Examples are the person header beside the portrait, the Organization header, and the right side of the home page's Client engagements headline. White space should be a decision, not what's left over.
- **Red as the only colour with a job.** It marks the current page, the section numbers, the plate rules and the closing band. Finance & Accounting Advisory is red on the globe and in the teams as well.

## What stays fixed

- **Layout and pages.** Keep every route, the masthead and its navigation, the order of sections on each page, the 12-column grid and the way records, directories and tables are organised. You can change scale, crops, surfaces and the space within that structure. Don't reorganise the information.
- **The drawings.** Keep the employee globe, the reporting orbit, the engagement constellations and each person's two lines. Keep their geometry, their data and every interaction described in `apps/explorer/DESIGN.md`: zoom stops, faces, names and cards on the globe; search, choice and tracing on the orbit; pointing at teams and practices; the phone full-screen mode. Change only how they're presented: size, cropping, the surface behind them, colour, captions and annotation.
- **Content.** Every page, figure, column, filter, link and keyboard shortcut stays. `npm run typecheck`, `npm test` and `npm run build` keep passing.
  - The tests in `src/test/pages.test.tsx` are the content contract. Don't weaken them.
  - If you rewrite a headline that `src/test/register.test.tsx` checks, update the test to the new wording. It must still compute the same facts from the data.
- **Engineering rules.**
  - Pre-rendered HTML.
  - Nothing touches `window` or `document` during render.
  - Plain `<h1>` elements.
  - Reduced-motion behaviour.
  - WCAG AA contrast for every pair of text and surface.
  - Controls at least 44 px tall.
  - No requests to other hosts.
  - Fonts self-hosted through `@fontsource`.
  - No CSS frameworks or animation libraries.
- **Scope and git.** Change only `apps/explorer/` and `apps/design-studies/`.
  - Create the branch `register-creative` from `register-iteration-2` and commit after each phase.
  - Don't push, merge or open a pull request.
  - Leave the untracked briefs in `apps/explorer/` (`codex-*.md`) out of your commits.

## The creative pass

"More creative" means more **colour, scale, contrast and point of view**. It does not mean more decoration. Every new thing must come from the firm's own data or structure.

### 1. Colour: three colourways, no red

Replace the vermilion. Build three complete colourways so the owner can choose between them in the live site. Each colourway has:
- **paper:** white, or a near-white that isn't cream;
- **ink**;
- **a deep field colour:** for full-bleed bands and the surfaces the drawings sit on;
- **a support colour;**
- **one sharp accent**, with a defined job: where you are, what's chosen, what matters most on the page.

Starting points, which you may replace with better ideas:
- **Ultramarine:** a deep ultramarine field, the same blue at full strength as the accent on white, and a cool stone support. Confident, like a gallery.
- **Bottle green:** a deep green field, a porcelain support, and a sharp chartreuse or lime accent used sparingly.
- **Aubergine:** a deep plum field, with a pale citrus accent.

Rules:
- **No red.** No red, vermilion, coral or rust anywhere in the interface, in any colourway.
- **No colour clichés.** Avoid navy with amber, black with neon, purple gradients, and cream with a serif and rust: these now read as generated.
- **A new practice palette.** The six practices need one palette that works on paper and on every field colour. The drawings will sit on dark surfaces, so check the dots there too.
  - Finance & Accounting Advisory must no longer read as red.
  - No practice colour may match or nearly match any colourway's accent.
  - The practices must stay distinguishable from each other, including for colour-blind readers.
  - Internal departments can stay quiet.
  - Re-run your colour-vision checks, and record the results.
- **Colour as identity, from the data.** Consider letting a record carry its own colour:
  - a person's page takes their department's colour;
  - an engagement's page takes its lead practice's colour;
  - a department's page takes its own.

  Use it in the header field, the portrait's backing, the rules or the hover states, with the colourway's accent still marking where you are.
- **The canvas drawings follow the colourway.** The globe and the orbit read their colours from CSS tokens (`token("--accent", …)` in `EmployeeField.tsx` and `ReportingOrbit.tsx`). Make sure they update when the colourway changes, and remove the vermilion fallbacks.

**How the owner switches colourways:**
- `?colourway=ultramarine`, `?colourway=green` or `?colourway=aubergine` sets `data-colourway` on `<html>`, and is remembered for the visit.
- `?review` shows a small switcher fixed in a corner of the page.
- Pre-rendered pages and the default use your recommended colourway.
- Read the query string in an effect, never during render.
- Keep all of this in one small module that is easy to remove once the owner has chosen.

### 2. Surfaces and rhythm

Introduce full-bleed field bands, so each page has a rhythm of light and deep sections instead of one long white column. At minimum:
- the home page cover with the globe;
- the reporting orbit;
- the closing band.

Decide the rest page by page. Records and tables stay on paper, where reading is easiest. The drawings get the deep fields.

### 3. Type with more contrast

Archivo has a width axis. Check the variable `@fontsource` package and use it:
- expanded or extra-expanded widths for the big figures and page titles;
- condensed widths for dense labels;
- heavier weights where a figure should hit hard.

You may add one second family for contrast, such as an italic serif for captions, annotations and the statement of work, if it earns its place. It must not be one of the overused faces named in `codex-design-studies-prompt.md`.

The section numbers can stay, but they can't remain the page's main ornament. Make them quieter, or make them do something.

### 4. The drawings as heroes

- **Home page cover.** Make the globe big, sitting on the field like a planet, cropped by the edge of the screen if that's stronger.
- **Annotation.** Tie the headline figures to the drawings: callouts with leader lines, in the manner of a good data graphic. For example:
  - Technology Consulting's band on the globe;
  - ring 5, the largest, highlighted on the orbit;
  - the three largest teams among the constellations.
- **Engagement pages.** Make the team constellation a hero beside the title.
- **Person pages.** Give the two lines a surface of their own. Line management stays in ink. Client work takes the accent or the practice colour, not a red dashed line.
- **Avatars.** Keep the illustrated avatars, and seat them properly: on a disc or a field in the department's colour, or with a duotone treatment tuned to the colourway. Choose whichever makes them look intended.

### 5. Moments and details

- Give each page one moment a visitor would remember, and say in `DESIGN.md` what it is.
- Motion is welcome where it reveals the data. The globe assembling on the cover, or a ring lighting on the orbit, are examples. Respect reduced motion.
- Avoid fade-up on every section, numbers that count up, parallax, glows, frosted glass, gradients used as decoration, pills, uppercase monospace labels, and emoji or icons in circles.
- Design these too:
  - table row hover;
  - the current link in the masthead;
  - the colour of selected text;
  - focus rings in the accent;
  - the footer, which deserves more than a list of links.

### The test for every page

Zoom the browser out to 25%. Each page should show a distinct shape and a rhythm of colour, not a uniform grey column. Then look at it at full size, and ask whether a recruiter would remember it tomorrow.

## Phases

Commit after each phase, with `npm run typecheck`, `npm test` and `npm run build` passing.

0. **Look.** Run the current site at 1440 and 390 px. In `apps/design-studies/STUDIES.md`, add a short section, "Creative pass", listing the specific places where Register is bland, in your own words, tied to pages and elements.
1. **Colour system.**
   - The three colourways as tokens.
   - The new practice palette, with its colour-vision and contrast checks.
   - The colourway switch.
   - Canvas drawings that follow the tokens.
   - No vermilion left anywhere: search for `c1270b`.
2. **Type.** The width axis, the figure styles, the optional second family, and quieter section numbers.
3. **Home page.** The cover, the field bands, the annotated drawings, the closing band and the footer.
4. **Organization.** The orbit on its field, with annotation and the panel.
5. **Engagements and each engagement.** Lead-practice colour and the constellation as hero.
6. **People and each person.** Department colour, the portrait setting and the two lines on their surface.
7. **Everything else.** Departments, Systems, Documents and the statements of work, Workstreams, Search and Not found, so the whole site is one piece.
8. **Polish and record.**
   - Check every page at 1920, 1440, 1024, 768, 390 and 360 px, in each colourway, with no horizontal scroll and nothing cut off.
   - Do a keyboard pass and a reduced-motion pass.
   - Update `DESIGN.md` and the README's design section.
   - Refresh `social/screenshots/` and `public/og-image.png` in the recommended colourway.
   - Capture the home, Organization, Engagement (ENG-003) and Person (EMP-000006) pages at 1440 px in all three colourways into `apps/design-studies/screenshots/colourways/`, for side-by-side comparison.

If you can't run a browser, say so plainly rather than describing visuals you haven't seen.

## When you finish

- Build the site and serve it with `npm run preview -- --port 4180`, so the owner can review it at the same address as before. Anything already on port 4180 is the previous preview, and you can replace it.
- Your final report covers:
  - the three colourways and the one you recommend, and why;
  - each page's memorable moment;
  - what changed in each phase;
  - anything from this brief you departed from, and why;
  - anything you couldn't check;
  - how to switch colourways, with example links.
