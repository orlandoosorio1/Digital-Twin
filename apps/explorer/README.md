# Osorio Explorer

A web app for browsing the Osorio Consulting Group snapshot: its people, reporting lines, departments, client engagements, workstreams, systems and statements of work. Every name links to its own page, so you can follow a client agreement down to the people and systems doing the work.

## Design

Register alternates white tables with deep fields for the workforce, reporting orbit, team constellations and record headings. The masthead, twelve-column grid and numbered sections keep the directories and records in the same order. Self-hosted Archivo Variable expands for the figures and narrows for table heads. Literata sets the captions and agreement text. Portraits and rules carry the department or lead practice colour.

Start the preview on port 4180 and [open the review selector](http://localhost:4180/?review). [Ultramarine](http://localhost:4180/?colourway=ultramarine) is the default. [Bottle green](http://localhost:4180/?colourway=green) and [Aubergine](http://localhost:4180/?colourway=aubergine) use the same data and interactions. The selection survives navigation and reloads in this tab. Append `?review` on any page, or `&review` after existing filters. The [comparison captures](../design-studies/screenshots/colourways/) include Overview, Organization, ENG-003 and EMP-000006.

The overview illustration is a slowly turning globe with one dot for each employed person, each department a band as tall as its share of the firm, with the counts and names below. Pointing at a dot or a name highlights that department in both. Scroll over the globe to zoom in toward the cursor, drag to turn it, or click to come one step closer; its + and − buttons do the same. Closer in, the dots become faces, then gain names, then a card with the person’s title, department and office; click a face there to open their profile. With the globe focused, plus, minus, the arrow keys, Enter and Escape work too. On a phone, tap the globe to explore it full screen: drag to turn it, pinch or tap to come closer, tap a face for their card and again to open their profile, and Close to return.

The masthead slides away as you read down the page. Sticky table headings move with it. Press `/` to search, Enter to open the results, or Escape to dismiss the field. Below 1100 px, Menu opens a keyboard-accessible overlay. Pages with three or more sections have an “On this page” index. On wide screens it runs across the record. On smaller screens it opens in place.

The [proportion report](../design-studies/proportion-report.md) compares each page type at seven viewport sizes. The [design notes](DESIGN.md) describe the seven type sizes, 8 px spacing scale and first-screen checks.

The People directory opens with 100 rows. **See more ↓** adds the next 100, moves keyboard focus to the first new row, and the count shows the full filtered total. Below 1100 px, wide tables reflow into compact records and preserve the table headers for assistive technology. A local scroll area keeps wider content accessible before scripts load. The overview draws each client engagement as its team, one dot per person in the colour of their home practice; pointing at a team turns the practice key to its headcounts. Each person’s page draws their two lines: line management from the managing partner down to them and, for people on client work, the line directing that work, from the engagement’s accountable partner through its delivery lead, their workstream lead and their delivery manager. The lines run side by side through the people they share and part where they differ; every card links to that person.

Reduced motion keeps the masthead visible, the globe still, its zoom immediate and the content immediately readable. The build renders every page with a fixed address to HTML, so pages read before the script arrives, and without it; the browser then adopts that HTML in place. The render tests exercise the same route components in Node.

See [the design system](DESIGN.md) for the type scale, spacing, components and interactions. The [browser screenshots](social/screenshots/) cover every page type at desktop and phone sizes, the globe’s faces, its card and its full-screen phone mode, the reporting orbit with a person chosen, the engagement constellations, and a person’s two lines.

## Run it

Node.js 22.22 or newer.

```sh
cd apps/explorer
npm install
npm run dev        # http://localhost:5173
npm test           # data checks, plus a render of every page for every record
npm run build      # static site in dist/, every page pre-rendered to HTML
npm run preview    # serve dist/ as Vercel does: http://localhost:4173
```

## Pages

| URL | Shows |
|---|---|
| `/` | The firm at a glance, its engagements and departments |
| `/people` | Directory of everyone, filterable by department, office and status (filters are in the URL) |
| `/people/EMP-000006` | One person: role, their reporting and client-work lines drawn together, accounts, owned systems and the systems their work needs |
| `/organization` | Reporting orbit: everyone on rings around the managing partner, to zoom, search and trace a line of managers |
| `/departments`, `/departments/TECH` | Departments; one department's headcount, managers, systems and client work |
| `/engagements`, `/engagements/ENG-003` | Engagements; one engagement's client, leadership, status, workstreams, staffing, milestones, invoices and system needs |
| `/workstreams/WS-003-INT` | One delivery team: roster, leavers and system needs |
| `/systems`, `/systems/SYS-008` | System catalog; one system's owner, accounts, dependents, contract and dependencies |
| `/documents`, `/documents/ENG-003` | Statements of work, rendered from the published Markdown |
| `/search?q=fairmont` | Matches on names and IDs, grouped by type |

URLs are clean paths, so any page can be linked to and shared. The build writes each page with a fixed address as its own file, such as `dist/people/EMP-000006.html`, with that page’s content and tab title ([`plugins/prerender.ts`](plugins/prerender.ts), [`src/prerender.tsx`](src/prerender.tsx)). The host serves that file at `/people/EMP-000006`, and answers any other path, such as an unknown ID, with the app shell `app.html`, which shows Not found. [`vercel.json`](vercel.json) does this on Vercel and `npm run preview` does it locally; `npm run dev` serves the shell for every path. Filtered lists and search results depend on the query string, so the app draws them in the browser over the unfiltered page. Links in the old `#/people` form, from early builds, are rewritten to the clean form when they open.

## Deploy

The explorer is a static site, deployed with [Vercel](https://vercel.com) from this repository. [`vercel.json`](vercel.json) holds the build settings, clean URLs for the pre-rendered pages, the rule that sends any other path to the app shell, and long-lived caching for the fingerprinted files in `assets/` and `avatars/`.

To set it up once:

1. In Vercel, add a new project and import this GitHub repository.
2. Set **Root Directory** to `apps/explorer`. Leave **Include source files outside of the Root Directory in the Build Step** on: the build reads the published data from `data/` at the repository root.
3. Deploy. Every push to `main` then updates the live site, and every pull request gets its own preview address.
4. Under **Settings → Domains**, add the custom domain, for example a subdomain of your own site. If Vercel manages that domain's DNS it is set up for you; otherwise Vercel shows the record to add.

### Link previews

When the site is shared on LinkedIn or elsewhere, the preview card shows the title and description from [`index.html`](index.html) and the picture [`public/og-image.png`](public/og-image.png). Link previews need the picture's full address, so the build fills it in: it uses the `SITE_URL` environment variable when set, and otherwise Vercel's production domain (your custom domain once added, else the `vercel.app` address). Redeploy after adding a domain so the address updates. The picture is drawn from [`social/preview-card.html`](social/preview-card.html), which says how to regenerate it.

To check a preview before posting, paste the address into LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/). It also refreshes LinkedIn's cached copy after a change.

## How it reads the data

The app imports the release 2 CSVs, manifest and statements of work directly from [`data/2026-12-31-r2`](../../data/2026-12-31-r2/) at build time ([`src/data/snapshot.ts`](src/data/snapshot.ts)). Nothing is copied or converted on disk, so the explorer always shows exactly what was published. [`src/data/model.ts`](src/data/model.ts) types every record and builds the lookups the pages share, applying the data dictionary's rules: a period includes its start date and excludes its end date, and an assignment is active only while it, the employment and the engagement all cover December 31, 2026.

The explorer shows recorded facts only. It never reads `scenarios/` or the answer key, and it shows no savings figures or outage estimates, so it can sit beside a system under test without giving answers away.

## Avatars

Each person's profile shows an illustrated avatar on a circle in their department's colour. The faces use [Avataaars](https://avataaars.com/) by Pablo Stanley (free for personal and commercial use), assembled by the open-source [DiceBear](https://www.dicebear.com/) library and kept to business dress.

- **Made at build time, not stored.** [`plugins/avatars.ts`](plugins/avatars.ts) draws one small SVG per person during `npm run build` (and on request in `npm run dev`) and writes it to `dist/avatars/<version>/<employee ID>.svg`. Nothing is committed: every build draws them again, the same way. DiceBear runs only during the build, so the app download does not grow, and a page fetches only the faces it shows (about 2 KB each, compressed).
- **Faces follow first names.** The data records no gender, so [`plugins/firstNames.ts`](plugins/firstNames.ts) lists every first name in the firm as feminine (560 people), masculine (407) or unisex (68: names such as Jordan, Robin and Sam, and Vietnamese names such as An and Minh). Each group has its own hairstyles; only masculine faces may have a beard, and unisex names get an afro or a shaggy cut, which read either way. A test fails if the data gains a first name that is not listed, and until it is added the build draws that person as unisex and warns.
- **One of a kind.** Left to chance, some people would share a picture. So the four most visible features, hairstyle, hair colour, skin tone and clothing, are dealt out: each person gets a combination no one else has. Eyes, eyebrows, mouth, clothing colour, beards and glasses then vary with the employee ID. A person keeps their face when people are added later.
- **Chosen features.** Blazers, collars and plain shirts in muted colours; natural hair colours and the five natural skin tones; friendly expressions only; clear glasses but no sunglasses or eyepatch; no hats, hijab or turban, since features are dealt out rather than chosen for the person. Hair colours that nearly match a skin tone are not paired with it, as flat hair that close to the skin reads as a bald head.
- **Cached for good.** The folder name is a fingerprint of every picture, so it changes whenever any face changes. That lets browsers keep the files indefinitely ([`vercel.json`](vercel.json)).
- **Department colours** live in [`src/data/departmentColors.ts`](src/data/departmentColors.ts). The six client practices use a palette checked for colour-blind readers; a colour always appears beside the department's name, never alone.

## Layout

```
src/
  data/            CSV parsing, typed model, date rules, labels, department colours, search and agreements
  components/      Masthead, footer, section index, motion hooks, employee globe, orbit, constellations, a person’s lines, tables, facts and record links
  pages/           Route components for the overview, directories, records, reporting orbit and search
  test/            Data, page-rendering, pre-rendering, editorial content and avatar tests
  prerender.tsx    Server rendering of every fixed page, used by the build
  foundation.css   Local fonts, colours, typography, spacing, controls and focus styles
  styles.css       Responsive masthead, mobile menu, search, section navigation, footer and shared motion
  overview.css     Employee globe, figures, engagement constellations and closing band
  directories.css  Index rows, filters, incremental lists and search results
  records.css      Record sections, profiles, facts, a person’s two lines and agreement articles
plugins/           Build-time employee avatars, first-name mapping and page pre-rendering
public/            Monogram favicon and generated share image
social/            Share-image source and production-preview screenshots
DESIGN.md          Register design and interaction reference
vercel.json        Vercel build settings, routing and caching
```
