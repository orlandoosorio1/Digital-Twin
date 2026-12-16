# Osorio Explorer

Explore a fictional consulting firm from a statement of work down to the people and software behind it. Start with [the Fairmont walkthrough](../../README.md#follow-a-loan-balance-from-contract-to-system) or visit `/simulations` for eight interactive exercises. A three-step guide opens on the first visit. Reopen it with **About this project** in the footer.

## Run it

Use Node.js 24.x to match CI and the package engine. The app has its own lockfile. From the repository root, run the following commands, stopping each server before starting the next one.

```sh
cd apps/explorer
npm ci
npm run dev        # development server, normally http://localhost:5173
npm run lint       # focused Hooks, JSX and TypeScript checks
npm run typecheck  # optional standalone check, also included in the build
npm test           # model, rendering, drawings, records and build contracts
npm run build      # check types and write the static site to dist/
npx playwright install chromium --only-shell
npm run test:browser  # production Chromium checks against dist/
npm run test:routes   # extended adoption sweep for every fixed page
npm run preview    # production files, normally http://localhost:4173
```

[ESLint](eslint.config.js) checks Hooks, JSX keys and a small set of TypeScript and control-flow rules. The `typescript` alias supplies the [TypeScript 6 API](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/) required by typescript-eslint. `npm run typecheck` and the build call the `typescript7` compiler explicitly because both packages can install a command named `tsc`.

The browser tests start their own preview on 127.0.0.1 port 4191 and close it afterwards. Run them after a build. The production preview approximates clean paths locally. Verify redirects, response headers and caches on the actual host separately.

## Reading the firm

Source Serif 4 sets headings, large figures, captions and agreements. Archivo carries body text, controls and tables. Paper and stone sit behind ink text. Colour identifies the data. The [design notes](DESIGN.md) describe the grid, interaction and measurement history.

- Drag or zoom the workforce globe to move from department bands to illustrated faces, names and profile cards. On a phone, tap to expand and pinch to zoom. Use the zoom buttons or focus the drawing and try the arrow keys, plus, minus, Enter and Escape.
- The reporting orbit traces a person’s managers and reports. A profile shows the permanent reporting line alongside the client delivery line when applicable. The department shelves and client constellations compare teams on a common scale within each drawing.
- Press `Ctrl+/` to search, Enter to open results and Escape to dismiss. Below 1100 px, Menu opens the site navigation. Records with a contents list show it for three or more section headings.
- People starts with up to 100 matches. **See more** adds the next batch and focuses its first name. Filters stay in the URL. On narrow screens, wide tables arrive as compact records with their column headings preserved for assistive technology.
- In a simulation, hover over a group or focus it with Tab to preview its members on the globe. Moving away restores your zoom. Open the group to see its member list and fit the whole group on the globe.
- Fixed pages are readable without JavaScript. Skip to content and the footer links work even if the main script fails. More rows, filters, searches, interactive drawings and running a simulation require it. Reduced motion keeps the masthead visible, stops automatic rotation and makes zoom changes immediate.

## Pages

| Path | Contents |
|---|---|
| `/` | Workforce, practices and client teams |
| `/people`, `/people/EMP-000006` | Directory, reporting lines, delivery roles and accounts |
| `/organization` | Searchable reporting orbit |
| `/departments`, `/departments/TECH` | Department shelves, staffing, managers, systems and engagements |
| `/engagements`, `/engagements/ENG-003` | Client, leadership, status, workstreams, staffing, milestones, invoices and systems |
| `/workstreams/WS-003-BAL` | Loan balance reconciliation, its roster, leavers and system needs |
| `/systems`, `/systems/SYS-025` | Catalogue, owners, accounts, contracts and dependencies |
| `/documents`, `/documents/ENG-003` | Statements of work from published Markdown |
| `/simulations`, `/simulations?run=S1` | Eight previews and the Pittsburgh exercise |
| `/search`, `/search?q=fairmont` | Name and ID matches by record type |

## Rendering and data

The [build plugin](plugins/prerender.ts) uses [server rendering](src/prerender.tsx) to write 1,135 fixed paths with their own HTML and title. For example, `dist/people/EMP-000006.html` serves `/people/EMP-000006`. [The route registry](src/App.tsx) supplies both the static renderer and the browser. Each page preloads its matched code and shared modules. Documents, engagement records and workstreams share a download. Employee and system records share another, so moving between them reuses both the views and the accounts. [The browser entry](src/main.tsx) waits for that view and its data, then adopts matching HTML with React hydration. A failed download leaves the original record readable. Later navigation keeps the previous page in place while the next one loads. It also preserves the page when a query contains only campaign tags (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term` or `utm_content`). Real filters, search terms, scenario choices, unknown parameters and mismatched paths get a fresh render. Early `#/people` bookmarks are rewritten to clean paths. The build also writes a separate `404.html`.

In the production preview, unknown pages return HTTP 404 with a readable **Not found** page and links home and to search. Trailing slashes, `.html` extensions and `/index` endings redirect to the clean path and keep the query. A missing script or image returns a plain 404. Check the public host separately.

[Snapshot imports](src/data/snapshot.ts) select 15 of the 18 [release 2 CSVs](../../data/2026-12-31-r2/), the manifest and seven agreements. The build reads those files in place. Person and system records preload the account CSV. A simulation loads it when a run opens. The other 70 fixed pages, including the directories, search and simulation library, can start without it. Each tab builds the two account lookups together on first use. A [build-time check](src/data/validateSnapshot.ts) verifies numeric fields, allowed values, keys and references before rendering. The [model](src/data/model.ts) joins records using the [date rules](../../docs/data-dictionary.md). Active assignments require employment, assignment and engagement to cover December 31, 2026.

The [production build guard](plugins/blindBoundary.ts) checks resolved modules against the release allowlist and scans every generated JavaScript chunk for scoring fields. The hand-written exercises show account holders. They exclude propagated outage impact, estimated savings, the scoring engine and the answer keys. See the [scenario guide](../../docs/scenarios.md) for blind-test distribution.

## First-visit script budget

Before splitting the routes, a first visit loaded 1,057,118 B of scripts (222,677 B gzip). The table shows the local production build at `b86909d` and the [limits enforced on each build](plugins/pageAssets.ts). All sizes are bytes. Gzip totals use level 9 for each file separately.

| Visit | Measured raw | Raw limit | Measured gzip | Gzip limit |
|---|---:|---:|---:|---:|
| Overview | 583,081 | 595,000 | 154,999 | 158,000 |
| Other pages without accounts | 583,184 | 600,000 | 154,299 | 158,000 |
| Pages and runs with accounts | 957,519 | 980,000 | 194,829 | 200,000 |

The build counts the entry, matched code and their static imports once per address, adding the account script when needed. In the second group, the simulation library has the largest raw total and Organization the largest gzip total. A direct simulation run has both maxima in the last group.

The first link into another section can take longer while the browser fetches new scripts. In the Fairmont walkthrough, the links to the engagement and workstream reuse the document code. Opening María’s record loads the account data and record views together. The link to the system and subsequent visits reuse them.

## Portraits

[The avatar plugin](plugins/avatars.ts) uses [Pablo Stanley’s Avataaars through DiceBear](https://www.dicebear.com/styles/avataaars/) to generate 1,035 local SVGs. The browser requests portraits for visible records, three faces for the guide and groups of faces as the globe approaches portrait zoom. A fingerprint in `avatars/<version>/` changes when the set changes.

[First-name groups](plugins/firstNames.ts) guide illustration choices only. The snapshot records no gender. Hair, hair colour, skin tone and clothing combinations are unique. Other features vary by employee ID. Appending later IDs keeps earlier assignments stable with the same name mapping, options and artwork versions. [Department colours](src/data/departmentColors.ts) provide the portrait backgrounds.

## Distribution notices

Every page links to `/third-party-licenses.txt`. The [build](plugins/notices.ts) combines the [project license](../../LICENSE), Vite’s list of bundled packages, the installed font licenses and the portrait credit. The Source Serif 4 files identify Adobe and version 4.004. The notice preserves that credit and the reserved name Source alongside Fontsource’s package text. Check the font metadata against [Adobe’s release](https://github.com/adobe-fonts/source-serif/blob/4.004R/LICENSE.md) when updating the files. The artwork uses [Pablo Stanley’s Avataaars](https://www.dicebear.com/styles/avataaars/).

## Deploy

Set the [Vercel](https://vercel.com) project root to `apps/explorer`, use Node 24 and include source files outside that directory so the build can read release 2 and the root license. [Hosting settings](vercel.json) define clean paths, trailing slash redirects and immutable caching for fingerprinted assets and portraits.

[The local preview](plugins/preview.ts) mirrors the configured HTTP headers. Fingerprinted files under `assets/` and `avatars/` are immutable for a year. The HTML, share image, icon, notices and discovery files revalidate. The content security policy allows local scripts, fonts and connections, blob portraits and inline style attributes. It blocks framing, so link directly to the site. Test policy changes in report-only mode before enforcing them. The [build check](plugins/headers.ts) hashes the inline arrival script after newline normalization. Review any change before updating that hash in `vercel.json`.

[Page metadata](src/metadata.ts) describes each fictional record. The build uses `SITE_URL` first, then Vercel’s `VERCEL_PROJECT_PRODUCTION_URL` for each page’s canonical URL, preview and [share image](public/og-image.png). Rebuild after a domain change. With neither set, local builds use a relative image and omit absolute canonicals, `og:url` and the sitemap.

With a configured origin, `robots.txt` points to `sitemap.xml` with 99 fixed addresses. The 1,035 individual employees and the unfiltered search form remain accessible with explicit `noindex` and stay out of the sitemap. Crawlers can still fetch those pages to read the directive. Filters and campaign tags share their fixed page’s canonical address. [The build helper](plugins/discovery.ts) escapes metadata for HTML and XML.

On a hosted preview, check the actual responses with GET and compare them with the [routing](browser/hosting.spec.ts), [discovery](browser/discovery.spec.ts) and [header](browser/headers.spec.ts) tests.

- Open `/departments/TECH/?utm_source=portfolio` with scripts off. The redirect should keep the query and land on Technology Consulting. Check that `/people/EMP-000006` loads directly with `noindex`.
- Request an unknown address, an absent employee and a missing script. Each should return 404. Check that the page links home and that the script request never succeeds with HTML.
- Confirm the canonical host, share card, sitemap and notices. Check the cache headers after a new build, zoom to portraits, run a simulation and look for policy violations in the browser console.

To regenerate the picture, run the dev server and open [the card source](social/preview-card.html) at `/social/preview-card.html`. Capture the viewport at 1200 × 627, scale 1, after the local mark, SVG globe and fonts finish loading. Save it as `public/og-image.png`.

[LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) can refresh a published preview.

## Code map

- [Pages](src/pages/) contain the route views, including Simulations. [Components](src/components/) include the masthead, guide, shelves, reporting diagrams, simulation scene and shared tables.
- [EmployeeField](src/components/EmployeeField.tsx) and [ReportingOrbit](src/components/ReportingOrbit.tsx) own their cameras, gestures and selections. Their [canvas helpers](src/components/canvas/) schedule frames, size the drawing surfaces, manage portrait tiles and paint each scene. [GlobeCard](src/components/GlobeCard.tsx) and [OrbitPanel](src/components/OrbitPanel.tsx) keep the record links and controls in HTML.
- [Data](src/data/) contains the parser, model, lookups, labels and simulation previews. [Geometry](src/geometry/) contains the sphere, orbit, constellation and reporting layouts. [Tests](src/test/) exercise these together with the rendered pages.
- [The entry](src/main.tsx) imports the ten [stylesheets](src/styles/) in cascade order. The welcome guide, simulation workspace and library rules precede the foundation and page styles.
- [Plugins](plugins/) build the HTML and portraits. [Public files](public/) include the concentric-circle favicon and share image. [Social](social/preview-card.html) contains its source.
