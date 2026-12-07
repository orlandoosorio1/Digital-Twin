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
| `/` | The firm at a glance, its engagements and departments |
| `/people` | Directory of everyone, filterable by department, office and status (filters are in the URL) |
| `/people/EMP-000006` | One person: role, line and delivery reporting, accounts, owned systems and the systems their work needs |
| `/organization` | Line-reporting tree from the managing partner down |
| `/departments`, `/departments/TECH` | Departments; one department's headcount, managers, systems and client work |
| `/engagements`, `/engagements/ENG-003` | Engagements; one engagement's client, leadership, status, workstreams, staffing, milestones, invoices and system needs |
| `/workstreams/WS-003-INT` | One delivery team: roster, leavers and system needs |
| `/systems`, `/systems/SYS-008` | System catalog; one system's owner, accounts, dependents, contract and dependencies |
| `/documents`, `/documents/ENG-003` | Statements of work, rendered from the published Markdown |
| `/search?q=fairmont` | Matches on names and IDs, grouped by type |

URLs are clean paths, so any page can be linked to and shared. The host must answer every page path with `index.html` and let the app pick the page: [`vercel.json`](vercel.json) does this on Vercel, and `npm run dev` and `npm run preview` do it locally. Links in the old `#/people` form, from early builds, are rewritten to the clean form when they open.

## Deploy

The explorer is a static site, deployed with [Vercel](https://vercel.com) from this repository. [`vercel.json`](vercel.json) holds the build settings, the rule that sends every page path to the app, and long-lived caching for the fingerprinted files in `assets/` and `avatars/`.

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
  data/        CSV parsing, typed model, date rules, labels, department colours, search, statement-of-work parsing
  components/  Layout, links between records, breadcrumbs, fact lists, avatars and menu icons
  pages/       One component per page
  test/        Unit tests, checks against the published figures, page rendering and avatar uniqueness
  styles.css   The whole design: colours, type, spacing, cards, sidebar and top bar
plugins/       Build steps: the employee avatars and the first names they follow
public/        Files served as they are: the favicon and the link-preview picture
social/        The source of the link-preview picture
vercel.json    Vercel build settings, page routing and caching
```
