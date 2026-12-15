# Editorial redesign of the Osorio Explorer

You are starting a long working session: a drastic visual redesign of the Osorio Explorer, the React app in `apps/explorer/`. Replace the current sidebar layout with a full-width, editorial design modelled on the design language of https://www.anthropic.com/ (its home page and https://www.anthropic.com/news). That means:
- a sticky top navigation bar;
- full-bleed sections;
- large serif headlines over a quiet sans-serif body;
- warm ivory and near-black colour, with hairline rules doing the structuring;
- subtle scroll animations.

Every page, every piece of data and every feature must survive; only the presentation changes.

Work in phases, commit after each one, and keep the checks green throughout. Expect this to take many hours; finish it properly rather than quickly.

## Ground rules

1. **Reference, not replica.** Match the reference's layout, spacing, type hierarchy, colour mood and motion. Use nothing that belongs to Anthropic: not its name, logo, wordmark or backslash mark, not its fonts (anthropicSans, anthropicSerif), not its photos, video, illustrations, icons or text. This is the site of Osorio Consulting Group, a fictional firm, with its own name, monogram and copy.
2. **Nothing removed.** Every route, table column, figure, link, filter, search behaviour and keyboard shortcut that exists today must still exist. If you present a table as cards or a list, every value it showed must still be on that page, either visible or behind an in-place "See more".
3. **The tests are the content contract.** Do not weaken, skip or delete tests to get them passing; adding tests is welcome.
4. **Scope.** Change only `apps/explorer/`. Leave `data/`, `scripts/`, `docs/`, `tests/`, `scenarios/` and `.github/` alone.
5. **Git.** Create a branch `editorial-redesign` from `main` and commit after each phase with a clear message. Do not push, merge or open a pull request. This brief lives in `apps/explorer/codex-redesign-prompt.md`: leave that file out of your commits.
6. **Light dependencies.** No animation libraries (Framer Motion, GSAP), CSS frameworks or UI kits: plain CSS and small React hooks. Fonts come from `@fontsource` packages, self-hosted. The site makes no requests to other hosts, and adds no analytics.

## The project: read before changing anything

- **Stack:** Vite 8, React 19, React Router 8 (`BrowserRouter`, clean URLs), TypeScript 7 in strict mode, Vitest 5.
- **Commands** (run in `apps/explorer/`): `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`, `npm run preview`. A dev server may already be running on port 5173; reuse it or start yours with `--port 5180`. The repository uses LF line endings (`.gitattributes`). Python is not needed for the explorer.
- **Data:** the release 2 CSVs in `data/2026-12-31-r2/`, imported at build time through the `@snapshot` alias (`src/data/snapshot.ts`) and typed in `src/data/model.ts`.
  - Scale: 1,035 people (1,000 employed and 35 who left), 13 departments, 7 clients and engagements, 34 workstreams, 30 systems and 5 offices.
  - Statements of work are in `sows/`.
- **Routes** (`src/App.tsx`):

  | Path | Page |
  |---|---|
  | `/` | Overview |
  | `/people` | People directory, filtered by `department`, `office` and `status` in the query string |
  | `/people/:employeeId` | Person |
  | `/organization` | Expandable reporting tree |
  | `/departments`, `/departments/:id` | Departments |
  | `/engagements`, `/engagements/:id`, `/workstreams/:id` | Engagements and their workstreams |
  | `/systems` (with `?tier=`), `/systems/:id` | Systems |
  | `/documents`, `/documents/:engagementId` | Statements of work |
  | `/search?q=` | Search |
  | anything else | Not found |
- **Shared components:**
  - `components/Layout.tsx`: the menu, the search box with its "/" shortcut, the skip link, and the "On this page" index. That index appears when a page has 3 or more `h2` sections and tracks the current one.
  - `components/Page.tsx`: `usePageTitle`, `Breadcrumbs`, `Facts`, `NotFound` and `None`.
  - `components/links.tsx`, `components/Blocks.tsx` (renders statements of work), `components/Icons.tsx` and `components/Avatar.tsx`.
- **Avatars:**
  - `plugins/avatars.ts` draws Avataaars SVGs at build time, served from `/avatars/<version>/<ID>.svg`.
  - Each sits on a circle in the department's tint, from `src/data/departmentColors.ts`.
  - They appear only on the person page. Keep it that way.
- **Deploy:** Vercel.
  - `vercel.json` sends every path except `assets/` and `avatars/` to `index.html`.
  - `index.html` holds the Open Graph tags.
  - `social/preview-card.html` is the source of `public/og-image.png`.

### Hard constraints from `src/test/pages.test.tsx`

- Pages are rendered with `renderToString` inside a `MemoryRouter`, in Node. Nothing may touch `window`, `document`, `matchMedia` or `IntersectionObserver` during render or at module load. Put browser work in effects and guard for its absence.
- Each page's main heading must render exactly as `<h1>Heading text</h1>`, with no attributes, no class and no child elements, and the text unchanged. The heading is the company name on `/`, the person's display name, the department name, and so on; on documents it is `{client} — {engagement}`. Style the `h1` through its parent, such as `.hero > h1`.
- The People page must still contain exactly `<p>1,000 people</p>`, and `<p>35 people</p>` with `?status=left`. The count paragraph has no attributes.
- Unknown IDs and paths render `<h1>Not found</h1>`.

## The design language to reproduce

### Layout

- **Full width.** Content runs edge to edge inside the page margins, `--margin: clamp(16px, 3.2vw, 48px)`, up to 1920 px wide. Use a 12-column CSS grid with 16 to 24 px gutters. Long-form text keeps a 720 px reading measure.
- **Generous rhythm:** 96 to 160 px between major sections on desktop and 56 to 72 px on phones. No boxed dashboard cards around everything.
- **Section labels.** A section opens with a full-width 1 px hairline and a small bold label (such as "At a glance"), then its content. Hairlines in warm grey do the structuring that borders and shadows do today.
- **Closing band.** Before the footer, one dark full-width band (near-black background, ivory text) with a closing prompt such as "Explore the data", linking to People, Engagements, Systems and Documents.

### Top navigation bar (replaces the sidebar)

- **The bar:** a sticky header 72 to 84 px tall, on the ivory background. There's no shadow at rest; a hairline appears once the page has scrolled.
- **Desktop arrangement** (1100 px and wider):
  - Left: small pill links (999 px radius, 1 px hairline, 13 to 14 px text) for People, Organization, Departments and Engagements.
  - Centre: the wordmark, "Osorio Consulting Group" in the sans at medium weight, linking to the overview.
  - Right: pills for Systems and Documents, then the search pill.
- **Active page:** its pill fills with a slightly darker ivory and gets `aria-current="page"`. Engagements also stays active on `/workstreams/…`.
- **Condensing and hiding on scroll:**
  - Past about 120 px of scroll, the wordmark condenses to an "O" monogram with a 400 to 600 ms crossfade or slide, and returns near the top.
  - The header slides away on scroll down and back on scroll up (transform, 300 ms, ease).
  - It never hides while focus is inside it or a menu is open.
- **Search:** the search pill expands into a text field with a clip-path reveal (300 ms, `cubic-bezier(0.25, 1, 0.5, 1)`).
  - "/" still focuses it from anywhere.
  - Enter goes to `/search?q=…`, and Escape closes it.
- **Below 1100 px:** the wordmark sits left, with search and a menu button on the right. The menu opens a full-screen ivory overlay listing all seven pages (Overview included) in large serif links, staggered in at 40 ms each. It traps focus, and closes on Escape, on a link click and on route change, returning focus to the button.
- **Keep:** the skip link, and the snapshot date. Show "As of December 31, 2026" (from the manifest, through the existing date helpers) in the footer on every page and in the overview hero.

### Typography

- **Families:** two open-licence families, self-hosted through `@fontsource` (woff2, Latin subset, `font-display: swap`). Choose them yourself and check that the packages exist.
  - A modern serif for headlines, such as Source Serif 4 or Newsreader, at weights 400 to 500.
  - A clean grotesque for interface and body text, such as Inter Tight or Instrument Sans, at 400 to 600.
  - A monospace for table column labels only, such as JetBrains Mono or IBM Plex Mono, or the system monospace.
- **Scale:**

  | Role | Desktop | Phone | Set in |
  |---|---|---|---|
  | Display | 64 to 80 px | 40 px | Serif 400, tracking -0.01em, line height 1.05 to 1.1 |
  | `h1` | 48 px | 34 px | Serif |
  | `h2` | 32 px | 26 px | Serif |
  | `h3` | 20 px | 20 px | Sans 600 |
  | Body | 17 px | 17 px | Sans, line height 1.55 |
  | Small | 14 px | 14 px | Sans |
  | Column labels | 12 px | 12 px | Monospace capitals, tracking 0.04em (table headers only) |
- **The reference's signature lead:** a paragraph opens with a bold sans phrase, then continues on the same line in the serif, in muted colour. On the overview, that's a bold "Osorio Consulting Group." followed by a serif sentence describing the firm and what you can explore. The `h1` must stay plain, so build this by setting the `h1` and the following paragraph to `display: inline` inside a wrapper.
- **Details:** `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs, and tabular numerals in tables and figures.

### Colour

- **Warm neutral ramp:**

  | Role | Value |
  |---|---|
  | Page (paper) | `#faf9f5` |
  | Raised surfaces, active pills, cards | `#f4f2ec` |
  | Hover | `#ebe8df` |
  | Hairlines | `#e3e0d6`, `#d4d0c4` |
  | Muted text | `#6b6861` |
  | Secondary text | `#4a4843` |
  | Ink | `#161614` |
  | Dark band and footer | `#161614`, with ivory text |
- **Accent:** keep Osorio's blue, `#2753c0` (hover `#1c3f96`), for links in running text, focus rings and the primary button. Use it sparingly.
- **Department colours** stay identity accents: small dots or chips beside department names, and avatar backgrounds. Never use them as section backgrounds.
- **Buttons:** 40 px tall with an 8 px radius.
  - Primary: ink background with ivory text.
  - Secondary: surface colour with a hairline border.
  - Arrow icons nudge 2 px on hover.
- **Contrast and theme:** check WCAG AA contrast for every text and background pair you use; muted text must stay at 4.5:1 or more on paper. Light theme only, as today.

### Components

- **Overview hero:**
  - The inline bold-sans-plus-serif lead described above, then the snapshot date.
  - Then a full-width picture panel. There are no photos or videos, so draw an original picture from the data: an SVG field of 1,000 small dots, one per employed person, grouped and coloured by department tint, with the department names labelled.
  - The panel starts inset with a 16 px radius and grows to nearly full-bleed (8 px from the viewport edges, 8 px radius) as it scrolls into view, the way the reference's hero video does.
- **"At a glance" figures:** large serif numbers with small sans labels, in a 4-column grid separated by hairlines; 2 columns on phones.
- **Card rows** (such as the client engagements on the overview):
  - Surface-coloured cards with a 8 to 12 px radius and no shadow.
  - A top line with a small pill and muted metadata (client, dates), then a bold sans title and a short description.
  - Two or three hairline-separated rows, each with a label on the left and links ending in → on the right, such as "Lead partner — Name →" or "Workstreams — 5".
  - A full-width secondary button at the bottom: "Open engagement →".
- **Index tables:** People, Engagements, Systems, Departments, Documents, and the tables inside detail pages.
  - Full width with no card frame, monospace capital column labels, 1 px hairlines between rows, and rows about 52 px tall.
  - The first column in bold sans; long text cut short with a fade, with the full text kept in a `title` and shown on wide screens; numbers right-aligned.
  - Row hover lightens the background.
  - The People list renders its first 100 rows, with a centred "See more ↓" pill that adds 100 more in place. The count paragraph still states the full total.
  - Filters sit in one row above the table, as pill-shaped selects.
- **Facts** on detail pages: a grid of label and value pairs separated by hairlines, 2 columns on tablets and 3 to 4 on desktop. Labels are 13 px and muted; values 16 to 17 px.
- **Detail page header:** small muted breadcrumbs with › separators, then the `h1`, then a subtitle.
  - The person page adds the avatar beside the name: a 112 to 128 px circle on the department tint.
  - Sections below follow the hairline-label pattern.
  - On wide screens, a sticky left column holds the "On this page" index (current section in ink, the rest muted), with the content to its right.
- **Organization tree:**
  - An indented outline with hairlines, and chevrons that turn 90° over 250 ms.
  - It opens and closes smoothly, using `grid-template-rows` from `0fr` to `1fr`, or `interpolate-size`.
  - It keeps the `<details>` and `<summary>` semantics and today's open-state behaviour.
- **Statement of work** (`/documents/:id`): an article page with the 720 px measure, serif headings, an 18 px body and generous spacing. On wide screens the related facts sit in a side column.
- **Search page:** a large full-width serif input, with results grouped by type in the index-row style.
- **Footer:** a near-black full-width band.
  - Left: the wordmark, and one line saying the firm and its data are synthetic.
  - Link groups: Explore (the seven pages) and Data (the release name, the snapshot date and the README). They show as columns on desktop and as hairline accordions on phones.
  - Bottom line: "© 2026 Osorio Consulting Group, a fictional firm".
- **Not found:** a big serif "Not found" (still a plain `h1`), one sentence, and links back.

### Motion: subtle and purposeful, never in the way

- **Scroll reveal:**
  - Sections and cards fade up, opacity 0 to 1 and `translateY` 16 px to 0, over 600 to 700 ms with `cubic-bezier(0.33, 1, 0.68, 1)`, once about 15% of them is in view.
  - Children stagger by 60 ms, capped at 6, and each element reveals once.
  - Build it on one shared IntersectionObserver hook and data attributes.
  - Content must be visible without JavaScript and in the server render: hide elements before reveal only once the client has set an `html.motion` class after hydration.
- **Header:** hides and returns, and the wordmark condenses, as described above.
- **Hero panel growth:** use CSS scroll-driven animations (`animation-timeline: view()`) inside `@supports`. Where that's missing, fall back to a scroll handler, throttled with `requestAnimationFrame`, that sets a CSS variable; failing that, leave the panel static.
- **Hover and press:** 150 to 250 ms transitions on background, colour and arrow nudge, and underlines that grow from the left.
- **Route changes:** scroll to the top, fade the new page in over 200 ms, and move focus to `main`, as today.
- **Figures** may count up once when revealed, in 800 ms or less. The server render shows the final numbers.
- **`prefers-reduced-motion: reduce`:** no transforms, no counting, no growth and no header hiding. Content appears immediately.
- **Performance rules:** animate only `opacity`, `transform` and `clip-path`. Use passive listeners, throttle with `requestAnimationFrame`, and read layout at most once per frame. No scroll-jacking, no parallax text, and no global smooth-scroll override.

### Responsive and accessible

- **Widths:** check 1920, 1440, 1280, 1024, 768, 390 and 360 px.
  - No horizontal page scroll at any width; wide tables scroll inside their own container.
  - Tap targets are at least 44 px, and inputs use 16 px text so phones do not zoom.
- **Focus:** a visible focus ring (2 px accent, 2 px offset) on every interactive element.
- **Semantics:** landmarks (`header`, labelled `nav`, `main`, `footer`), `aria-current` on active links, and `<th scope>` kept in tables. Menus and search work from the keyboard, and colour is never the only signal.

## Phases

Work through these in order. After each phase, run `npm run typecheck && npm test && npm run build` in `apps/explorer/`, fix anything that fails, then commit.

0. **Read and plan.** Read the files named above and this brief. Write `apps/explorer/DESIGN.md`, covering the tokens, type scale, grid, components and motion rules, plus a phase checklist you tick off as you go. It stays afterwards as the design-system reference.
1. **Foundations.** Fonts; colour and spacing tokens; grid utilities; base typography and links; buttons; pills; hairline section labels. Restructure `styles.css` as needed, either as one stylesheet or as a few CSS files imported from `main.tsx`.
2. **Shell.**
   - The new header: desktop pills, condensing wordmark, hide and show, search reveal, mobile overlay menu.
   - The footer, skip link and route-change behaviour.
   - Motion hooks (for example `useReveal` and `useScrollDirection`), with server-render guards and reduced-motion handling.
   - Remove the sidebar and rehome "On this page".
3. **Overview.** The hero (inline lead, date, data-dot panel and its growth), the "At a glance" figures, the client engagement cards, the departments section and the closing dark band.
4. **Index pages.** People (filters, table, "See more"), Departments, Engagements, Systems (tier filter), Documents and Search.
5. **Detail pages.** Person (avatar header, facts, sections), Department, Engagement, Workstream, System, statement of work, the Organization tree and Not found.
6. **Polish.**
   - Tune the motion; test every width; do a keyboard pass, a contrast pass and a reduced-motion pass.
   - Performance: your code should add under about 15 KB gzip to the bundle, fonts aside.
   - No console errors or warnings.
7. **Docs and previews.**
   - Update `apps/explorer/README.md`: the design section and the layout block.
   - Restyle `social/preview-card.html` to the new look, and regenerate `public/og-image.png` with the command in its comment if a headless Chrome is available.
   - Redraw `public/favicon.svg` as the new monogram.

## Check it visually

Use a real browser if your environment has one: Playwright or headless Chrome against `npm run preview`. For each page type, capture 1440×900 and 390×844 screenshots, plus the overview at 1920 px. Then confirm each of these:
- The header condenses, hides and returns.
- Sections fade in.
- The hero panel grows.
- Tables read as hairline lists.
- Nothing overflows.

If you cannot run a browser, say so plainly in your final report instead of claiming the visuals were checked.

## Done means

- Every route looks and behaves as described at every listed width, with no content or feature removed.
- `npm run typecheck`, `npm test` and `npm run build` pass, with no new warnings.
- Reduced motion, keyboard-only use and the no-JavaScript server render all work.
- `DESIGN.md` and the README describe the new system.
- The commits are on `editorial-redesign`, not pushed.
- Your final report covers:
  - what changed in each phase;
  - screenshots, or why there are none;
  - anywhere you departed from this brief, and why;
  - any open questions.
