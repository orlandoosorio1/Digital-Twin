# Osorio digital twin · Repository audit

**Read-only review of `a1bc014` · December 15–16, 2026 · No fixes applied**

[Summary](#1-summary) · [Measurements](#2-baseline) · [Findings](#3-findings) · [Files](#4-removal-list) · [Structure](#5-proposed-structure) · [Code](#6-redundant-code) · [Speed](#7-speed) · [Checklist](#8-best-practice-checklist) · [Commits](#9-implementation-plan) · [Decisions](#10-decisions-for-the-owner) · [Limits](#11-not-checked)

## 1. Summary

**Files.** Archive the superseded study project, old Explorer captures and name-catalog workbook. Together they account for **153 of 319 tracked files, 26,794,686 bytes (26.795 MB, 92.68%)**. That reduces checkout weight, with essentially no effect on visitor transfer or existing history. Keep both data releases, `data/names.csv`, all portrait inputs, tests and the five tracked briefs. Refresh the live share card. A sixth, untracked brief was present before the audit and remains untouched. See F1–F8.

**Structure.** Keep one self-contained Explorer installation and the present Python pipeline. Move the dated briefs and archive references to docs. Defer code moves until they help with an actual change. Separating numerical layout, snapshot queries and the ten-sheet cascade is most valuable just before route splitting. Keep the cross-page tests together. The two large canvases merit smaller controllers with explicit cleanup and separate interaction policies. See S1–S4.

**Redundant code.** Two unmatched CSS groups, an unconsumed class modifier and one spare Python import are safe cleanup candidates. Keep the 31 declarations used only in their own modules and consider dropping their export modifiers. The Overview globe and reporting orbit share enough setup to justify small helpers. Share the small pieces after testing interrupted gestures, late fonts, navigation and reduced-motion changes. Preserve the independent Python calculations. See C1–C11.

**Speed.** The build emits **1,057,388 B of JS, 222,261 gzip and 177,998 Brotli**. CSV text is 57.81% of raw JS. On a 5 Mbit/s phone profile with the guide already seen, Engagements scored 0.6620 CLS. The table switch accounted for 0.6324. Prioritize that, unnecessary remounts, repeated portrait draws, avoidable table writes and late fonts. Deferring account rows and code for other routes could trim an estimated **452–467 KB raw and 62–68 KB gzip** on Overview. That corresponds to about **100–110 ms of transfer at 5 Mbit/s** and separately **35–40 ms of CSV work** on the throttled phone. No split was implemented or timed. The actual LCP gain could be zero. A campaign-only query also cost 84–105 ms of phone React startup on Overview versus clean controls. These gains overlap and depend on the entry URL. See P1–P12.

**Best practice.** The two main workflows passed, as did 115 Explorer and 29 Python tests locally. All 1,135 fixed pages retained their main content in US English and the production bundle passed the blind-test checks. The most consequential gaps are an access-preservation claim that includes cancelling a service with 38 current holders, locale-dependent hydration failures on **168 distinct addresses**, and keyboard focus escaping behind a full-screen drawing. A recruiter will also find an old app description before seeing any of that engineering. Lead with one verified chain from Fairmont's agreement to the delivery team and its systems. See B1–B16 and D1–D6.

### Ten recommendations by value for effort

| Rank | Recommendation | Why first |
|---:|---|---|
| 1 | Correct the two READMEs and date the design notes · D1–D3 | An immediate, verifiable portfolio story. One concrete walk runs from ENG-003 through WS-003-BAL and EMP-000006 to SYS-025. |
| 2 | Agree on the meaning of S7 and the wording of S4 · B1, D4 | The current \$391,860 lower case includes a \$120,000 cancellation. Equivalent capabilities would mean \$271,860 for these proposals. The billing model predicts invoice issue dates only. |
| 3 | Make ordering deterministic across locales · B2 | Eliminate the cause of 184 confirmed React replacements in the three-locale sweep. |
| 4 | Render the established narrow-table layout from the start · P12 | All 18 phone probes on six pages recorded a shift on reflow. The three largest single shifts were 0.6324, 0.5030 and 0.3662. |
| 5 | Keep full-screen focus visible and restore the existing no-script links · B3–B4 | Six keyboard paths reached covered controls. The phone’s unenhanced navigation disappears. Check control names and secondary targets in the same review. |
| 6 | Correct the tile cache comparison and skip inapplicable table labels · P5, P3 | Small changes with up to 457 repeated draws and 3,096 cell writes at stake in measured cases. |
| 7 | Preserve shared-link HTML and scope its labels · P11, C11 | All 54 campaign-only visits remounted. Four of four Simulations → SYS-002 transitions briefly reused the old page’s headings. |
| 8 | Stabilize the existing serif fallback · P4 | At 1440 × 800, Overview and profile median CLS reached 0.1083 and 0.1384. Delayed responses isolate the face responsible for each. |
| 9 | Update the share card and archive historical files · F1–F5 | Match the current project at the first shared link. Remove 26.795 MB from the working tree after approval. |
| 10 | Serve actual 404s, ship notices and test headers · B6–B7, B14 | Address the public release gaps. Live host checks are deferred. |

**Scope note.** The report discusses answers. Distribute only the intended release and prompts for a blind exercise. The measurement ledger and file register are collapsible. The findings table is the index for deciding which batches to authorize.

## 2. Baseline

### Scope, reproduction and interpretation

Observations span December 15–16, 2026 UTC. I used the owner’s Windows checkout, existing dependencies, default local production build and installed Chrome. **E** means `apps/explorer` and **S** means `apps/design-studies`. Unprefixed app paths use E, or `E/src` for named components, pages and sheets. R1 is `data/2026-12-31` and R2 is `data/2026-12-31-r2`. Numbers are logical bytes unless marked transfer, MB are decimal and MiB are binary. Confidence is high for counts, command results and those files’ contents. Local times are medium-confidence samples of this machine. Projections are estimates. No fix was applied.

`git log --all --oneline --decorate` showed 105 commits from `9c40f03` to `a1bc0140b3797cd04718e2b8de08452d05372cfe`, with HEAD on main, origin/main and origin/HEAD together. The initial prototype was retired in `40ccd1a` and the present data foundation arrived in `b5e5b37`. The older project-review brief predates `eef8558`, `8c240c3`, `02bf450`, `ecebded`, `0eb9104`, `bc7cfbe` and `a1bc014`. I treated dated briefs as provenance. In particular, portraits, animated arrivals and the new guide and simulations are real dependencies.

- **Publish** `config/company.json` + `data/names.csv` → workforce, portfolio and staffing. R2 adds operations. Both emit CSVs, seven agreements and a manifest. `--check` compares. See `scripts/generate.py:25–78,111–137`.
- **Validate** Run unittest discovery, generator checks with hash seed 1 and two independent temporary builds per release with seeds 17 and 203. Compare every exported byte and regenerated `docs/verification.md`. `tests/test_operations.py:453–481` compares parsed JSON, rendered Markdown and specified expectations from the scenario engine. The five input directories are a contract. The verifier does **not** regenerate the Python sources, company configuration or every supporting document. See `scripts/verify.py:14–44`.
- **Browse** tsc then Vite. Snapshot files → typed model and indexes. Employee IDs and names → versioned SVGs. `src/prerender.tsx:13–40,54–58` runs the same App in a MemoryRouter. Nine fixed entry routes + 1,035 people + 13 departments + 7 engagements + 34 streams + 30 systems + 7 agreements = 1,135 fixed pages. See `E/package.json:10–16`, `vite.config.ts:35–58`, `plugins/{avatars,prerender}.ts`.
- **Adopt** The browser rewrites legacy hashes, compares `data-route` to the path, reads section labels and hydrates matching query-free HTML. Any query or mismatch creates a new root. The JS entry still imports the full company and every page. See `index.html:25–38`, `src/main.tsx:14–42`, `src/App.tsx:19–41`.
- **Ship** GitHub runs Node 24 checks for changes to E, R2 or its workflow, and Python 3.12 for all main pushes and PRs. The jobs verify independently. Per owner, Vercel builds main from E, needs the outside-root R2 data, installs via npm ci, runs npm run build and serves dist with clean URLs. GitHub does not upload a site. No S deployment or generation of the public CSVs by Vercel. See `.github/workflows/{explorer,verify}.yml`, `E/vercel.json:3–18`, `E/README.md:55–62`.

### How to read the measurement ledger

**Local gates passed.** Typecheck took 0.941 s, Explorer tests 13.142 s, the production build 7.592 s and the Python verifier 4.215 s. The output was 36.49 MB, with 23,410 B median fixed HTML. The ledger combines commands, every asset and mapped module, 342 core cold loads, 108 campaign controls, 66 bandwidth-limited loads, separate diagnostics, drawing observations and all 1,135 HTML sizes. Use the route, slice or method name to find a row.

- **T** — Windows 10.0.26300 x64, Intel Core i7-10750H 2.60 GHz, 12 logical CPUs, 16,919,126,016 bytes RAM. Node 24.12, npm 11.6.2, CPython 3.14.6 through `scripts\python.cmd`. PowerShell elapsed wall time, including command startup. Installed dependency trees, no reinstall. Vitest result cache disabled to avoid a cache write. The second build put hidden source maps in a fresh OS temporary directory, outside the project.
- **G, D, W** — `git ls-files -s -z`, `git ls-files --eol`, `git log --format=... --no-renames --name-only HEAD`, byte lengths checked against indexed blob IDs with LF normalization as needed. Node recursively enumerated dist, used zlib gzip level 9 and Brotli quality 11, counted literal tags and checked href/src resolution including query strings, fragments, IDs, label and ARIA references. One static pass focused on these specific checks. Percentiles use a sorted order statistic. W compares output modification timestamps between first and last files or from `app.html` as identified in `plugins/prerender.ts:43–70`. This bounds a phase and includes writes. It is not CPU profiling.
- **M** — Compared SHA-256 of both generated JS files. Decoded generated columns with installed `@jridgewell/trace-mapping`. Counted UTF-8 spans to the next mapping, first isolating exact R2 bodies, including multiline literals, and the manifest object. Data lengths are exact. Interleaved minified module boundaries are estimates. `npm/` abbreviates `node_modules/` and `npm/router/` is `node_modules/react-router/dist/production/lib/`. A slice’s gzip delta is whole-script gzip minus re-compressed remaining byte spans in memory. No altered script was built, served or executed. Delta estimates exclude split overhead. Never sum overlapping cuts.
- **N** — Node’s `performance.now()` around the original TypeScript functions, using Node type stripping and extension resolution in memory. Read the 15 exact raw files in `snapshot.ts`, 7 SOWs and manifest separately. The cold sample uses 15 processes excluding import and disk I/O. Warm median after 6 calls. Queries use the same constructed singleton via an in-memory module binding. Batches report time per named operation. The JSON comparison times only the existing arrays. A runnable model would still require Maps and functions.
- **L** — `npm.cmd run preview -- --host 127.0.0.1 --port 42671 --strictPort`. Playwright Core from S, headless installed Chrome 159.0.8154.59. No artificial network delay. New context per run, service workers blocked, CDP HTTP cache disabled, English (US), 1× DPR, normal motion. **W** in a screen code means 2133 × 1012, **D** 1440 × 800, **P** 390 × 750 with touch/mobile emulation and 4× CDP CPU slowdown. **N** before a screen means new visitor including the first-visit dialog. **R** means the same cold cache, only `osorio.welcome.seen=1` present. Three serial repetitions per combination, varying order, 19 URLs. The four additions are the Documents list, unopened Simulations, empty Search and the largest system record.
- A load row’s **first group** is median LCP in ms / unitless CLS / blocking ms after FCP / blocking ms from navigation / FCP ms. Chrome PerformanceObserver recorded the last LCP, maximum layout-shift session excluding recent input, and the part of each long task beyond its first 50 ms. The post-FCP window stopped after ≥5.1 s quiet following paint, React commit, requests and long tasks, capped at 15 s. This is a lab approximation of [total blocking time](https://web.dev/articles/tbt). Lighthouse uses its own interactive cutoff. The navigation column makes long tasks before first paint visible. No field percentiles.
- The **second group** is JS streaming parse wall time / module evaluation wall time / React startup / CDP ScriptDuration, all ms. Eight of 342 traces lacked a streaming thread CPU duration. All 342 had wall duration, so this column consistently uses wall time. Trace events `v8.parseOnBackground` and `v8.evaluateModule` cover the single module. Lazy function parsing can occur later. The background thread is not equivalent to throttled main-thread time. React startup runs from the mount entry’s first root lookup to the first commit observed through the React DevTools hook. **H** is adoption and **C** is a fresh render. This interval includes scheduling and layout effects, excludes the earlier import/model work, and measures the application boundary. ScriptDuration was sampled 2.00–3.16 s after navigation and includes early animation. These metrics overlap. Trace and observer overhead is included.
- **Network** is median request count / portrait requests / total transfer B, then document / CSS / JS / fonts / portraits / favicon in B. CDP `Network.loadingFinished.encodedDataLength` includes HTTP overhead. Per-column medians can differ from a sum. **A** means Archivo Latin standard normal, **R** Source Serif 4 Latin optical normal, **I** Source Serif 4 Latin optical italic. Exact filenames are in the same ledger. Static compression uses stronger settings than local HTTP. Do not infer a production CDN encoding from either.
- **Draw** — Same three cold screen profiles with the welcome flag set, no tracing and a new context. I observed three arrivals and one trusted keyboard interaction per arrival. I timed the actual requestAnimationFrame callbacks that cleared a connected canvas. Reported pairs are medians across runs of within-run median / p95 in ms. The **second column** is frame interval · callback time over the first 1.45 / 1.73 / 1.92 seconds of active Overview / Organization / Departments. S1 has no entrance loop. It uses intervals between clears on selection and elapsed clear-to-next-microtask as a drawing-plus-commit proxy. Team SVG uses an independent frame sampler during `data-arrival=growing`. These samples measure main-thread cadence and callback cost. They exclude GPU completion and actual displayed frames.
- **Third column** on Draw rows is one settled window per screen and drawing, 10.001–10.016 s, starting at least 0.78 s after S1 mount, 2.9 s for teams and 2.65 s elsewhere. In order, count of canvas clears / CDP TaskDuration / ScriptDuration / ThreadTime / ProcessTime deltas (ms), followed by settled callback median / p95 if still moving. Team measurements include the whole Overview with its main globe scrolled out. TaskDuration divided by elapsed is a main-thread busy fraction. ThreadTime is thread CPU. ProcessTime includes other renderer activity and **the throttle itself**. Even idle P recorded about 10 s of process CPU. Do not compare this last value across device profiles or treat it as energy usage. A static reference scan briefly overlapped portions of the drawing series. These are approximate lab costs.
- **Fourth column** on Draw rows is three single-interaction [Event Timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/observe) samples in ms → median and React commit count. Globe and orbit use `=` for zoom in, shelves and teams use Tab to focus the next link and emphasize it, S1 uses Enter to select a person. Threshold 16 ms, longest event with interaction ID, browser rounding to 8 ms. These are **local INP proxies** for the specified actions. [Field INP](https://web.dev/articles/inp) spans a visit and cannot be inferred from three test interactions. The last two pairs, where present, are the action frame interval and callback time, median / p95. The ten-second and interaction windows are distinct.
- **V** — Additional independent performance passes. Profile rows use Chrome CPU sampling at a requested 450 μs interval. Mapped each frame’s start to original source and summed sample deltas once per stack containing `csv.ts` or `model.ts`. The CSV and Table columns are inclusive subsets or separate components. Sampling, source maps, JIT and emulated slowdown make these estimates of main-thread attribution. Warm-up and workload vary. Cell rows time the first to last `td.dataset` read in a commit and count mutations. This upper bound includes observation overhead. I also recorded the largest element’s nearest dialog ancestor independently. Font rows postponed selected local WOFF2 requests by 950 ms without changing the response or app. “Before” and “after” sum eligible shifts either side of the delayed response. Total CLS uses the maximum session.
- Portrait rows cover keyboard zoom steps on the active globe. I logged same-site resource sizes, blob image `src` to `load` intervals, and drawing a decoded image into a detached tile, distinct from drawing that tile on screen. These load times include queueing, parsing and decoding and can overlap. The per-visit span runs from the first source assignment to the last load. The extra DPR experiment used the owner’s CSS size with deviceScaleFactor 1 and 2 and compared source and pixel size for every tile within each step. Timing wrappers report invocation cost, excluding deferred GPU work.
- Visibility rows count cleared canvas frames or team frame samples at two instants after a drawing left the viewport, then in a separate D-sized tab test after switching to a second tab. Each tested at 1× CPU. I checked bounds and `document.visibilityState`, then returned. I used an isolated Chrome context via CDP for this last test because Playwright’s normal focus emulation kept reporting visible. Counts refer to running pages and include any unrelated work on them.
- The HTML rows use `*` only to denote a route family. Consecutive EMP ranges list the individual raw sizes in ascending numeric order. An individual page size describes its file. A visitor requests only their own page on a hard load.
- **Pointer** — Same Event Timing method with one primary click W / D or tap P. Center of the globe, center of the orbit (pick on desktop, zoom by touch), first shelf link, a projected outlined member in S1, first team link. Three fresh contexts each. Commit counts cover the following 1.3 s, including transitions. Where a trusted click had no qualifying event I show n/r and two repeats. D drags used 40 steps across 80 × 20 CSS px. In the separate decode test I captured the app's sized SVG blobs in memory, assigned fresh object URLs and awaited each image's decode sequentially. Reduced motion gives a stable destination with no intervening poses. Excludes fetch and drawable tile creation.
- **X** — Functional samples use the same local production output and Playwright, 1× CPU unless specified. I checked the original `main` at the root lookup and compared it to the live node at least 55 ms after the first React commit. The full locale sweep used two separate D contexts per locale with warm resources within each, reduced motion and the guide flag. Durations there cover the entire sweep. I also checked static HTML with scripts disabled, both motion preferences, trusted mouse, keyboard and emulated touch events, and used `elementFromPoint` for physical hit areas. Accessibility checks used axe-core 4.14.1 read in memory from the existing npm cache. Formal accessibility conformance remains unverified.
- **X · styles** — CDP `CSS.startRuleUsageTracking`, taking coverage deltas across document changes, then de-duplicating and merging intervals by offset into the sole production stylesheet. D and phone at 1× CPU, all page types with normal motion and extra simulation interactions with both preferences. A preliminary selector error in my harness was corrected before counting the scenario interaction outcomes. Coverage alone cannot prove a negative. Contrast calculations used the WCAG sRGB luminance formula with foreground alpha applied over each specified solid background.
- **X · data** — Independent in-memory standard-library reads of the snapshots, the agreed config and the published keys. The individual counts, comparisons and outcome fields are in B1. Agreement with the key demonstrates reproducibility under the defined assumptions. It does not establish that the question describes the right quantity.
- **Campaign** — A separate paired L comparison of three addresses with and without `?utm_source=portfolio` at both guide states and all sizes. Same hardware, throttling, observation method and column order as L. Three cold contexts per cell, 108 additional loads. All included a streaming parse wall span. Two lacked streaming thread CPU duration. I also compared original and committed main node identity. Never pool those medians with the core matrix.
- **5M** — As L, with CDP network emulation at 625,000 / 125,000 bytes per second down / up and 50 ms latency. Three cold visits per cell, D and P for Overview, People and SYS-002, plus P on five other addresses, both guide states, 66 additional visits. All 66 returned 200 with complete requests and no failures, external calls or logged errors. ScriptDuration sampled at 2.96–3.73 s. The second set of 5M rows uses Resource Timing, with times in ms from navigation unless specified. JS is request discovery / first response byte / last response byte / background streaming CPU duration in ms. Fonts is first discovery / last response end. React is root lookup / first commit. Tags identify each run’s final LCP element. Streaming wall duration includes waiting for transfer.
- **Grid** — Separate diagnostic, 33 cold 5M visits at P with the guide seen. Three per table-bearing example. On the first root lookup and again at least 1.25 s after load I read the first table’s bounding box, row display and generated caption. These reads can force layout. Column counts in DOM order use a dash for no column header. Next are first table y and width × height before → after. Times are median FCP / first read / first observed `data-columns` mutation, in ms. I counted a shift only if the PerformanceObserver sources named TBODY within 50 ms of that mutation. The score is that event’s value, with lag in parentheses. The separate 5M load matrix has no geometry reads. No app code, content or CSS was changed.

<details>
<summary>Open the measurement ledger · 622 rows including all emitted assets, modules and individual page sizes</summary>

| Check, route, module or file | Result or timing groups in the order above | Breakdown, comparison or network transfer | Method, count or observations |
|---|---|---|---|
| Check · Explorer | `npm.cmd run typecheck` · 941 ms | Pass · TypeScript 7 | T · 1 |
| Check · Explorer | `npm.cmd test -- --no-cache` · 13,142 ms | Pass · 13 files, 115 tests · Vitest 12.06 s | T · 1, no test result cache |
| Check · Explorer | `npm.cmd run build` · 7,592 ms | Pass · 174 modules, Vite 1,380 ms, then prerender · 1,035 portraits, 1,135 pages | T · 1 |
| Check · root | `scripts\python.cmd -B scripts/verify.py` · 4,215 ms | Pass · 29 tests (16 snapshot + 13 operations), named review and keys match · 17 + 26 files | T · 1 · PYTHON from `uv python find --offline` |
| Analysis build | `npm.cmd run build -- --sourcemap hidden --outDir <temp>` · 6,595 ms | Vite 902 ms · JS SHA-256 `50221b9fd78c1d6b1061bde08f5c031fb9bfd36dc5baa72400128c70da43a8e6` identical | T · 1, separate output |
| Registry · E / S | `npm outdated` · 2,022 / 2,102 ms | 5 / 4 direct packages listed · exit 1 both | T · 1 per project, JSON |
| Registry · E / S | `npm audit` · 1,497 / 1,503 ms | 0 advisories of any severity · 100 / 140 dependency totals · exit 0 | T · 1 per project, JSON |
| Remote gates at HEAD | [Explorer](https://github.com/orlandoosorio1/Digital-Twin/actions/runs/49664049497) job 17 s · [Verify data](https://github.com/orlandoosorio1/Digital-Twin/actions/runs/49664049333) job 5 s | Both success · jobs overlapped · npm ci / type / test / build 1 / 1 / 6 / 3 s · Python command 2 s | GitHub job timestamps · 1 pair, second resolution |
| Tree · HEAD | 319 paths · 28,911,009 B | 28,914,668 working bytes, excluding untracked brief | G · 1 |
| Git object store | 1,495 loose · 42.80 MiB, 741 packed · 671.36 KiB | 1 pack · 0 prune-packable, 0 garbage, 0 bytes garbage | `git count-objects -vH` · 1 |
| Build · E/dist | 2,190 files · 36,493,408 B | 36.49 MB / 34.80 MiB logically · no source maps in this dist | D · 1 traversal |
| Rendered HTML | 1,135 · 28,810,481 B, 78.95% of dist | 8,017 / 23,410 / 26,116 / 408,321 B · min / median / p95 / max | D · all fixed routes |
| Portrait SVG · `avatars/70891955c8/` | 1,035 · 5,247,565 B · individually gzipped total 2,149,432 B | Raw 2,840 / 4,663 / 9,123 / 13,251 B · gzip 1,166 / 1,915 / 3,482 / 5,285 B · same order | D · all portraits |
| Other emitted files | `app.html` 2,213 · `favicon.svg` 320 · `og-image.png` 178,798 B | 15 fonts · 1,112,904 B · one CSS and one JS | D · all |
| Rendered semantics | 1,135 distinct titles · 1 description · 1 OG title | 0 route, local link, duplicate ID, form/ARIA reference, H1 or in-main skipped-level flags · 115,147 references, 2,218 distinct local paths incl. query strings | D · static HTML check |
| Repeated render candidates | 93 pages with ≥3 main H2s · 92 section menus | `/simulations` is the exception · 11 headings, no menu | D · string census plus `src/prerender.tsx` |
| **All emitted assets** | **Bytes in three forms** | **Compression settings** | **Method** |
| Asset · `archivo-latin-ext-standard-normal-7khWdh9v.woff2` | 86,240 / 86,288 / 86,245 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `archivo-latin-standard-normal-DY7AcnAa.woff2` | 90,104 / 90,152 / 90,109 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `archivo-vietnamese-standard-normal-rJmnGBSt.woff2` | 34,464 / 34,497 / 34,468 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `index-CRb92RKh.js` | 1,057,388 / 222,261 / 177,998 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `index-kGwUIWEh.css` | 83,739 / 16,354 / 14,407 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-cyrillic-ext-opsz-italic-Bl6DJqma.woff2` | 46,648 / 46,681 / 46,652 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-cyrillic-ext-opsz-normal-DIwfbPUE.woff2` | 45,220 / 45,253 / 45,224 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-cyrillic-opsz-italic-Dibx14aP.woff2` | 90,356 / 90,404 / 90,361 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-cyrillic-opsz-normal-C0olyEE-.woff2` | 93,440 / 93,488 / 93,445 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-greek-opsz-italic-CMW9dfKg.woff2` | 51,644 / 51,682 / 51,648 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-greek-opsz-normal-DrHU7SY7.woff2` | 49,336 / 49,374 / 49,340 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-latin-ext-opsz-italic-BhUEwDRF.woff2` | 110,324 / 110,377 / 110,329 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-latin-ext-opsz-normal-HoL-AExg.woff2` | 100,872 / 100,925 / 100,877 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-latin-opsz-italic-BOLXpvkj.woff2` | 130,188 / 130,246 / 130,193 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-latin-opsz-normal-BpEBLj1O.woff2` | 122,360 / 122,418 / 122,365 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-vietnamese-opsz-italic-Hh3oeMt5.woff2` | 32,208 / 32,236 / 32,212 B | raw / gzip 9 / Brotli 11 | D · 1 |
| Asset · `source-serif-4-vietnamese-opsz-normal-DX68cEVD.woff2` | 29,500 / 29,528 / 29,494 B | raw / gzip 9 / Brotli 11 | D · 1 |
| **Production JS** | **Breakdown or original source** | **Raw bytes unless specified** | **M · mappings and in-memory cuts** |
| Script · CSV | 611,224 B · 57.81% raw | 82,869 B separately gzip 9 · 15 files, 7 SOWs add 10,026 raw B | M · literal match |
| Script · data / libraries / app / glue | 624,420 / 256,585 / 174,371 / 2,012 B | Total 1,057,388 B reconciled · CSV + SOW + manifest included in data | M · 1 |
| Module | `assignments.csv` | 70,338 B | M · raw |
| Module | `billing_milestones.csv` | 2,406 B | M · raw |
| Module | `clients.csv` | 449 B | M · raw |
| Module | `departments.csv` | 750 B | M · raw |
| Module | `employees.csv` | 137,610 B | M · raw |
| Module | `engagement_systems.csv` | 2,433 B | M · raw |
| Module | `engagements.csv` | 4,103 B | M · raw |
| Module | `index.html?html-proxy&index=0.js` | 5 B | M · raw |
| Module | `invoices.csv` | 3,039 B | M · raw |
| Module | `manifest literal` | 3,170 B | M · raw |
| Module | `npm/react-dom/cjs/react-dom-client.production.js` | 203,222 B | M · raw |
| Module | `npm/react-dom/cjs/react-dom.production.js` | 3,553 B | M · raw |
| Module | `npm/react-dom/client.js` | 209 B | M · raw |
| Module | `npm/react-dom/index.js` | 209 B | M · raw |
| Module | `npm/router/components.js` | 2,360 B | M · raw |
| Module | `npm/router/context.js` | 887 B | M · raw |
| Module | `npm/router/dom/dom.js` | 2,349 B | M · raw |
| Module | `npm/router/dom/lib.js` | 6,391 B | M · raw |
| Module | `npm/router/dom/ssr/components.js` | 3,028 B | M · raw |
| Module | `npm/router/dom/ssr/invariant.js` | 51 B | M · raw |
| Module | `npm/router/dom/ssr/links.js` | 1,862 B | M · raw |
| Module | `npm/router/dom/ssr/routeModules.js` | 328 B | M · raw |
| Module | `npm/router/dom/ssr/single-fetch.js` | 294 B | M · raw |
| Module | `npm/router/errors.js` | 561 B | M · raw |
| Module | `npm/router/hooks.js` | 8,347 B | M · raw |
| Module | `npm/router/router/history.js` | 2,765 B | M · raw |
| Module | `npm/router/router/navigation.js` | 923 B | M · raw |
| Module | `npm/router/router/router.js` | 282 B | M · raw |
| Module | `npm/router/router/url.js` | 98 B | M · raw |
| Module | `npm/router/router/utils.js` | 7,260 B | M · raw |
| Module | `npm/react/cjs/react-jsx-runtime.production.js` | 322 B | M · raw |
| Module | `npm/react/cjs/react.production.js` | 7,794 B | M · raw |
| Module | `npm/react/index.js` | 13 B | M · raw |
| Module | `npm/react/jsx-runtime.js` | 14 B | M · raw |
| Module | `npm/scheduler/cjs/scheduler.production.js` | 3,450 B | M · raw |
| Module | `npm/scheduler/index.js` | 13 B | M · raw |
| Module | `offices.csv` | 217 B | M · raw |
| Module | `sows/ENG-001.md` | 1,247 B | M · raw |
| Module | `sows/ENG-002.md` | 2,176 B | M · raw |
| Module | `sows/ENG-003.md` | 1,244 B | M · raw |
| Module | `sows/ENG-004.md` | 1,471 B | M · raw |
| Module | `sows/ENG-005.md` | 1,217 B | M · raw |
| Module | `sows/ENG-006.md` | 1,424 B | M · raw |
| Module | `sows/ENG-007.md` | 1,247 B | M · raw |
| Module | `sponsors.csv` | 472 B | M · raw |
| Module | `src/App.tsx` | 1,090 B | M · raw |
| Module | `src/components/AboutProject.tsx` | 4,998 B | M · raw |
| Module | `src/components/Avatar.tsx` | 221 B | M · raw |
| Module | `src/components/Blocks.tsx` | 1,104 B | M · raw |
| Module | `src/components/constellation.ts` | 1,085 B | M · raw |
| Module | `src/components/departmentGlobe.ts` | 1,352 B | M · raw |
| Module | `src/components/DepartmentGlobes.tsx` | 6,098 B | M · raw |
| Module | `src/components/EmployeeField.tsx` | 20,591 B | M · raw |
| Module | `src/components/EngagementConstellations.tsx` | 5,617 B | M · raw |
| Module | `src/components/globe.ts` | 2,403 B | M · raw |
| Module | `src/components/Icons.tsx` | 1,067 B | M · raw |
| Module | `src/components/Layout.tsx` | 6,740 B | M · raw |
| Module | `src/components/lines.ts` | 2,495 B | M · raw |
| Module | `src/components/links.tsx` | 1,026 B | M · raw |
| Module | `src/components/motion.ts` | 1,895 B | M · raw |
| Module | `src/components/OnThisPage.tsx` | 2,177 B | M · raw |
| Module | `src/components/orbit.ts` | 5,382 B | M · raw |
| Module | `src/components/Page.tsx` | 1,576 B | M · raw |
| Module | `src/components/ReportingLines.tsx` | 3,137 B | M · raw |
| Module | `src/components/ReportingOrbit.tsx` | 20,673 B | M · raw |
| Module | `src/components/Rolling.tsx` | 505 B | M · raw |
| Module | `src/components/SimulationCanvas.tsx` | 4,037 B | M · raw |
| Module | `src/components/SimulationEnvironment.tsx` | 6,381 B | M · raw |
| Module | `src/components/SimulationGlobe.tsx` | 4,639 B | M · raw |
| Module | `src/components/simulationPreview.ts` | 1,326 B | M · raw |
| Module | `src/components/Table.tsx` | 1,631 B | M · raw |
| Module | `src/data/csv.ts` | 584 B | M · raw |
| Module | `src/data/dates.ts` | 1,048 B | M · raw |
| Module | `src/data/departmentColors.ts` | 906 B | M · raw |
| Module | `src/data/labels.ts` | 1,308 B | M · raw |
| Module | `src/data/model.ts` | 6,107 B | M · raw |
| Module | `src/data/queries.ts` | 1,013 B | M · raw |
| Module | `src/data/search.ts` | 1,500 B | M · raw |
| Module | `src/data/snapshot.ts` | 827 B | M · raw |
| Module | `src/data/sow.ts` | 1,346 B | M · raw |
| Module | `src/main.tsx` | 451 B | M · raw |
| Module | `src/pages/Departments.tsx` | 6,074 B | M · raw |
| Module | `src/pages/Documents.tsx` | 2,096 B | M · raw |
| Module | `src/pages/Engagement.tsx` | 7,170 B | M · raw |
| Module | `src/pages/Engagements.tsx` | 1,954 B | M · raw |
| Module | `src/pages/Organization.tsx` | 534 B | M · raw |
| Module | `src/pages/Overview.tsx` | 1,785 B | M · raw |
| Module | `src/pages/People.tsx` | 3,873 B | M · raw |
| Module | `src/pages/Person.tsx` | 4,911 B | M · raw |
| Module | `src/pages/Search.tsx` | 1,475 B | M · raw |
| Module | `src/pages/Simulations.tsx` | 8,675 B | M · raw |
| Module | `src/pages/System.tsx` | 4,669 B | M · raw |
| Module | `src/pages/Systems.tsx` | 3,235 B | M · raw |
| Module | `src/pages/Workstream.tsx` | 3,584 B | M · raw |
| Module | `staffing_plan.csv` | 715 B | M · raw |
| Module | `system_access.csv` | 374,305 B | M · raw |
| Module | `system_dependencies.csv` | 1,924 B | M · raw |
| Module | `systems.csv` | 5,680 B | M · raw |
| Module | `unmapped` | 2,007 B | M · raw |
| Module | `workstreams.csv` | 6,783 B | M · raw |
| Slice · `vendor` | 256,585 / 80,465 / 80,747 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `router` | 37,786 / 13,413 / 14,541 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `react` | 218,799 / 67,392 / 68,348 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `csv` | 611,224 / 82,869 / 84,690 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `sows` | 10,026 / 2,874 / 2,673 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `model` | 14,639 / 5,133 / 4,554 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `app` | 174,371 / 52,110 / 51,578 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `comps` | 108,156 / 36,024 / 36,265 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `page` | 50,035 / 10,780 / 10,800 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `sim` | 25,058 / 8,233 / 7,481 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `orbit` | 26,055 / 10,118 / 9,566 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `shelf` | 7,450 / 3,306 / 2,534 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `overview` | 26,208 / 9,839 / 8,895 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `globe` | 2,403 / 1,180 / 1,008 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `line` | 5,632 / 2,242 / 1,924 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `access` | 374,305 / 41,631 / 43,575 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `manifest` | 3,170 / 1,507 / 1,291 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `shell` | 2,012 / 881 / 599 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `allData` | 624,420 / 88,094 / 89,473 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `offHome` | 103,770 / 29,713 / 28,724 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `accessOffHome` | 478,075 / 72,617 / 72,284 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| Slice · `offPeople` | 128,508 / 38,676 / 37,879 B | raw / standalone gzip / whole-file gzip delta | M · analytical, overlapping |
| **Model, queries, build** | **Median or size** | **Spread or comparison** | **Method and runs** |
| Node · read inputs (separate) | 3.60 ms median | 3.38–4.55 ms | N · 15 new processes |
| Node · buildCompany first call | 35.75 ms median | 30.84–38.97 ms | N · 15 new processes |
| Node · buildCompany warm | 21.1775 ms median | 18.8556 / 28.6433 / 39.3028 ms · min / p95 / max | N · 31 × 1 |
| Node · parse all 15 CSVs | 15.712 ms median | 14.062 / 23.5106 / 28.2807 ms · min / p95 / max | N · 31 × 1 |
| Node · parse system_access only | 9.2963 ms median | 7.8791 / 13.0013 / 14.2563 ms · min / p95 / max | N · 31 × 1 |
| Node · parse other 14 | 4.095 ms median | 4.0052 / 6.0934 / 6.4842 ms · min / p95 / max | N · 31 × 1 |
| Node · JSON.parse typed rows | 5.4828 ms median | 5.0955 / 6.5774 / 9.6867 ms · min / p95 / max | N · 31 × 1 |
| Node · JSON.parse string rows | 5.4456 ms median | 4.955 / 5.9249 / 6.8121 ms · min / p95 / max | N · 31 × 1 |
| Node · JSON.parse account rows | 3.1867 ms median | 2.9819 / 3.709 / 5.9208 ms · min / p95 / max | N · 31 × 1 |
| Node · activeTeam, all 7 | 0.0746 ms median | 0.073 / 0.0857 / 0.0889 ms · min / p95 / max | N · 21 × 50 |
| Node · practiceMix, all 7 | 0.1191 ms median | 0.1145 / 0.124 / 0.1358 ms · min / p95 / max | N · 21 × 50 |
| Node · statementOfWork, all 7 cached | 0.0008 ms median | 0.0008 / 0.0015 / 0.0173 ms · min / p95 / max | N · 21 × 50 |
| Node · deliveryReports for EMP-000006 | 0.0083 ms median | 0.005 / 0.0087 / 0.0093 ms · min / p95 / max | N · 21 × 1000 |
| Node · deliveryReports for all 1,035 | 8.5996 ms median | 5.3672 / 8.8641 / 9.5104 ms · min / p95 / max | N · 21 × 1 |
| Node · sortByName, 1,000 employed | 0.37 ms median | 0.3615 / 0.4158 / 0.4577 ms · min / p95 / max | N · 21 × 10 |
| Node · buildAvatars for all 1,035 | 64.2021 ms median | 56.9109 / 68.3599 / 68.3599 ms · min / p95 / max | N · 9 × 1 |
| Node · avatars first call | 71.76 ms, 1,035 files | version 70891955c8 · no writes | N · 1 |
| Encoding · 15 typed arrays, manifest, SOWs | 1,544,996 / 102,126 / 72,637 B | raw / gzip 9 / Brotli 11 | N · 1 serialization |
| Encoding · 15 string-row arrays, manifest, SOWs | 1,543,840 / 102,557 / 73,172 B | raw / gzip 9 / Brotli 11 | N · 1 serialization |
| Encoding · typed accounts only | 985,982 / 46,915 / 34,172 B | raw / gzip 9 / Brotli 11 | N · 1 serialization |
| Encoding · access CSV | 374,305 / 41,631 / 28,925 B | raw / gzip 9 / Brotli 11 | N · 1 serialization |
| Encoding · 15 CSV texts concatenated | 611,224 / 82,869 / 61,909 B | raw / gzip 9 / Brotli 11 | N · 1 serialization |
| Build phases · standard / mapped | Avatar write span 497.7 / 472.6 ms | App shell → first HTML 1,104 / 942 ms | W · 2 builds, different outputs |
| Build phases · standard / mapped | First → last HTML 3,812 / 3,381 ms | Shell → last 4,916 / 4,322 ms | W · includes server and I/O |
| Build phases · standard / mapped | Person pages 2,742 / 2,264 ms | Systems 702 / 781 ms | W · per family, first to last mtime |
| **New visitor · W / D / P** | **LCP / CLS / TBT / all blocking / FCP · stream / eval / H or C / script** | **Requests / faces / total B · HTML / CSS / JS / fonts / faces / icon B** | **3 runs · A reading / I italic / R roman** |
| NW `/` | 148 / 0.0125 / 33 / 36 / 148 · 37.7 / 81.9 / H71.6 / 275 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/` | 140 / 0.1083 / 33 / 33 / 140 · 39.6 / 81.2 / H66.9 / 260 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/` | 228 / 0.0000 / 636 / 636 / 228 · 30.0 / 371.9 / H308.0 / 794 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/people` | 320 / 0.0003 / 41 / 41 / 120 · 38.5 / 83.0 / H69.9 / 133 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| ND `/people` | 308 / 0.0006 / 36 / 36 / 124 · 39.7 / 79.3 / H69.3 / 126 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NP `/people` | 1700 / 0.0000 / 1014 / 1014 / 432 · 29.6 / 401.8 / H391.5 / 637 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NW `/people/EMP-000006` | 148 / 0.0728 / 36 / 36 / 148 · 48.9 / 83.1 / H54.4 / 114 | 19 / 11 / 622,212 · 4,910 / 16,840 / 230,010 / 343,619 / 25,659 / 1,174 | L × 3 · AIR |
| ND `/people/EMP-000006` | 152 / 0.1384 / 30 / 30 / 152 · 46.8 / 78.4 / H52.7 / 113 | 19 / 11 / 622,212 · 4,910 / 16,840 / 230,010 / 343,619 / 25,659 / 1,174 | L × 3 · AIR |
| NP `/people/EMP-000006` | 1364 / 0.0000 / 507 / 667 / 564 · 34.4 / 385.2 / H300.6 / 549 | 19 / 11 / 622,212 · 4,910 / 16,840 / 230,010 / 343,619 / 25,659 / 1,174 | L × 3 · AIR |
| NW `/organization` | 124 / 0.0004 / 35 / 35 / 124 · 37.1 / 83.1 / H53.5 / 349 | 11 / 3 / 637,113 · 39,045 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/organization` | 108 / 0.0009 / 37 / 37 / 108 · 38.9 / 84.5 / H55.0 / 341 | 11 / 3 / 637,113 · 39,045 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/organization` | 1264 / 0.0000 / 624 / 624 / 252 · 32.7 / 404.5 / H186.2 / 919 | 11 / 3 / 637,113 · 39,045 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/departments` | 116 / 0.0026 / 33 / 33 / 116 · 39.8 / 81.9 / H55.7 / 231 | 11 / 3 / 613,122 · 15,054 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/departments` | 116 / 0.0043 / 30 / 30 / 116 · 39.4 / 78.3 / H53.2 / 219 | 11 / 3 / 613,122 · 15,054 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/departments` | 388 / 0.0000 / 690 / 690 / 388 · 30.1 / 378.1 / H279.4 / 754 | 11 / 3 / 613,122 · 15,054 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/departments/TECH` | 120 / 0.0005 / 37 / 37 / 120 · 38.1 / 85.7 / H53.6 / 122 | 11 / 3 / 602,805 · 4,737 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/departments/TECH` | 124 / 0.0011 / 32 / 32 / 124 · 38.5 / 80.5 / H53.8 / 117 | 11 / 3 / 602,805 · 4,737 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/departments/TECH` | 1184 / 0.0000 / 568 / 568 / 420 · 29.9 / 353.8 / H290.5 / 535 | 11 / 3 / 602,805 · 4,737 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/engagements` | 220 / 0.0008 / 31 / 32 / 116 · 42.3 / 80.5 / H52.0 / 119 | 11 / 3 / 602,195 · 4,127 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/engagements` | 208 / 0.0012 / 28 / 28 / 108 · 39.4 / 76.6 / H43.3 / 109 | 11 / 3 / 602,195 · 4,127 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/engagements` | 1152 / 0.0000 / 597 / 597 / 324 · 29.4 / 373.8 / H232.4 / 530 | 11 / 3 / 602,195 · 4,127 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/engagements/ENG-003` | 120 / 0.0005 / 30 / 30 / 120 · 38.1 / 79.0 / H55.0 / 115 | 11 / 3 / 604,373 · 6,305 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/engagements/ENG-003` | 140 / 0.0011 / 29 / 29 / 140 · 37.0 / 77.8 / H54.5 / 112 | 11 / 3 / 604,373 · 6,305 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/engagements/ENG-003` | 1300 / 0.0000 / 628 / 628 / 468 · 29.8 / 373.9 / H305.1 / 548 | 11 / 3 / 604,373 · 6,305 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/workstreams/WS-003-INT` | 136 / 0.0008 / 33 / 33 / 136 · 60.4 / 79.6 / H52.8 / 116 | 28 / 20 / 645,466 · 4,412 / 16,840 / 230,010 / 343,619 / 49,411 / 1,174 | L × 3 · AIR |
| ND `/workstreams/WS-003-INT` | 120 / 0.0015 / 33 / 33 / 120 · 54.9 / 79.6 / H50.2 / 114 | 28 / 20 / 645,466 · 4,412 / 16,840 / 230,010 / 343,619 / 49,411 / 1,174 | L × 3 · AIR |
| NP `/workstreams/WS-003-INT` | 1376 / 0.0000 / 562 / 590 / 560 · 33.7 / 377.7 / H285.8 / 556 | 28 / 20 / 645,466 · 4,412 / 16,840 / 230,010 / 343,619 / 49,411 / 1,174 | L × 3 · AIR |
| NW `/systems` | 240 / 0.0001 / 35 / 35 / 124 · 34.4 / 82.4 / H54.5 / 123 | 11 / 3 / 603,548 · 5,480 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/systems` | 292 / 0.0002 / 31 / 31 / 120 · 39.1 / 79.0 / H55.6 / 119 | 11 / 3 / 603,548 · 5,480 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/systems` | 1324 / 0.0000 / 759 / 759 / 400 · 29.5 / 384.7 / H303.5 / 562 | 11 / 3 / 603,548 · 5,480 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/systems/SYS-008` | 120 / 0.0005 / 31 / 31 / 120 · 36.7 / 79.8 / H53.5 / 113 | 11 / 3 / 602,484 · 4,416 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/systems/SYS-008` | 128 / 0.0011 / 31 / 31 / 128 · 37.5 / 79.5 / H53.5 / 112 | 11 / 3 / 602,484 · 4,416 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/systems/SYS-008` | 1248 / 0.0000 / 597 / 597 / 424 · 28.6 / 369.4 / H307.4 / 555 | 11 / 3 / 602,484 · 4,416 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/documents/ENG-003` | 108 / 0.0009 / 31 / 31 / 108 · 37.1 / 79.8 / H47.4 / 112 | 11 / 3 / 601,840 · 3,772 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/documents/ENG-003` | 100 / 0.0018 / 30 / 30 / 100 · 38.5 / 78.9 / H45.1 / 107 | 11 / 3 / 601,840 · 3,772 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/documents/ENG-003` | 360 / 0.0000 / 508 / 508 / 360 · 31.3 / 381.6 / H226.2 / 528 | 11 / 3 / 601,840 · 3,772 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/search?q=fairmont` | 224 / 0.0006 / 31 / 39 / 76 · 35.0 / 84.5 / C35.3 / 116 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| ND `/search?q=fairmont` | 220 / 0.0013 / 31 / 31 / 72 · 38.4 / 78.9 / C33.9 / 110 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NP `/search?q=fairmont` | 860 / 0.0000 / 476 / 476 / 208 · 28.8 / 356.8 / C174.9 / 505 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NW `/simulations?run=S1` | 272 / 0.0002 / 32 / 32 / 88 · 37.8 / 78.0 / C62.7 / 114 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/simulations?run=S1` | 284 / 0.0004 / 31 / 31 / 104 · 36.4 / 77.5 / C63.4 / 114 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/simulations?run=S1` | 1072 / 0.0000 / 567 / 567 / 296 · 28.6 / 379.6 / C295.6 / 545 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/audit-missing` | 236 / 0.0006 / 0 / 35 / 236 · 34.1 / 78.6 / C45.3 / 106 | 10 / 3 / 468,849 · 1,292 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| ND `/audit-missing` | 236 / 0.0011 / 0 / 40 / 236 · 37.0 / 84.9 / C45.5 / 115 | 10 / 3 / 468,849 · 1,292 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NP `/audit-missing` | 816 / 0.0010 / 0 / 549 / 816 · 31.1 / 372.4 / C213.7 / 511 | 10 / 3 / 468,849 · 1,292 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NW `/documents` | 216 / 0.0004 / 31 / 31 / 96 · 37.4 / 79.7 / H41.9 / 112 | 11 / 3 / 601,575 · 3,507 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/documents` | 200 / 0.0009 / 29 / 29 / 84 · 36.3 / 76.2 / H42.4 / 109 | 11 / 3 / 601,575 · 3,507 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/documents` | 1036 / 0.0000 / 539 / 539 / 304 · 29.5 / 388.2 / H212.0 / 529 | 11 / 3 / 601,575 · 3,507 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/simulations` | 100 / 0.0002 / 36 / 36 / 100 · 38.6 / 83.8 / H49.8 / 121 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/simulations` | 100 / 0.0004 / 36 / 36 / 100 · 37.4 / 83.0 / H46.6 / 117 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/simulations` | 964 / 0.0000 / 476 / 476 / 296 · 28.7 / 358.2 / H209.6 / 522 | 11 / 3 / 602,601 · 4,533 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NW `/search` | 64 / 0.0006 / 29 / 29 / 64 · 33.3 / 76.9 / H31.6 / 106 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| ND `/search` | 84 / 0.0013 / 34 / 34 / 84 · 37.6 / 82.2 / H32.3 / 111 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NP `/search` | 876 / 0.0000 / 468 / 468 / 224 · 29.2 / 362.2 / H151.1 / 495 | 10 / 3 / 470,419 · 2,862 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| NW `/systems/SYS-002` | 236 / 0.0008 / 109 / 117 / 236 · 41.5 / 83.2 / H152.3 / 165 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| ND `/systems/SYS-002` | 240 / 0.0014 / 115 / 116 / 240 · 33.6 / 79.0 / H154.8 / 162 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| NP `/systems/SYS-002` | 2984 / 0.0000 / 1173 / 1173 / 520 · 29.9 / 354.6 / H523.8 / 771 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| **Guide seen · W / D / P** | **LCP / CLS / TBT / all blocking / FCP · stream / eval / H or C / script** | **Requests / faces / total B · HTML / CSS / JS / fonts / faces / icon B** | **3 runs · A reading / I italic / R roman** |
| RW `/` | 144 / 0.0125 / 27 / 34 / 144 · 37.3 / 82.4 / H64.5 / 285 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/` | 140 / 0.1083 / 30 / 30 / 140 · 38.1 / 78.2 / H65.5 / 275 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/` | 220 / 0.0000 / 474 / 474 / 220 · 29.9 / 373.3 / H303.5 / 772 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/people` | 132 / 0.0003 / 32 / 32 / 132 · 39.0 / 80.1 / H69.5 / 124 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RD `/people` | 128 / 0.0006 / 30 / 30 / 128 · 40.0 / 77.7 / H68.4 / 123 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RP `/people` | 424 / 0.0000 / 756 / 756 / 424 · 29.0 / 362.4 / H387.3 / 574 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RW `/people/EMP-000006` | 152 / 0.0728 / 28 / 28 / 152 · 49.8 / 77.1 / H53.6 / 107 | 16 / 8 / 615,787 · 4,910 / 16,840 / 230,010 / 343,619 / 19,234 / 1,174 | L × 3 · AIR |
| RD `/people/EMP-000006` | 144 / 0.1384 / 28 / 28 / 144 · 46.4 / 76.6 / H52.9 / 109 | 16 / 8 / 615,787 · 4,910 / 16,840 / 230,010 / 343,619 / 19,234 / 1,174 | L × 3 · AIR |
| RP `/people/EMP-000006` | 636 / 0.0000 / 475 / 475 / 252 · 47.0 / 362.7 / H288.5 / 507 | 16 / 8 / 615,787 · 4,910 / 16,840 / 230,010 / 343,619 / 19,234 / 1,174 | L × 3 · AIR |
| RW `/organization` | 128 / 0.0004 / 30 / 30 / 128 · 35.1 / 77.4 / H50.8 / 357 | 8 / 0 / 630,688 · 39,045 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/organization` | 124 / 0.0009 / 29 / 29 / 124 · 38.0 / 77.4 / H52.7 / 367 | 8 / 0 / 630,688 · 39,045 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/organization` | 232 / 0.0000 / 528 / 528 / 232 · 28.9 / 364.9 / H295.2 / 928 | 8 / 0 / 630,688 · 39,045 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/departments` | 120 / 0.0026 / 28 / 28 / 120 · 37.1 / 76.7 / H50.9 / 240 | 8 / 0 / 606,697 · 15,054 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/departments` | 124 / 0.0043 / 30 / 30 / 124 · 39.1 / 78.5 / H52.3 / 232 | 8 / 0 / 606,697 · 15,054 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/departments` | 400 / 0.0000 / 485 / 485 / 400 · 29.2 / 352.6 / H280.6 / 729 | 8 / 0 / 606,697 · 15,054 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/departments/TECH` | 120 / 0.0005 / 35 / 35 / 120 · 41.1 / 83.5 / H55.2 / 117 | 8 / 0 / 596,380 · 4,737 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/departments/TECH` | 128 / 0.0011 / 35 / 35 / 128 · 34.6 / 83.7 / H53.7 / 115 | 8 / 0 / 596,380 · 4,737 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/departments/TECH` | 428 / 0.0000 / 450 / 450 / 428 · 30.3 / 361.4 / H283.6 / 518 | 8 / 0 / 596,380 · 4,737 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/engagements` | 452 / 0.0008 / 27 / 31 / 116 · 38.6 / 79.8 / H43.8 / 108 | 8 / 0 / 595,770 · 4,127 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/engagements` | 220 / 0.0012 / 32 / 32 / 112 · 41.8 / 80.7 / H44.7 / 111 | 8 / 0 / 595,770 · 4,127 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/engagements` | 836 / 0.0000 / 452 / 452 / 332 · 33.0 / 373.5 / H222.9 / 503 | 8 / 0 / 595,770 · 4,127 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/engagements/ENG-003` | 128 / 0.0005 / 35 / 35 / 128 · 43.0 / 83.3 / H57.9 / 116 | 8 / 0 / 597,948 · 6,305 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/engagements/ENG-003` | 144 / 0.0011 / 33 / 33 / 144 · 38.2 / 81.9 / H55.8 / 112 | 8 / 0 / 597,948 · 6,305 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/engagements/ENG-003` | 456 / 0.0000 / 478 / 478 / 456 · 31.0 / 344.1 / H302.3 / 501 | 8 / 0 / 597,948 · 6,305 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/workstreams/WS-003-INT` | 140 / 0.0008 / 31 / 31 / 140 · 61.5 / 78.0 / H49.9 / 108 | 25 / 17 / 639,041 · 4,412 / 16,840 / 230,010 / 343,619 / 42,986 / 1,174 | L × 3 · AIR |
| RD `/workstreams/WS-003-INT` | 168 / 0.0015 / 37 / 37 / 168 · 67.4 / 84.3 / H58.3 / 116 | 25 / 17 / 639,041 · 4,412 / 16,840 / 230,010 / 343,619 / 42,986 / 1,174 | L × 3 · AIR |
| RP `/workstreams/WS-003-INT` | 576 / 0.0000 / 386 / 514 / 576 · 33.3 / 365.1 / H268.5 / 517 | 25 / 17 / 639,041 · 4,412 / 16,840 / 230,010 / 343,619 / 42,986 / 1,174 | L × 3 · AIR |
| RW `/systems` | 240 / 0.0001 / 36 / 36 / 124 · 41.1 / 83.3 / H54.5 / 118 | 8 / 0 / 597,123 · 5,480 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/systems` | 232 / 0.0002 / 30 / 30 / 124 · 37.5 / 75.3 / H52.8 / 113 | 8 / 0 / 597,123 · 5,480 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/systems` | 956 / 0.0000 / 584 / 584 / 392 · 29.4 / 357.7 / H281.1 / 551 | 8 / 0 / 597,123 · 5,480 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/systems/SYS-008` | 116 / 0.0005 / 31 / 31 / 116 · 37.4 / 79.5 / H55.5 / 115 | 8 / 0 / 596,059 · 4,416 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/systems/SYS-008` | 128 / 0.0011 / 27 / 27 / 128 · 38.3 / 75.5 / H55.5 / 108 | 8 / 0 / 596,059 · 4,416 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/systems/SYS-008` | 424 / 0.0000 / 468 / 468 / 424 · 29.2 / 360.8 / H295.8 / 526 | 8 / 0 / 596,059 · 4,416 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/documents/ENG-003` | 100 / 0.0009 / 29 / 29 / 100 · 38.6 / 78.1 / H44.3 / 106 | 8 / 0 / 595,415 · 3,772 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/documents/ENG-003` | 124 / 0.0018 / 32 / 32 / 124 · 39.6 / 80.4 / H46.3 / 109 | 8 / 0 / 595,415 · 3,772 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/documents/ENG-003` | 332 / 0.0000 / 402 / 402 / 332 · 30.9 / 362.2 / H221.7 / 494 | 8 / 0 / 595,415 · 3,772 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/search?q=fairmont` | 260 / 0.0006 / 29 / 57 / 92 · 35.9 / 87.6 / C49.6 / 125 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RD `/search?q=fairmont` | 212 / 0.0013 / 35 / 36 / 80 · 39.6 / 82.5 / C35.7 / 113 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RP `/search?q=fairmont` | 812 / 0.0000 / 374 / 374 / 220 · 30.4 / 363.0 / C168.8 / 499 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RW `/simulations?run=S1` | 264 / 0.0002 / 32 / 32 / 112 · 39.5 / 79.7 / C60.7 / 114 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/simulations?run=S1` | 256 / 0.0004 / 32 / 32 / 100 · 37.1 / 79.9 / C61.5 / 113 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/simulations?run=S1` | 964 / 0.0000 / 473 / 473 / 296 · 31.9 / 364.8 / C294.6 / 521 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/audit-missing` | 208 / 0.0005 / 0 / 31 / 208 · 35.6 / 79.9 / C44.8 / 107 | 7 / 0 / 462,424 · 1,292 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RD `/audit-missing` | 196 / 0.0009 / 0 / 28 / 196 · 33.0 / 75.3 / C42.0 / 100 | 7 / 0 / 462,424 · 1,292 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RP `/audit-missing` | 680 / 0.0006 / 0 / 454 / 680 · 28.6 / 356.5 / C204.7 / 480 | 7 / 0 / 462,424 · 1,292 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RW `/documents` | 224 / 0.0004 / 29 / 29 / 104 · 35.3 / 77.2 / H41.4 / 105 | 8 / 0 / 595,150 · 3,507 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/documents` | 208 / 0.0009 / 29 / 29 / 88 · 35.9 / 76.1 / H42.4 / 106 | 8 / 0 / 595,150 · 3,507 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/documents` | 844 / 0.0000 / 460 / 460 / 312 · 29.1 / 398.0 / H223.3 / 529 | 8 / 0 / 595,150 · 3,507 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/simulations` | 104 / 0.0002 / 30 / 30 / 104 · 36.4 / 78.5 / H43.9 / 107 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/simulations` | 104 / 0.0004 / 32 / 32 / 104 · 37.8 / 80.6 / H42.1 / 110 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/simulations` | 308 / 0.0000 / 416 / 416 / 308 · 33.3 / 381.7 / H222.7 / 520 | 8 / 0 / 596,176 · 4,533 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RW `/search` | 76 / 0.0006 / 32 / 32 / 76 · 36.7 / 80.4 / H31.2 / 105 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RD `/search` | 76 / 0.0013 / 36 / 36 / 76 · 34.0 / 83.3 / H33.3 / 110 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RP `/search` | 212 / 0.0000 / 365 / 365 / 212 · 28.7 / 350.6 / H159.4 / 492 | 7 / 0 / 463,994 · 2,862 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| RW `/systems/SYS-002` | 228 / 0.0008 / 63 / 71 / 228 · 32.5 / 84.1 / H158.3 / 166 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RD `/systems/SYS-002` | 244 / 0.0014 / 59 / 62 / 244 · 34.5 / 78.7 / H151.9 / 157 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| RP `/systems/SYS-002` | 520 / 0.0000 / 897 / 897 / 520 · 28.1 / 364.7 / H572.7 / 758 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| **Campaign controls** | **LCP / CLS / TBT / all blocking / FCP · stream / eval / H or C / script** | **Requests / faces / total B · HTML / CSS / JS / fonts / faces / icon B** | **3 runs · A reading / I italic / R roman** |
| Campaign NW `/` | 132 / 0.0125 / 29 / 30 / 132 · 36.8 / 78.2 / H64.3 / 283 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign ND `/` | 136 / 0.1083 / 30 / 30 / 136 · 39.5 / 78.6 / H67.0 / 260 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NP `/` | 220 / 0.0000 / 541 / 541 / 220 · 29.1 / 370.5 / H317.0 / 762 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NW `/?utm_source=portfolio` | 336 / 0.0125 / 50 / 50 / 140 · 37.0 / 86.9 / C81.2 / 274 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign ND `/?utm_source=portfolio` | 336 / 0.1083 / 42 / 43 / 148 · 38.4 / 79.9 / C80.9 / 269 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NP `/?utm_source=portfolio` | 1408 / 0.0000 / 646 / 646 / 224 · 29.9 / 362.5 / C421.5 / 762 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NW `/people` | 320 / 0.0003 / 42 / 42 / 124 · 37.2 / 85.3 / H69.7 / 134 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign ND `/people` | 320 / 0.0006 / 38 / 38 / 124 · 37.4 / 81.2 / H69.7 / 129 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign NP `/people` | 1660 / 0.0000 / 1011 / 1011 / 384 · 29.0 / 396.8 / H418.6 / 628 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign NW `/people?utm_source=portfolio` | 340 / 0.0003 / 61 / 61 / 124 · 36.8 / 83.4 / C92.4 / 137 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign ND `/people?utm_source=portfolio` | 344 / 0.0006 / 55 / 55 / 124 · 38.0 / 79.2 / C90.2 / 131 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign NP `/people?utm_source=portfolio` | 1740 / 0.0000 / 1118 / 1118 / 424 · 29.7 / 375.6 / C540.1 / 644 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| Campaign NW `/systems/SYS-002` | 224 / 0.0008 / 122 / 122 / 224 · 37.9 / 81.8 / H156.6 / 170 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign ND `/systems/SYS-002` | 232 / 0.0014 / 126 / 126 / 232 · 34.6 / 80.5 / H164.2 / 160 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NP `/systems/SYS-002` | 3216 / 0.0000 / 1308 / 1308 / 552 · 29.6 / 400.1 / H578.6 / 861 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NW `/systems/SYS-002?utm_source=portfolio` | 620 / 0.0008 / 218 / 218 / 220 · 33.2 / 80.3 / C241.7 / 185 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign ND `/systems/SYS-002?utm_source=portfolio` | 648 / 0.0014 / 229 / 229 / 228 · 33.5 / 79.6 / C256.0 / 188 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign NP `/systems/SYS-002?utm_source=portfolio` | 3672 / 0.0000 / 1892 / 1892 / 512 · 29.7 / 373.4 / C1070.4 / 928 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| Campaign RW `/` | 152 / 0.0125 / 30 / 32 / 152 · 36.6 / 80.9 / H69.5 / 304 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RD `/` | 128 / 0.1083 / 29 / 33 / 128 · 35.1 / 80.1 / H64.8 / 264 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RP `/` | 204 / 0.0000 / 476 / 476 / 204 · 28.8 / 362.7 / H314.4 / 775 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RW `/?utm_source=portfolio` | 296 / 0.0125 / 27 / 30 / 140 · 35.2 / 77.8 / C75.8 / 281 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RD `/?utm_source=portfolio` | 308 / 0.1083 / 29 / 29 / 140 · 39.9 / 78.0 / C76.1 / 272 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RP `/?utm_source=portfolio` | 1272 / 0.0000 / 556 / 575 / 220 · 30.0 / 381.1 / C398.4 / 815 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RW `/people` | 124 / 0.0003 / 31 / 31 / 124 · 36.0 / 78.8 / H69.9 / 121 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RD `/people` | 140 / 0.0006 / 31 / 31 / 140 · 37.9 / 77.0 / H67.5 / 122 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RP `/people` | 416 / 0.0000 / 726 / 726 / 416 · 29.7 / 365.1 / H371.8 / 557 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RW `/people?utm_source=portfolio` | 308 / 0.0003 / 35 / 35 / 124 · 39.8 / 82.3 / C93.4 / 131 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RD `/people?utm_source=portfolio` | 316 / 0.0006 / 35 / 35 / 120 · 36.7 / 78.3 / C94.7 / 128 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RP `/people?utm_source=portfolio` | 1532 / 0.0000 / 864 / 864 / 432 · 28.4 / 362.1 / C516.6 / 603 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| Campaign RW `/systems/SYS-002` | 220 / 0.0008 / 67 / 67 / 220 · 36.3 / 82.3 / H155.2 / 165 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RD `/systems/SYS-002` | 240 / 0.0014 / 65 / 65 / 240 · 37.6 / 79.6 / H162.5 / 158 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RP `/systems/SYS-002` | 520 / 0.0000 / 844 / 844 / 520 · 28.8 / 365.5 / H505.3 / 775 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RW `/systems/SYS-002?utm_source=portfolio` | 560 / 0.0139 / 166 / 166 / 212 · 35.1 / 80.2 / C242.6 / 186 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RD `/systems/SYS-002?utm_source=portfolio` | 636 / 0.0229 / 198 / 198 / 252 · 34.9 / 80.4 / C277.7 / 210 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| Campaign RP `/systems/SYS-002?utm_source=portfolio` | 3244 / 0.0350 / 1684 / 1684 / 500 · 28.8 / 374.8 / C1072.5 / 905 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| **5 Mbit/s controls** | **LCP / CLS / TBT / all blocking / FCP · stream / eval / H or C / script** | **Requests / faces / total B · HTML / CSS / JS / fonts / faces / icon B** | **3 runs · A reading / I italic / R roman** |
| 5M ND `/` | 348 / 0.1028 / 28 / 28 / 348 · 980.7 / 75.1 / H27.2 / 280 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M NP `/` | 600 / 0.0048 / 524 / 524 / 600 · 968.2 / 355.5 / H151.8 / 828 | 11 / 3 / 617,188 · 19,120 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M ND `/people` | 1080 / 0.0003 / 35 / 35 / 328 · 751.3 / 78.6 / H44.1 / 125 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| 5M NP `/people` | 2100 / 0.0000 / 830 / 830 / 584 · 751.6 / 369.0 / H231.9 / 596 | 10 / 3 / 474,914 · 7,357 / 16,840 / 230,010 / 213,108 / 6,425 / 1,174 | L × 3 · AR |
| 5M NP `/departments` | 556 / 0.0009 / 561 / 561 / 556 · 967.6 / 365.8 / H146.6 / 811 | 11 / 3 / 613,122 · 15,054 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M NP `/engagements` | 1860 / 0.0296 / 522 / 522 / 488 · 966.4 / 359.0 / H121.3 / 506 | 11 / 3 / 602,195 · 4,127 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M NP `/workstreams/WS-003-INT` | 2036 / 0.0004 / 585 / 585 / 636 · 1068.5 / 387.7 / H139.2 / 577 | 28 / 20 / 645,466 · 4,412 / 16,840 / 230,010 / 343,619 / 49,411 / 1,174 | L × 3 · AIR |
| 5M NP `/systems` | 1976 / 0.0011 / 624 / 624 / 540 · 973.6 / 364.3 / H156.0 / 541 | 11 / 3 / 603,548 · 5,480 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M NP `/documents` | 1816 / 0.0066 / 479 / 479 / 472 · 976.7 / 356.9 / H108.3 / 500 | 11 / 3 / 601,575 · 3,507 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M ND `/systems/SYS-002` | 424 / 0.0013 / 107 / 107 / 424 · 974.6 / 84.1 / H73.6 / 169 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M NP `/systems/SYS-002` | 3204 / 0.0007 / 1078 / 1078 / 1088 · 939.6 / 365.8 / H400.4 / 784 | 11 / 3 / 619,716 · 21,648 / 16,840 / 230,010 / 343,619 / 6,425 / 1,174 | L × 3 · AIR |
| 5M RD `/` | 396 / 0.1028 / 38 / 38 / 396 · 982.0 / 85.4 / H29.4 / 250 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RP `/` | 584 / 0.0055 / 450 / 450 / 584 · 965.0 / 360.6 / H144.9 / 848 | 8 / 0 / 610,763 · 19,120 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RD `/people` | 356 / 0.0003 / 37 / 37 / 356 · 755.0 / 82.2 / H39.9 / 124 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| 5M RP `/people` | 596 / 0.2486 / 635 / 635 / 596 · 751.4 / 368.4 / H232.9 / 573 | 7 / 0 / 468,489 · 7,357 / 16,840 / 230,010 / 213,108 / 0 / 1,174 | L × 3 · AR |
| 5M RP `/departments` | 568 / 0.0255 / 444 / 444 / 568 · 968.0 / 364.2 / H150.3 / 821 | 8 / 0 / 606,697 · 15,054 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RP `/engagements` | 844 / 0.6620 / 434 / 434 / 472 · 973.7 / 369.2 / H121.5 / 503 | 8 / 0 / 595,770 · 4,127 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RP `/workstreams/WS-003-INT` | 652 / 0.0713 / 448 / 448 / 652 · 1070.1 / 374.4 / H139.3 / 531 | 25 / 17 / 639,041 · 4,412 / 16,840 / 230,010 / 343,619 / 42,986 / 1,174 | L × 3 · AIR |
| 5M RP `/systems` | 872 / 0.3674 / 487 / 487 / 540 · 964.7 / 362.8 / H153.9 / 523 | 8 / 0 / 597,123 · 5,480 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RP `/documents` | 788 / 0.5096 / 419 / 419 / 452 · 964.1 / 357.9 / H122.4 / 494 | 8 / 0 / 595,150 · 3,507 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RD `/systems/SYS-002` | 408 / 0.0013 / 45 / 45 / 408 · 969.9 / 80.4 / H71.3 / 158 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| 5M RP `/systems/SYS-002` | 1120 / 0.0007 / 809 / 809 / 1120 · 954.7 / 367.4 / H416.8 / 783 | 8 / 0 / 613,291 · 21,648 / 16,840 / 230,010 / 343,619 / 0 / 1,174 | L × 3 · AIR |
| **Network overlap** | **Discovery / start / end / streaming CPU** | **Font start / end · mount / commit** | **LCP tag by run** |
| 5M · ND `/` | JS 80 / 132 / 1123 / 45.2 ms | Fonts 207 / 1046 · React 1212.5 / 1239.7 ms | 3 · LCP tags STRONG / STRONG / STRONG |
| 5M · NP `/` | JS 114 / 165 / 1152 / 32.8 ms | Fonts 271 / 1122 · React 1637.2 / 1787.5 ms | 3 · LCP tags STRONG / STRONG / STRONG |
| 5M · ND `/people` | JS 92 / 144 / 906 / 39.3 ms | Fonts 230 / 829 · React 992.4 / 1036.5 ms | 3 · LCP tags P / P / P |
| 5M · NP `/people` | JS 114 / 165 / 930 / 30.4 ms | Fonts 269 / 869 · React 1449.7 / 1686.9 ms | 3 · LCP tags P / P / P |
| 5M · NP `/departments` | JS 109 / 161 / 1144 / 30.6 ms | Fonts 266 / 1097 · React 1567.6 / 1714.2 ms | 3 · LCP tags SPAN / SPAN / SPAN |
| 5M · NP `/engagements` | JS 111 / 162 / 1143 / 29.8 ms | Fonts 262 / 1095 · React 1530.3 / 1650.8 ms | 3 · LCP tags P / P / P |
| 5M · NP `/workstreams/WS-003-INT` | JS 103 / 154 / 1244 / 32 ms | Fonts 307 / 1184 · React 1705.9 / 1840.7 ms | 3 · LCP tags P / P / P |
| 5M · NP `/systems` | JS 105 / 157 / 1144 / 31.3 ms | Fonts 259 / 1101 · React 1555.3 / 1711.3 ms | 3 · LCP tags P / P / P |
| 5M · NP `/documents` | JS 110 / 161 / 1156 / 30.7 ms | Fonts 270 / 1110 · React 1541.1 / 1649.4 ms | 3 · LCP tags P / P / P |
| 5M · ND `/systems/SYS-002` | JS 102 / 154 / 1148 / 46.7 ms | Fonts 247 / 1086 · React 1323.7 / 1395.1 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · NP `/systems/SYS-002` | JS 116 / 169 / 1119 / 31.3 ms | Fonts 287 / 1150 · React 2297.8 / 2698.2 ms | 3 · LCP tags P / P / P |
| 5M · RD `/` | JS 80 / 132 / 1126 / 55.4 ms | Fonts 226 / 1096 · React 1224.6 / 1254.7 ms | 3 · LCP tags STRONG / STRONG / STRONG |
| 5M · RP `/` | JS 112 / 164 / 1142 / 31.1 ms | Fonts 268 / 1116 · React 1604.6 / 1749.5 ms | 3 · LCP tags STRONG / STRONG / STRONG |
| 5M · RD `/people` | JS 87 / 138 / 898 / 50.5 ms | Fonts 221 / 832 · React 991.6 / 1039 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RP `/people` | JS 111 / 162 / 930 / 30.3 ms | Fonts 270 / 869 · React 1475.6 / 1708.5 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RP `/departments` | JS 108 / 160 / 1143 / 30.9 ms | Fonts 263 / 1098 · React 1569.2 / 1714 ms | 3 · LCP tags SPAN / SPAN / SPAN |
| 5M · RP `/engagements` | JS 109 / 161 / 1143 / 31 ms | Fonts 265 / 1096 · React 1555.3 / 1677.2 ms | 3 · LCP tags P / P / P |
| 5M · RP `/workstreams/WS-003-INT` | JS 111 / 162 / 1252 / 32.8 ms | Fonts 308 / 1191 · React 1663.7 / 1803.7 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RP `/systems` | JS 105 / 156 / 1139 / 31.3 ms | Fonts 264 / 1097 · React 1559 / 1713.2 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RP `/documents` | JS 109 / 161 / 1142 / 30.8 ms | Fonts 263 / 1097 · React 1539.8 / 1649.2 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RD `/systems/SYS-002` | JS 83 / 134 / 1119 / 38.2 ms | Fonts 222 / 1057 · React 1270.5 / 1342.8 ms | 3 · LCP tags H1 / H1 / H1 |
| 5M · RP `/systems/SYS-002` | JS 123 / 175 / 1138 / 31.3 ms | Fonts 288 / 1153 · React 2296.5 / 2713.3 ms | 3 · LCP tags P / P / P |
| **Drawings · W / D / P** | **Frame gap · cost, median / p95 ms** | **10 s · clears / task / JS / thread / process · ongoing cost** | **Keyboard samples → median · commits · action cadence · cost** |
| Draw W · Globe · + | 16.7 / 16.9 · 1.2 / 3 | 300 / 820.2 / 585.3 / 853 / 1242.6 · 1.9 / 3.4 | 32, 24, 32 → **32** · 1 commit · 16.7 / 26.5 · 1 / 4.1 |
| Draw D · Globe · + | 16.7 / 16.9 · 1 / 2.9 | 301 / 741.7 / 526.9 / 771.7 / 1107.1 · 1.7 / 3.2 | 24, 32, 32 → **32** · 1 commit · 16.7 / 25.3 · 1.1 / 4.6 |
| Draw P · Globe · + | 16.7 / 16.9 · 4.5 / 6.4 | 301 / 2373.3 / 1481.9 / 427.3 / 10596.6 · 4.5 / 5.9 | 24, 32, 32 → **32** · 1 commit · 17 / 121.5 · 4.2 / 44.5 |
| Draw W · Orbit · + | 16.7 / 16.8 · 1.6 / 3.5 | 0 / 4.8 / 0 / 6.2 / 11.1 | 24, 32, 40 → **32** · 1 commit · 16.7 / 17 · 0.8 / 1.6 |
| Draw D · Orbit · + | 16.7 / 16.8 · 1.9 / 4.9 | 0 / 6.5 / 0 / 7.7 / 12 | 24, 48, 40 → **40** · 1 commit · 16.7 / 17.1 · 0.8 / 1.9 |
| Draw P · Orbit · + | 16.7 / 16.9 · 6.2 / 8.8 | 0 / 5 / 0 / 1 / 9986.9 | 32, 48, 32 → **32** · 1 commit · 16.6 / 18 · 4.2 / 6.8 |
| Draw W · Shelves · Tab | 16.7 / 16.8 · 1 / 2.1 | 602 / 946.2 / 644 / 975.6 / 1396.3 · 1 / 2.1 | 40, 40, 40 → **40** · 2 commits · 16.7 / 16.9 · 0.7 / 2.1 |
| Draw D · Shelves · Tab | 16.7 / 16.8 · 0.9 / 2.1 | 603 / 823.1 / 554.3 / 848.1 / 1215.5 · 0.7 / 2.1 | 40, 64, 48 → **48** · 2 commits · 16.7 / 16.9 · 0.8 / 1.9 |
| Draw P · Shelves · Tab | 16.7 / 16.8 · 5 / 7.1 | 602 / 4732.5 / 3396.6 / 947.3 / 11174.3 · 5.5 / 7 | 72, 56, 56 → **56** · 2 commits · 16.7 / 17.6 · 5.3 / 7.5 |
| Draw W · S1 · Enter | 16.6 / 18 · 0.9 / 1.9 | 0 / 3.8 / 0.5 / 4.6 / 6.3 | 32, 40, 40 → **40** · 22 commits |
| Draw D · S1 · Enter | 16.7 / 17.7 · 0.7 / 2.2 | 0 / 4.3 / 0.5 / 5.1 / 6.7 | 32, 40, 32 → **32** · 22 commits |
| Draw P · S1 · Enter | 16.7 / 22.4 · 2.1 / 4.5 | 0 / 6.7 / 0 / 1.3 / 9970.3 | 56, 48, 56 → **56** · 22 commits |
| Draw W · Team SVG · Tab | 16.7 / 16.9 · CSS | 0 / 12.6 / 0 / 13 / 25.2 | 24, 24, 24 → **24** · 2 commits |
| Draw D · Team SVG · Tab | 16.7 / 33.1 · CSS | 0 / 7.4 / 0 / 8 / 17.7 | 32, 24, 32 → **32** · 2 commits |
| Draw P · Team SVG · Tab | 16.7 / 83.4 · CSS | 0 / 17 / 0 / 3.7 / 9991.3 | 40, 48, 40 → **40** · 2 commits |
| **Comparisons and controls** | **Result** | **Comparison** | **Method and runs** |
| Across 15 · NW | LCP 148 · CLS 0.0006 · TBT 33 · JS 115.8 ms | Transfer 602,805 B · LCP range 108–320 ms | L · median of address medians, equal weight |
| Across 15 · RW | LCP 140 · CLS 0.0005 · TBT 30 · JS 115.8 ms | Transfer 596,380 B · LCP range 100–452 ms | L · median of address medians, equal weight |
| Across 15 · ND | LCP 140 · CLS 0.0011 · TBT 31 · JS 114.2 ms | Transfer 602,805 B · LCP range 100–308 ms | L · median of address medians, equal weight |
| Across 15 · RD | LCP 144 · CLS 0.0011 · TBT 30 · JS 113 ms | Transfer 596,380 B · LCP range 124–256 ms | L · median of address medians, equal weight |
| Across 15 · NP | LCP 1184 · CLS 0 · TBT 597 · JS 549 ms | Transfer 602,805 B · LCP range 228–1700 ms | L · median of address medians, equal weight |
| Across 15 · RP | LCP 456 · CLS 0 · TBT 473 · JS 517.9 ms | Transfer 596,380 B · LCP range 220–964 ms | L · median of address medians, equal weight |
| L · health | 342 / 342 · 200, no failed or foreign requests, no logged errors | No viewport overflow · observations 5.31–8.61 s | 19 × 3 sizes × 3 runs × 2 visit states |
| Profile RD `/` | Model incl CSV 22.14 ms · 21.49–24.78 | CSV 14.4 ms · Table — ms | V · 3 CDP CPU profiles |
| Profile RD `/people` | Model incl CSV 21.63 ms · 20.67–22.02 | CSV 15.05 ms · Table 2.17 ms | V · 3 CDP CPU profiles |
| Profile RD `/systems/SYS-002` | Model incl CSV 21.59 ms · 18–21.91 | CSV 15.42 ms · Table 6.46 ms | V · 3 CDP CPU profiles |
| Profile RP `/` | Model incl CSV 96.23 ms · 95.62–181.2 | CSV 62.29 ms · Table — ms | V · 3 CDP CPU profiles |
| Profile RP `/people` | Model incl CSV 101.29 ms · 93.25–105.74 | CSV 64.66 ms · Table 5.61 ms | V · 3 CDP CPU profiles |
| Profile RP `/systems/SYS-002` | Model incl CSV 93.6 ms · 89.91–98.61 | CSV 58.3 ms · Table 25.65 ms | V · 3 CDP CPU profiles |
| Cells RD `/people` | 700 labels / 700 cells · 1400 reads | 1.8 ms · 1.5–2 ms | V · 3 instrumented visits |
| Cells RD `/systems` | 210 labels / 210 cells · 420 reads | 0.6 ms · 0.6–0.7 ms | V · 3 instrumented visits |
| Cells RD `/systems/SYS-002` | 3108 labels / 3108 cells · 6216 reads | 8.4 ms · 8.4–9 ms | V · 3 instrumented visits |
| Cells RP `/people` | 700 labels / 700 cells · 1400 reads | 8.7 ms · 8.6–8.9 ms | V · 3 instrumented visits |
| Cells RP `/systems` | 210 labels / 210 cells · 420 reads | 3.2 ms · 3.2–3.7 ms | V · 3 instrumented visits |
| Cells RP `/systems/SYS-002` | 3108 labels / 3108 cells · 6216 reads | 40 ms · 39.7–42.2 ms | V · 3 instrumented visits |
| Largest element NP | 12/15 requested addresses · first welcome paragraph | Exceptions / (1,000), Departments (span), agreement (title) | V · 16 N routes once, five repeated twice |
| Font delay RD `/` · ALL | 0.15155 CLS | 0 before · 0.15155 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/` · A | 0.10858 CLS | 0.10264 before · 0.00594 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/` · R | 0.10287 CLS | 0.00031 before · 0.10256 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/` · I | 0.10834 CLS | 0.10823 before · 0.00011 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/people/EMP-000006` · ALL | 0.12923 CLS | 0 before · 0.12923 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/people/EMP-000006` · A | 0.12771 CLS | 0.12309 before · 0.00462 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/people/EMP-000006` · R | 0.10629 CLS | 0.10578 before · 0.00051 after | V · 3 × 950 ms selected font hold |
| Font delay RD `/people/EMP-000006` · I | 0.09118 CLS | 0.00075 before · 0.09043 after | V · 3 × 950 ms selected font hold |
| Portraits RD 1→2.7× | 100 files, 534371 / 217267 / 247267 B | Source-to-load p50 / p95 20.9 / 34 ms · span 274 ms | V · 3 · raw / encoded / Resource Timing transfer |
| Tiles RD 1→2.7× | 47 new tiles · 10.7 ms of drawImage | Last clear 794 ms · interval 16.7 / 28.7 ms | V · 3 · median / p95 gaps |
| Portraits RD · later actions | 0 / 1 / 0 / 0 / 0 / 1 additional requests | 4.7× / 8.3× / 12× / turn / reset / 2.7× | V · 1 sequence, no reload |
| Portraits RP 1→2.7× | 100 files, 534371 / 217267 / 247267 B | Source-to-load p50 / p95 235.6 / 324.2 ms · span 940 ms | V · 3 · raw / encoded / Resource Timing transfer |
| Tiles RP 1→2.7× | 40 new tiles · 48.9 ms of drawImage | Last clear 1547 ms · interval 16.8 / 117.8 ms | V · 3 · median / p95 gaps |
| Portraits RP · later actions | 0 / 1 / 0 / 1 / 0 / 4 additional requests | 4.7× / 8.3× / 12× / turn / reset / 2.7× | V · 1 sequence, no reload |
| Tiles RW · DPR 1 · 2.7× | 46 draws for 46 images · 44 frames | 11.8 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 1 · 4.7× | 17 draws for 17 images · 50 frames | 1.1 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 1 · 8.3× | 0 draws for 0 images · 49 frames | 0 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 1 · 12× | 0 draws for 0 images · 49 frames | 0 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 1 · → | 0 draws for 0 images · 20 frames | 0 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 2 · 2.7× | 46 draws for 46 images · 46 frames | 11.2 / 0 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 2 · 4.7× | 283 draws for 16 images · 50 frames | 10.9 / 10.5 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 2 · 8.3× | 471 draws for 14 images · 50 frames | 16.2 / 15.2 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 2 · 12× | 145 draws for 6 images · 50 frames | 6.4 / 6.2 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Tiles RW · DPR 2 · → | 31 draws for 2 images · 20 frames | 2.3 / 2.1 ms · drawImage / repeated portion | V · 3 · same-source and size within action |
| Visibility · Globe | Out of view 18 → 18 in 759 ms · 1440 × 800 | Hidden 4 → 4 in 1053 ms · restored 34 | V · one scroll and one actual tab switch |
| Visibility · Orbit | Out of view 17 → 17 in 746 ms · 390 × 620 | Hidden 19 → 19 in 1062 ms · restored 50 | V · one scroll and one actual tab switch |
| Visibility · Shelves | Out of view 18 → 18 in 744 ms · 1440 × 800 | Hidden 16 → 16 in 1061 ms · restored 48 | V · one scroll and one actual tab switch |
| Visibility · S1 | Out of view 9 → 23 in 371 ms · 390 × 750 | Hidden 4 → 4 in 1055 ms · restored 5 | V · one scroll and one actual tab switch |
| Visibility · Team SVG | Out of view 12 → 56 in 764 ms · 1440 × 800 | Hidden 6 → 6 in 1068 ms · restored 36 | V · one scroll and one actual tab switch |
| Pointer W · Overview | 40, 24, 24 → **24 ms** | 2 React commits | V · 3 clicks |
| Pointer D · Overview | 40, 24, 24 → **24 ms** | 2 React commits · drag 0 commits / 42 clears in 729 ms | V · 3 clicks + 1 drag |
| Pointer P · Overview | 136, 128, 112 → **128 ms** | 2 React commits | V · 3 taps |
| Pointer W · Orbit | 24, 16, 16 → **16 ms** | 3 React commits | V · 3 clicks |
| Pointer D · Orbit | 24, 24, 24 → **24 ms** | 3 React commits · drag 0 commits / 42 clears in 741 ms | V · 3 clicks + 1 drag |
| Pointer P · Orbit | 32, 32, 24 → **32 ms** | 1 React commits | V · 3 taps |
| Pointer W · Shelves | 40, 56, 40 → **40 ms** | 5 React commits | V · 3 clicks |
| Pointer D · Shelves | 48, 40, 48 → **48 ms** | 4 React commits | V · 3 clicks |
| Pointer P · Shelves | 104, 112, 104 → **104 ms** | 4 React commits | V · 3 taps |
| Pointer W · S1 | 24, 16, 24 → **24 ms** | 24 React commits | V · 3 clicks |
| Pointer D · S1 | 24, 48, 48 → **48 ms** | 23 React commits · drag 39 commits / 38 clears in 732 ms | V · 3 clicks + 1 drag |
| Pointer P · S1 | 72, 64, 64 → **64 ms** | 19 React commits | V · 3 taps |
| Pointer W · Team SVG | 24, 24, 24 → **24 ms** | 5 React commits | V · 3 clicks |
| Pointer D · Team SVG | 24, n/r, 24 → **24 ms** | 5 React commits | V · 3 clicks |
| Pointer P · Team SVG | 64, 56, 80 → **64 ms** | 4 React commits | V · 3 taps |
| Decode RD · detached SVG | p50 / p95 1.4 / 1.9 ms | 61.7 ms summed waits · 69.5 ms span | V · 3 × 43, 0 errors |
| Decode RP · detached SVG | p50 / p95 5.4 / 7.8 ms | 248.1 ms summed waits · 269.6 ms span | V · 3 × 43, 0 errors |
| Pointer D · Team SVG repeat | 16 / 16 ms · initial 24 / n/r / 24 | All five reached ENG-001 · median of 4 recorded 20 ms | V · two extra trials, n/r omitted |
| **Correctness** | **Observed** | **Details** | **Method and runs** |
| DOM adoption · locale probe | 13 locales × 3 routes | 4 errors · da-DK and cs-CZ on People and SYS-002 | X · 39 loads, D |
| DOM adoption · en-US | 1,135 original mains · 0 errors | 147 s | X · 1 visit per fixed route |
| DOM adoption · da-DK | 1,115 original mains · 20 errors | 143 s | X · 1 visit per fixed route |
| DOM adoption · cs-CZ | 971 original mains · 164 errors | 146 s | X · 1 visit per fixed route |
| Combined sweep | 184 #418 events, 168 distinct URLs | 0 missing H1, incorrect route/status, viewport overflow or foreign requests | X · 3,405 loads, B2 |
| Scripts disabled | 54 main headings / 57 · 3 empty unknowns | Phone People 0 visible top nav links and 1 visible footer link, D 8 / 10 | X · 19 URLs × W D P, P at 4× |
| Disabled follow-up | 44 × 200 · 0 request errors | 4 trailing slash visits returned Overview | X · D and phone, 22 each, 210 ms dwell |
| Local routing | 16 preview requests and 11 live visits | Legacy hash links 3/3 converted, 200 shell on 4 missing paths | X · each example once, B6 |
| HTML link walk | 1,122 of 1,135 reached over 46,689 distinct source/destination edges from accessible parents | At 0 / 1 / 2 / 3 hops, 1 / 27 / 310 / 784 pages | D · breadth first from home, absolute internal anchor destinations, queries included and excluded |
| Accessibility | 42 of 45 states without an axe violation | 13 name mismatches at each size · 107 phone targets | X · D and phone, 38 route states + 7 interactive, contrast review incomplete |
| Physical targets | 9 names, each 45 sampled px · 9 department links, 14–29 · 4 engagement links, 15–19 | 8 contents buttons 34–142 × 44 px on both sizes | X · People phone nine rows · ENG-003 D and phone, once |
| Full-screen exploration | Focus left the globe in 6/6 runs | Tab, Shift+Tab and /, both motion preferences | X · one fresh touch context each, 390 × 750 |
| Reduced motion | 0 idle clears and 0 running CSS animations after setup | Tab on shelves gave 30 / 29 clears of emphasis | X · five views × D and phone · 800 ms inactive |
| Live preference | Shelves 3/3 stalled on returning to normal · Overview 3/3 resumed | 0 vs 27 clears over 900 ms · focus restarted shelves | X · D, 3 switches each after settling, plus one early pilot each |
| Pinch handoff | 4/4 stalled with one contact held · 4/4 moved after retouching | Seven move events on the held finger | X · two each Overview and Orbit, touch, reduced |
| Simulation S2 | 4/4 lost zoom on restore, scope 1,000 | Garcia 4, García 6, exact employee ID 1, zzz 0 | X · D and phone × two preferences |
| CSS | 914 distinct covered intervals · 72,054 / 83,739 compiled B (86.0%) | Source 928 rules, 1,081 selectors, 2,440 declarations, 200 class names, 17 keyframes | X · union of six interaction sessions and one static parse |
| Viewport fit | Fully visible rows W / D / phone | People 15 / 11 / 5 · Systems 15 / 11 / 1 · Departments 8 / 5 / 0 · Engagements 7 / 7 / 1 · Documents 7 / 7 / 3 | X · one 19-page survey per size, reduced, 1× |
| Palette · weakest pairs | Dark on paper 5.4602 · on tint 4.6359 · light on stone 3.0422 | Ink / muted on paper 16.3378 / 5.384, on stone 14.8401 / 5.1718 | X · 13 palettes + 2 surfaces, unrounded for comparison |
| Data controls | R1 / R2 9 / 18 CSV headers · 1,035 names and 1,000 employed · 12,483 accounts · 76 retained by leavers | 49/49 outage engagement results, 56/56 aggregate fields and delayed billing matched · S7 terminology disputed | X · independent group and calendar checks once, B1 |
| Repository code | Explorer TS family 68 files · studies 18 · Python 12 files, 122 functions | Explicit any 0 · ts-expect-error 0 · voluntary formatting diff estimate −107 / +537 lines | AST and Prettier in memory, one pass each, C6 and B8–11 |
| Module unavailable | 6/6 stills restored by second observation | Overview including teams, Departments, Organization · at load and 2.91 s later | X · D and phone, browser abort of JS only |
| Contents handoff | 4 stale first commits from Simulations to SYS-002, then corrected · 0/12 control mismatches | Stale at a frame callback on both phone runs | X · D and phone, two preferences, four starting routes |
| Campaign · paired controls | 54 clean mains adopted · 54 tagged replaced | 108 successful loads, no logged errors or external requests · equal median transfer within each pair | L · separate matrix, P11 |
| Simulation UI vs R2 | 16/16 initial, toggle and reset sequences · 340/340 group counts across 48 views | 66/66 system selections matched in both states · S7 326 → 1,000 → 326 | X · eight exercises × D and phone, reduced motion, independent Python join |
| Portfolio path | Agreement ENG-003 → engagement ENG-003 → WS-003-BAL → EMP-000006 → SYS-025 | 4 consecutive links in main content | D · one direct built-anchor check |
| Access grouping · employees | 1,035 groups, 29 empty, 12,483 total rows | Raw 35 / 395 / 485 / 605 · gzip 55 / 145 / 162 / 180 B | N · min, lower median, p95, max, one grouping with headers |
| Access grouping · systems | 30 groups, 0 empty, 12,483 total rows | Raw 515 / 4,985 / 30,215 / 30,215 · gzip 167 / 726 / 3,715 / 3,719 B | N · same, one grouping by system |
| CLI examples | R1 EMP-000006 · EMP-000940 manager, WS-003-BAL · EMP-000002 presales, 0 active · CLI-003 150 assignees · ENG-003 roster 163 lines | R2 EMP-001020 ended Oct 30 · EMP-000006 OFF-PHL, same assignment | T · six read-only lookups once each, `docs/development.md:38–42`, root README 39–40, `-B` |
| Historical references | 4 / 4 full-commit URLs in section 4 returned 200 | `a1bc014` root and three `cfc45a5` paths | X · one public GET per path, PowerShell |
| **Narrow tables** | **Columns · y · dimensions before → after** | **Paint / root / columns ms · table shift and lag** | **Method and runs** |
| Grid RP `/people` | 7 cols · y 402 · 619×6344 → 351×6346 | 600 / 1448 / 1859 ms · 3/3 shifts · 0.248585 (+10 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/people/EMP-000006` | 6+2+4 cols · y 1724 · 405×148 → 351×185 | 656 / 1563 / 1704 ms · 0/3 shifts | X · 5M at 4× · 3 reads |
| Grid RP `/departments` | 4 cols · y 691 · 369×810 → 351×1667 | 580 / 1528 / 1698 ms · 3/3 shifts · 0.024563 (+2 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/departments/TECH` | —+—+3+3 cols · y 453 · 351×303 → 351×303 | 576 / 1563 / 1691 ms · 0/3 shifts | X · 5M at 4× · 3 reads |
| Grid RP `/engagements` | 10 cols · y 223 · 747×741 → 351×2120 | 484 / 1524 / 1687 ms · 3/3 shifts · 0.632400 (+3 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/engagements/ENG-003` | 4+3+8+4 cols · y 1648 · 351×397 → 351×936 | 620 / 1542 / 1699 ms · 0/3 shifts | X · 5M at 4× · 3 reads |
| Grid RP `/workstreams/WS-003-INT` | 4+3+4 cols · y 601 · 351×1066 → 351×2762 | 624 / 1609 / 1770 ms · 3/3 shifts · 0.070931 (+4 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/systems` | 7 cols · y 426 · 578×1865 → 351×6776 | 540 / 1527 / 1759 ms · 3/3 shifts · 0.366250 (+6 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/systems/SYS-008` | 3+3 cols · y 1219 · 351×172 → 351×172 | 604 / 1542 / 1668 ms · 0/3 shifts | X · 5M at 4× · 3 reads |
| Grid RP `/documents` | 4 cols · y 172 · 351×610 → 351×1135 | 472 / 1531 / 1669 ms · 3/3 shifts · 0.503004 (+2 ms) | X · 5M at 4× · 3 reads |
| Grid RP `/systems/SYS-002` | 4+3+3+3 cols · y 825 · 351×346 → 351×500 | 1092 / 2313 / 2833 ms · 0/3 shifts | X · 5M at 4× · 3 reads |
| Grid · static | 2,552 column-header tables with 81,842 cells · 1,438 above three columns with 18,458 cells on 736 pages | Attribute estimate 24,447 count + 306,363 caption B · 330,810 B | D · one HTML pass, P12 · excludes first cells and People captions |
| **Pre-rendered pages** | **Count and total, or individual bytes** | **Composition or size distribution** | **D · census** |
| HTML · `/departments` | 1 × · 90,085 B | 69,060 B inline SVG · 3 img · 14 tr | D · raw |
| HTML · `/departments/*` | 13 × · 206,121 B | 12,476 / 15,020 / 22,754 / 22,754 B | D · min / lower median / p95 / max |
| HTML · `/documents` | 1 × · 10,777 B | 254 B inline SVG · 3 img · 8 tr | D · raw |
| HTML · `/documents/*` | 7 × · 79,522 B | 10,693 / 11,217 / 12,781 / 12,781 B | D · min / lower median / p95 / max |
| HTML · `/engagements` | 1 × · 14,520 B | 254 B inline SVG · 3 img · 8 tr | D · raw |
| HTML · `/engagements/*` | 7 × · 174,454 B | 16,940 / 18,733 / 38,950 / 38,950 B | D · min / lower median / p95 / max |
| HTML · `/` | 1 × · 129,242 B | 111,760 B inline SVG · 3 img · 0 tr | D · raw |
| HTML · `/organization` | 1 × · 202,802 B | 191,435 B inline SVG · 3 img · 0 tr | D · raw |
| HTML · `/people` | 1 × · 78,003 B | 254 B inline SVG · 3 img · 101 tr | D · raw |
| HTML · `/people/*` | 1035 × · 21,770,065 B | 12,907 / 23,406 / 25,012 / 26,431 B | D · min / lower median / p95 / max |
| HTML · `/search` | 1 × · 8,017 B | 254 B inline SVG · 3 img · 0 tr | D · raw |
| HTML · `/simulations` | 1 × · 17,323 B | 254 B inline SVG · 3 img · 0 tr | D · raw |
| HTML · `/systems` | 1 × · 29,849 B | 254 B inline SVG · 3 img · 31 tr | D · raw |
| HTML · `/systems/*` | 30 × · 5,177,978 B | 17,238 / 77,214 / 401,920 / 408,321 B | D · min / lower median / p95 / max |
| HTML · `/workstreams/*` | 34 × · 821,723 B | 18,377 / 23,259 / 31,133 / 31,459 B | D · min / lower median / p95 / max |
| `/departments/` | CHANGE 17,358 · DATA 17,284 | EXEC 13,968 · FIN 13,430 | D · ID and raw B |
| `/departments/` | FINADV 19,234 · HR 12,887 | IT 15,020 · LEGAL 17,111 | D · ID and raw B |
| `/departments/` | OPS 18,259 · RESOURCE 12,773 | RISK 12,476 · SALES 13,567 | D · ID and raw B |
| `/departments/` | TECH 22,754 | — | D · ID and raw B |
| `/documents/` | ENG-001 10,803 · ENG-002 12,781 | ENG-003 10,850 · ENG-004 11,673 | D · ID and raw B |
| `/documents/` | ENG-005 10,693 · ENG-006 11,505 | ENG-007 11,217 | D · ID and raw B |
| `/engagements/` | ENG-001 38,950 · ENG-002 36,205 | ENG-003 28,717 · ENG-004 18,733 | D · ID and raw B |
| `/engagements/` | ENG-005 17,112 · ENG-006 17,797 | ENG-007 16,940 | D · ID and raw B |
| `/people/EMP-`000001…000015 | 15875 17067 23792 24352 25111 22997 15706 23543 | 23778 24287 15469 23151 25176 23087 23517 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000016…000030 | 15551 16135 23153 23506 23851 24364 24507 17168 | 16085 24468 15892 24367 24396 24398 16613 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000031…000045 | 24090 17473 24619 23439 23983 15907 25127 23490 | 23453 23962 15876 23491 15819 24841 23298 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000046…000060 | 23335 23465 15865 24422 24397 24379 15804 25147 | 14204 12907 17324 16117 16407 21577 22672 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000061…000075 | 22757 24277 24213 25141 23938 23390 23880 22122 | 16108 15724 23262 24341 23548 23406 22938 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000076…000090 | 24745 15583 14072 17921 24082 22944 23904 24823 | 23795 22922 15882 21600 16324 15742 23410 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000091…000105 | 23814 25014 23890 24301 23516 23159 24000 24491 | 23485 23724 24831 24781 24796 24367 15621 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000106…000120 | 17875 24800 23716 18262 15968 16501 17064 25012 | 23792 23610 16139 23751 15611 16150 23920 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000121…000135 | 24071 23817 15913 24735 17464 16111 22923 24446 | 24245 16914 17448 16240 17907 24563 17304 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000136…000150 | 23240 15422 23544 15726 24845 23429 23547 14753 | 24809 23623 22971 18163 23290 22835 23456 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000151…000165 | 23285 24357 24277 24327 13918 23920 23924 18216 | 23680 24427 24056 15630 16428 23586 15589 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000166…000180 | 24795 16109 23943 23240 26420 21984 15400 23425 | 16494 23778 17434 24510 23577 23530 24465 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000181…000195 | 24840 24271 26372 24231 22912 23512 15637 22296 | 24469 24327 23905 24414 24333 24112 15905 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000196…000210 | 16299 15403 24421 23747 22909 23360 24488 16317 | 24342 23595 24832 23900 15861 16296 23995 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000211…000225 | 15374 23806 24518 24273 22667 24652 15442 21070 | 23777 25284 23578 17192 16461 24288 16155 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000226…000240 | 17169 18088 24772 15425 25119 15818 24400 23957 | 16473 26405 24490 16373 15550 23488 24393 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000241…000255 | 15561 24192 23489 23976 23275 15461 23383 23235 | 16647 24325 23579 16102 18049 24372 24351 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000256…000270 | 16291 15816 23787 24142 23766 17514 24379 25560 | 17264 17776 14760 23888 23256 16470 16307 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000271…000285 | 15611 23714 16483 22423 16099 16111 16090 15853 | 23473 23565 15487 13861 23288 24315 25008 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000286…000300 | 23882 23408 23392 16576 24610 24795 13766 15548 | 23116 24355 14775 24466 22981 17465 24077 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000301…000315 | 18074 16108 23392 23360 24992 23417 23752 23726 | 24802 24164 15869 24082 24251 24498 23580 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000316…000330 | 15724 23379 23475 24883 15833 24295 18059 17072 | 24338 23491 13394 23784 17230 14707 25506 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000331…000345 | 23986 23809 14714 25340 24647 23782 24273 23886 | 24304 16105 23207 17098 15897 23860 24306 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000346…000360 | 16463 23410 22688 16451 24280 24111 22945 17234 | 24207 23532 24245 24102 16949 23253 14709 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000361…000375 | 17290 24321 22426 22739 26420 17213 24534 23421 | 15928 14734 16564 23811 25134 17329 24148 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000376…000390 | 23851 24118 23268 14529 16641 26420 23607 24436 | 24683 23598 23514 15594 23636 24361 22701 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000391…000405 | 16021 24823 24806 16604 23879 15305 16077 15706 | 20544 24807 15438 15560 23522 24502 25003 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000406…000420 | 24386 15918 17281 23379 24797 15370 15609 15472 | 26411 24626 16554 21556 22625 15890 25004 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000421…000435 | 15622 15877 15440 15627 25118 24317 15725 24600 | 25105 15585 15447 22443 15445 24270 24278 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000436…000450 | 24605 23884 17415 16120 23214 24568 23793 24095 | 24309 23421 23623 23809 23970 24404 24464 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000451…000465 | 23268 14953 23537 23264 16507 23540 15417 23047 | 23380 24888 15708 24879 25009 16478 22432 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000466…000480 | 24592 16471 23592 17248 15479 16614 15487 16562 | 15602 23780 24352 23620 22455 23919 24383 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000481…000495 | 23220 23191 24233 15598 23894 22954 15185 23389 | 24805 23777 25643 23741 17107 24498 24632 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000496…000510 | 16590 23241 23394 15456 16286 20798 15549 16466 | 16329 23540 20294 16114 24455 25018 17273 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000511…000525 | 15603 16104 24530 14770 23581 16091 24733 21523 | 24318 15644 24411 24376 26384 16101 24491 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000526…000540 | 24908 24389 24742 23920 24764 16578 24251 24792 | 24196 16302 14350 15410 16121 23436 15831 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000541…000555 | 15716 23611 24822 24348 15373 23776 25035 23865 | 15893 23021 16088 15929 15544 25072 24604 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000556…000570 | 23631 22050 24726 24454 24787 17287 15701 24399 | 15697 24502 23884 25465 24292 15609 21576 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000571…000585 | 17484 15880 23790 22620 15426 26386 14441 24357 | 23398 17313 24502 23415 16081 23788 24601 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000586…000600 | 15607 16394 16432 24391 23873 23821 23229 23729 | 24791 22862 14750 23729 23428 24795 25655 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000601…000615 | 23400 23576 24324 17255 24317 17889 15605 23963 | 16123 24805 23430 23781 22938 23483 23835 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000616…000630 | 24879 15887 23386 15922 15865 24282 18057 24819 | 24069 16426 24808 23887 24487 23279 14137 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000631…000645 | 24390 24791 16566 24237 23905 24381 23221 22948 | 24337 26389 24718 16396 24622 23229 16047 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000646…000660 | 22986 16185 17464 17266 23196 23914 15895 15430 | 23200 24788 16692 24801 23937 15906 23489 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000661…000675 | 24295 16140 24551 15874 23614 23396 24487 24673 | 23970 17460 23207 23708 15706 23527 15606 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000676…000690 | 15883 24329 15622 23485 20628 23443 24262 25035 | 15896 25477 26431 17332 17319 22515 16712 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000691…000705 | 23767 22859 16120 24708 23535 16101 22935 24200 | 16456 16574 24800 16093 24443 17286 15621 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000706…000720 | 15623 23966 24619 17322 24772 17479 25402 23764 | 26375 15451 24286 24351 17453 15621 24977 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000721…000735 | 24252 24669 15627 24198 16877 15662 25183 25034 | 24644 24678 25135 16591 24695 16144 23264 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000736…000750 | 24982 24814 17769 24352 24583 24347 15726 23248 | 15450 24452 16860 25014 24782 15896 23273 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000751…000765 | 16385 23407 23900 16549 23905 24123 16450 24231 | 15865 16105 16948 14861 24995 23873 23767 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000766…000780 | 17485 24441 15604 24127 16130 25159 16471 23743 | 14892 26394 25033 23539 16004 23754 24468 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000781…000795 | 20521 24528 24722 24268 16429 24245 16087 25151 | 24415 25004 24379 24631 16484 23575 24520 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000796…000810 | 15473 15894 15899 24336 23939 24434 24292 23503 | 24295 23802 24601 24660 24640 23909 16307 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000811…000825 | 17324 26379 15622 16139 16293 24413 15721 15916 | 22934 17987 24129 24129 16112 24287 17302 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000826…000840 | 17302 24818 24351 18578 24448 26382 23929 24780 | 15858 17323 25153 24556 24772 15042 16077 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000841…000855 | 22617 18032 24575 16106 24457 22768 25036 22620 | 23418 15879 21558 24466 23502 23294 24625 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000856…000870 | 23793 23813 15921 24462 17740 24418 16170 23253 | 26427 23891 16150 15974 15638 24122 24256 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000871…000885 | 25361 24417 23331 22998 24213 22990 15593 16457 | 17210 17189 16124 15585 24799 15951 14712 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000886…000900 | 23261 15837 17770 24298 23542 15777 17476 24460 | 23258 26402 16602 23786 15448 18086 24964 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000901…000915 | 23900 24514 23295 17832 24259 23512 23510 21330 | 22978 24417 23104 23804 24861 22959 14636 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000916…000930 | 25145 17191 23475 24792 23740 24443 23421 24140 | 22155 17443 24544 15879 24584 24528 24505 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000931…000945 | 24978 14537 15841 16152 24257 24088 23986 23282 | 23126 22663 24508 25009 23517 24584 25431 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000946…000960 | 15857 24519 15607 23917 15596 23834 15397 22718 | 14729 23957 16100 23907 23397 16330 23948 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000961…000975 | 17475 16160 16518 24857 24780 14729 24681 24276 | 15854 24984 23210 23918 24453 24928 17294 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000976…000990 | 15583 14708 24190 24295 15606 24512 24545 15825 | 23866 24626 14732 17055 14716 17288 17941 | D · B in ID order, 8 + 7 |
| `/people/EMP-`000991…001005 | 24367 24670 23266 23773 23880 16102 24357 21621 | 14741 15597 16388 16427 17431 16413 15495 | D · B in ID order, 8 + 7 |
| `/people/EMP-`001006…001020 | 16366 15543 17449 14703 15571 15573 15546 17360 | 16363 15572 15474 16439 15537 15495 16872 | D · B in ID order, 8 + 7 |
| `/people/EMP-`001021…001035 | 15509 15516 15564 15531 15554 16373 17552 16332 | 13763 13763 13742 13757 15925 13824 13844 | D · B in ID order, 8 + 7 |
| `/systems/` | SYS-001 399,704 · SYS-002 408,321 | SYS-003 401,685 · SYS-004 401,920 | D · ID and raw B |
| `/systems/` | SYS-005 77,214 · SYS-006 400,333 | SYS-007 57,656 · SYS-008 23,769 | D · ID and raw B |
| `/systems/` | SYS-009 24,879 · SYS-010 23,958 | SYS-011 25,238 · SYS-012 58,839 | D · ID and raw B |
| `/systems/` | SYS-013 398,966 · SYS-014 24,896 | SYS-015 399,100 · SYS-016 400,569 | D · ID and raw B |
| `/systems/` | SYS-017 46,972 · SYS-018 53,760 | SYS-019 78,769 · SYS-020 42,136 | D · ID and raw B |
| `/systems/` | SYS-021 25,038 · SYS-022 188,313 | SYS-023 126,352 · SYS-024 58,240 | D · ID and raw B |
| `/systems/` | SYS-025 139,364 · SYS-026 398,787 | SYS-027 17,238 · SYS-028 338,725 | D · ID and raw B |
| `/systems/` | SYS-029 26,315 · SYS-030 110,922 | — | D · ID and raw B |
| `/workstreams/` | WS-001-ADP 20,861 · WS-001-CENT 21,711 | WS-001-CTL 26,529 · WS-001-DEP 23,986 | D · ID and raw B |
| `/workstreams/` | WS-001-EAST 22,195 · WS-001-ERP 31,459 | WS-001-INT 30,352 · WS-001-LED 25,698 | D · ID and raw B |
| `/workstreams/` | WS-001-MAP 20,966 · WS-001-MAR 20,588 | WS-001-TEST 25,197 · WS-001-TRN 20,708 | D · ID and raw B |
| `/workstreams/` | WS-001-VAL 18,518 · WS-002-ADP 23,289 | WS-002-AUD 18,377 · WS-002-FIELD 23,159 | D · ID and raw B |
| `/workstreams/` | WS-002-LOAD 20,083 · WS-002-MOB 31,133 | WS-002-PROC 23,075 · WS-002-RDY 21,912 | D · ID and raw B |
| `/workstreams/` | WS-002-SYNC 29,731 · WS-002-TEST 25,434 | WS-002-TRN 22,301 · WS-003-BAL 27,353 | D · ID and raw B |
| `/workstreams/` | WS-003-CTL 26,696 · WS-003-DQ 20,058 | WS-003-FILE 29,749 · WS-003-INT 23,259 | D · ID and raw B |
| `/workstreams/` | WS-003-OPS 24,447 · WS-003-TERM 26,116 | WS-004-COST 28,406 · WS-005-REV 25,908 | D · ID and raw B |
| `/workstreams/` | WS-006-FLEET 22,235 · WS-007-TRN 20,234 | — | D · ID and raw B |

</details>

## 3. Findings

Severity describes today's impact, including the risk of a harmful cleanup. Effort is S under an hour, M one session, L several sessions. Risk describes the proposed change. H / M / L in **Evidence** are high / medium / low confidence. Confidence in an estimate can be lower than confidence in the observation. The symbols ≈ and “est.” indicate estimates. “Yes” means a product, publication, archive or investment decision beyond approving a routine batch. “No” never authorizes changes during this audit. Keep and defer rows record deliberate decisions, with no implementation implied. S numbers in the ID column denote structure. Scenario IDs in prose refer to the exercises.

| ID | Area | Title | Severity | Effort | Risk | Evidence | Recommendation | Expected gain | Owner decision needed |
|---|---|---|---|---|---|---|---|---|---|
| F1 | Files | Historical study app | Medium | M | Lose a comparison tool | H · 108 files, `S/verify.mjs:100–108` expects 54 of 66 PNGs | Archive at existing revision and repair cross-links | 22,616,274 checkout B | Yes |
| F2 | Files | Prior-design captures | Medium | S | Broken references | H · `E/README.md:21,103`, 43/44 with old navy | Archive after updating references | 4,152,694 B | Yes |
| F3 | Files | Undocumented workbook | Low | S | Lose a useful catalog | H · 656 catalog entries, no employee ID match | Archive with provenance | 25,718 B | Yes |
| F4 | Sharing | Live card is old, recipe refers to missing mark | Medium | M | Broken share link | H · `index.html:18`, `social/preview-card.html:18–19,52` and PNG sample | Refresh recipe and PNG in place | Current first impression for all shares | No |
| F5 | Files | Five tracked briefs plus a local sixth | Low | S | Lose intent or publish local file | H · `git log` at `a1bc014` and initial porcelain | Keep five under dated docs index. Decide sixth separately | Five fewer working briefs at E root | Yes |
| F6 | Data | Identity register is live | High | S | None if kept | H · `generate.py:41–46` and 1,000 matches | Keep ordered source | Stable people and portrait IDs | No |
| F7 | Data | Baseline release still required | High | S | None if kept | H · `verify.py:24–44` and `test_operations.py:147–170` | Keep all 17 files | Preserve reproducibility | No |
| F8 | Files | Remaining entry points accounted for | Low | S | None if kept | H · file register, verification and Vitest discovery | Keep current docs, scripts and tests | No accidental contract loss | No |
| S1 | Structure | Two independent installations | Low | S | Churn if unified | H · both manifests, `explorer.yml:18–26` | Keep npm scoped to the live app, support in docs | One install boundary after F1 | No |
| S2 | Structure | Geometry, queries and sheet ownership | Low | M | Imports or cascade order | H · section 5 map and compiled offsets | Separate geometry from data. Centralize all ten sheet imports before lazy routes | Discoverable ownership and stable precedence | Yes |
| S3 | Structure | Two oversized scene controllers | Medium | L | Touch and timing regressions | H · 1,301 and 1,243 lines, section 5 seams | Extract tested parts when changing each scene | Smaller review units | Yes |
| S4 | Structure | Python split is useful | Low | S | None if kept | H · 12 stdlib-only files, `verify.py:24–44` | Keep scripts and independent acceptance together at root | No new packaging overhead | No |
| C1 | Code | Repeated browser lifecycle | Medium | M | Unmounts or lost redraw | H · matching 180/183 lines, `ReportingOrbit:593–598,883–901` | Guard disposal, share only proven identical steps | ≈71–134 lines across five seams | No |
| C2 | Code | Duplicate globe placement input | Low | S | Dots move between views | H · `EmployeeField:40–61`, `SimulationGlobe:10–16` | Share immutable ordered inputs | ≈3–9 lines and parity | No |
| C3 | Code | Similar directory controls | Low | M | Query and focus behavior | H · `People:56–117`, `Systems:49–104` | Share parameter setter, field wrapper and active-team selector | ≈15–32 lines | No |
| C4 | Code | Unmatched selectors and inert attributes | Low | S | Missing a rare state | H · static rescans, CDP ranges and `Table:85–94` | Trim only confirmed items | ≈11–14 lines, 232,590 raw HTML B for one modifier | No |
| C5 | Code | Literal rules and paint colors | Low | S | Alpha or type changes | H · `foundation.css:8–49`, `SimulationGlobe:75,100` | Alias exact matches only | One source per identical value | No |
| C6 | Code | Local-only exports | Low | S | Narrow type surface | H · 31 declarations in section 6 | Reduce public surface when touched, keep source data | ≈0 runtime B for types | No |
| C7 | Code | Superseded vocabulary | Low | S | Removing live tests | H · `departmentColors.ts:40`, `register.test.tsx:19–49` | Fix comment and keep live selectors and tests | Fewer false leads | No |
| C8 | Code | One import and an oversized builder | Low | S | Data drift if refactored | H · `test_operations.py:19`, `operations.py:357–656` | Drop only import now. Defer extraction | 1 fewer imported name, no expected byte drift | No |
| C9 | Code | Simulation camera and accent mismatch | Medium | M | Wrong scope reset | H · 4/4 resets, Garcia 4 vs García 6 | Derive semantic scope and normalize both operands | Keep zoom on toggle, consistent lookup | No |
| C10 | Code | Pinch handoff loses drag | Low | M | Unwanted pick on lift | H · 4/4 emulated sequences, `EmployeeField:983–1002` | Re-anchor remaining contact if intended | Continuous existing drag | Yes |
| C11 | Code | Initial labels escape their route | Medium | S | Missing a valid index | H · 4 stale first commits, 12 clean controls | Scope adoption to actual contents nav and initial path | No transient wrong section labels | No |
| P1 | Speed | All pages pay for account rows | Medium | L | Partial model at first render | H · M slices, N parse and V profiles | Defer access data on 70 eligible fixed pages, with SSR parity | ≈43.6 KB gzip ceiling, ≈34–39 ms P CSV CPU | Yes |
| P2 | Speed | Eager routes and scenes | Medium | L | Import waterfall, changed hydration | H · `App:4–16`, `Layout:6`, M slices | Resolve only the needed route before mounting | Up to ≈28.7 KB gzip extra on Overview | Yes |
| P3 | Speed | Redundant table labeling | Medium | S | Narrow labels | H · 3,096 of 3,108 SYS-002 cells, Table profile | Early return for 2/3-column tables | ≈15–25 ms P there | No |
| P4 | Speed | Late serif shifts | Medium | M | Line-break changes | H · D CLS 0.1083 / 0.1384 and delayed responses | Match fallback metrics, test targeted preload | Target ≈0.05 lower CLS on Overview | No |
| P5 | Speed | Rebuilding capped portrait tiles | Medium | S | Wrong size bucket | H · 471 draws for 14 faces in W 2× step | Compare capped sizes, retain portrait system | Up to ≈457 fewer repeats and ≈15 ms direct calls | No |
| P6 | Speed | Long-running and interaction drawing cost | Medium | M | Changed depth and timing | H · ten-second Draw rows, 39 S1 commits in a drag | Hoist exact turn math first, profile before buffers | Est. 0–0.55 ms per P shelf frame | No |
| P7 | Speed | Full JSON or granular embedded models | Low | L | Size, escaping and version coupling | H · N encodings and timings | Defer both, test coarse split first | Avoid ≈14 KB gzip increase for verbose JSON | No |
| P8 | Build | Duplicate typecheck, modest generation cost | Low | S | Later failure report | H · `explorer.yml:27–32`, `package.json:12–15` | Keep tsc in build, remove duplicate CI step | ≈0.5–1 s per green job | No |
| P9 | CI | All-push data job | Low | S | Required check skips | H · latest GitHub jobs 17 / 5 s | Keep replay. Cancel stale PR runs if needed | 0 s critical-path gain from filtering this push | No |
| P10 | Speed | Query memoization has little headroom | Low | S | Stale cache | H · all seven mixes 0.119 ms, agreements already cached | Keep simple queries | Avoid complexity, ≈0 ms loss per visit | No |
| P11 | Speed | Benign campaign tags force a fresh root | Medium | M | Hydrating a real filter | H · `main.tsx:36–42`, paired campaign loads | Allow only known inert parameters on tested routes | Est. 84–105 ms less P startup on tagged Overview, 0 B | No |
| P12 | Speed | Mobile tables reflow after first paint | High | M | Missing captions or different layout | H · 18/18 diagnostic shifts on six pages · Engagements 0.6324 in one event | Render the current column count and visible captions on both sides | Target <0.10 CLS, est. 17–4,127 raw B extra per directory | No |
| B1 | Data | Lower savings case contradicts access promise | High | M | Change of scoring contract | H · `definitions.json:26`, `scenario_answers.py:300–303`, 38 holders | Specify preservation, assert independently, regenerate both keys | Equivalent-capability case \$391,860 → \$271,860 | Yes |
| B2 | React | Locale-dependent hydration replacement | High | M | Ordering differences | H · 184 errors in 3 locales, `queries.ts:7` and other sorts | Use one comparison policy, retest all affected families | Protect 168 distinct reproduced paths | No |
| B3 | Reading | Mobile navigation needs JavaScript | Medium | M | Enhancement flash | H · 0 header links, 1 footer link in phone People, `styles.css:325–368` | Keep existing footer nav and skip functional by default | Useful reading path on script failure | No |
| B4 | Access | Covered focus, name mismatches and small targets | High | M | Focus trap or overlap | H · 6/6 escapes, 13 names, 107 phone flags | Contain full-screen focus, fix names, audit secondary hits and shortcut | Reachable, named controls | Yes |
| B5 | React | Recovery and lifecycle gaps | Medium | M | Masked errors | H · `App:19–41`, `motion:94–109`, `AboutProject:227` | Add scoped recovery and test strict remounts | Preserve surrounding page on route failure | No |
| B6 | Search | Missing-address shell and incomplete metadata | Medium | M | Broken paths or indexing scope | H local · 200 for absent IDs, 1 description, 13 unreachable from root via anchors | Static 404, canonical URLs, descriptions and chosen discovery scope | Correct responses and deep-link identity | Yes |
| B7 | Hosting | Cache rules only | Medium | M | Blocked scripts, blobs or embeds | H config · `vercel.json:9–18` and one inline hash | Trial policy in report-only mode then enforce, retain immutable groups | Defense in depth | Yes |
| B8 | Types | Casts at the data boundary | Low | M | Reject valid exports | H · `model.ts:209–222,348–401`, AST counts | Check unions and finite values at build time | Earlier useful diagnostics | No |
| B9 | Tools | Minimal hook and syntax checks missing | Low | M | Rule noise | H · inventory, 80-file dry run | Target Hooks and obvious hazards first, optional formatter | Earlier review, avoid ≈644-line diff | Yes |
| B10 | Packages | Patch drift, no reported advisories | Low | S | Upgrade behavior | H · npm JSON checks, E 5 / S 4 outdated | Patch live packages separately. Preserve artwork pins | Smaller maintenance delta | No |
| B11 | Runtime | Major versions can diverge | Medium | S | Host settings | H · `E/package.json:8`, Node 24 and Python 3.12 CI | Standardize on 24.x and document 3.12 as primary | Reproducible build targets | Yes |
| B12 | Git | Noncanonical working endings | Low | S | Cosmetic churn | H · 6 CRLF and 2 mixed outside CMD | Preserve LF index, normalize on touch, ignore local overrides | Fewer noisy diffs | No |
| B13 | CI | Actions pinned by mutable tags | Medium | S | Pin maintenance | H · `explorer.yml:20–25`, `verify.yml:15–18` | Review and pin SHAs, keep read-only permissions | Reviewable action changes | No |
| B14 | Notices | Distribution omits dependency notices | Medium | M | Incomplete upstream credits | H output, M terms · no license file in dist, OFL metadata | Ship correct code and font notices, retain creator credit | Clear redistribution provenance | No |
| B15 | Blind test | Scoring materials excluded | Low | S | Future import drift | H · 0/78 mapped sources, 0/23 markers | Assert resolved production graph in build | Prevent accidental leakage | No |
| B16 | Motion | Shelves can stay stopped | Low | S | Runaway loop if guard wrong | H · 3/3 live changes, `DepartmentGlobes:197–208` | Include nonzero target when waking | Expected spin resumes | No |
| D1 | Docs | Landing page describes retired prototype | High | S | Overclaiming | H · root `README:3–10` vs `Layout` and `App` | Lead with reproducibility, story and verified site link | Portfolio clear in seconds | Yes |
| D2 | Docs | Explorer guide describes old design | Medium | S | Stale paths | H · `E/README:3–21,36–51,89–105` | Describe real stack, guide, routes and build | Reproducible onboarding | No |
| D3 | Docs | Design measurements need dates | Low | S | Erasing history | H · `DESIGN:45–50,89–111` vs fit rows | Qualify prior tests and record current measurements | Clear design reference | No |
| D4 | Docs | Cash question, billing answer | Medium | S | Prompt/key drift | H · `definitions.json:22,89` | Ask about invoice issue, regenerate key text | Score what is modeled | Yes |
| D5 | Docs | Release differences and verification scope | Low | S | Version confusion | H · `development:14–45`, dictionary, scenario guide and 27 headers | Name the release and computed inputs | Clear data consumption rules | No |
| D6 | Docs | Historical and external link drift | Low | S | Break archive provenance | H · 118/119 tracked local targets and HTTP checks | Pin study references, update artwork and repository targets | Working clean-checkout links | No |

## 4. Removal list

### The checkout and its history

**High confidence.** The index has 319 files, 28,911,009 bytes. The working copies total 28,914,668 because of newline differences. `git count-objects -vH` gave 1,495 loose objects (42.80 MiB), 741 objects in one pack (671.36 KiB), no prune candidates or garbage. Together that is about 43.46 MiB of local object storage. The command does not measure a fresh clone over the network. The server can repack, delta-compress, filter or omit unrelated objects. No clone was made.

I recommend an **ordinary forward removal** of F1–F3 after owner approval. The common historical source is [the complete a1bc014 tree](https://github.com/orlandoosorio1/Digital-Twin/tree/a1bc0140b3797cd04718e2b8de08452d05372cfe). A future owner-created archive tag would give it a memorable permanent name. Do not create a branch to maintain obsolete directions. Full history continues to contain the binaries. Rewriting it would require coordinating a freeze, identifying blobs across all refs, rewriting commits and tags, force-updating public refs, handling forks, old links and deployments, and having collaborators rebase carefully or reclone. Old clones would still exist. These public design files provide no compelling reason for that disruption. Git LFS would add a delivery dependency and migrating the history would present the same coordination issue. No individual asset here warrants it.

| Candidate | Paths · files · indexed bytes | Decision and checkout saving | Confidence |
|---|---|---|---|
| F1 | `S/` · 108 · 22,616,274 | Archive the whole study project at the existing commit · 22,616,274 B | High |
| F1 subset | `S/screenshots/` · 66 · 22,327,090 | Included above. Do not add twice. Code, docs and lockfile account for the other 42 files and 289,184 B. | High |
| F2 | `E/social/screenshots/` · 44 · 4,152,694 | Archive · 4,152,694 B | High |
| F3 | `outputs/osorio-name-inventory/Osorio name inventory.xlsx` · 1 · 25,718 | Archive as a release attachment if useful, otherwise the same tag · 25,718 B | High for dependency, medium for reader value |
| **Total** | **153 · 26,794,686** | **26.795 MB, 92.68%** · 166 tracked files and 2,116,323 B would remain before this report, replacements or new documentation | High |
| F4 | `E/social/preview-card.html` · 1 · 2,542 | Replace at the same path · assume 0 B | High |
| F4 | `E/public/og-image.png` · 1 · 178,798 | Replace at the same path · assume 0 B | High |
| F5 | `E/codex-*-prompt.md` · 5 tracked · 82,051 | Keep and relocate · 0 B | High |
| F5 local | `E/codex-audit-prompt.md` · 1 untracked · 25,579 | Leave to owner · 0 tracked B | High |
| F6 | `data/names.csv` · 1 · 24,445 | Keep · 0 B | High |
| F7 | `data/2026-12-31/` · 17 · 216,744 | Keep · 0 B | High |
| F8 | `docs/` · 5 · 36,032, `scripts/` · 8 · 102,392, `tests/` · 5 · 87,578, plus the Explorer tests in the inventory | Keep · 0 B | High |

These are **tree savings**. No bytes from F1–F3 occur as assets in the delivered site. Removing them saves essentially zero visitor transfer. If the owner wants to retain the workbook, subtract one path and 25,718 B. If the studies must remain runnable, keep their screenshots until the dependencies below have changed.

### F1 · What the study project still uses

The 66 PNGs break down as `colourways` 12 / 5,101,199 B, `counsel` 14 / 4,990,143, `dispatch` 14 / 3,504,218, `register` 14 / 4,398,198 and `today` 12 / 4,333,332. All five sets predate the settled work (`git log --oneline`, `48af2be` through `bc7cfbe`). `S/src/sheet.tsx:4–9,76` builds the original 54 paths from strings. `S/capture.mjs:34` writes captures, `S/static.mjs:3` copies the entire folder, `S/verify.mjs:100–108` recursively checks it and `S/STUDIES.md:24,101–105,124–131` links both generations. Retaining runnable studies requires retaining or replacing their images.

The verifier expects exactly 54, while 66 match its recursive predicate. `S/creative-palette.mjs:5–13` expects three token blocks. Its pattern matches one in `E/src/foundation.css:9–13`. `S/proportion.mjs:194` waits for a colourway attribute the current app never sets. These are static contradictions. I did not run the capture or verification scripts. Use the earlier revisions at `43a5550` for the original capture work and `cfc45a5` for the later Explorer comparisons. The final archive tag preserves the paths. It cannot make all historical scripts simultaneously compatible.

References cross **from** studies to Explorer. See `S/vite.config.ts:4–9`, `S/tsconfig.json:21`, `S/src/content.ts:1–36`, `S/src/drawings.tsx:2–7` and the import inventory. No Explorer runtime, CI or Vercel entry imports S. Before removing it, remove obsolete selector instructions and change historical links at `E/README.md:9,15` and `E/DESIGN.md:109` to commit-pinned links such as [the earlier proportion report](https://github.com/orlandoosorio1/Digital-Twin/blob/cfc45a5741de486c9ab9c44f7dd98053f6614a0b/apps/design-studies/proportion-report.md) and [study script](https://github.com/orlandoosorio1/Digital-Twin/blob/cfc45a5741de486c9ab9c44f7dd98053f6614a0b/apps/design-studies/proportion.mjs). Mention the old location in the briefs index. Historical path mentions are in the creative brief 45,108,143,161, study brief 29–271, project review 100,153,313,342–343, proportion brief 134,144,152,163,177 and local audit 24,122,125,292. Preserve these as dated instructions. If browser testing is adopted first, give it its own explicit tooling before taking away S’s Playwright installation. No CI filter, Vercel setting or E dependency needs removal.

### F2 and F4 · Retire captures, repair sharing

The 44 screenshots and card PNG were last changed in `cfc45a5`, preceding quiet design, restored portraits, motion, shelves and Simulations. Sampling every 97th RGB pixel with Sharp, `#171768` ranked among the top four samples in 43/44 shots. The other file was `menu-390.png`. The 1,200 × 627 card contained 6,803 navy samples and 125 cyan samples. No screenshot filename covers Simulations. Compare the current paper, stone and ink at `foundation.css:8–13`. The folder is linked at `E/README.md:21,103` and discussed in the design-studies brief 48, creative 160, project review 101,313 and proportion 166. Searching for `social/`, `screenshots/` and specific capture paths found no runtime reader of the folder. Replace the link with [the archived captures](https://github.com/orlandoosorio1/Digital-Twin/tree/cfc45a5741de486c9ab9c44f7dd98053f6614a0b/apps/explorer/social/screenshots) or remove the claim. Future full matrices belong in local scratch or release evidence. A deliberately selected current capture in the README is an editorial choice, outside the removal total.

The working share-image contract is `E/index.html:14–23` → `public/og-image.png`. `E/vite.config.ts:17–32` supplies the base. All 1,136 built HTML files carry the reference. `README.md` in E at 66 and 103 documents a manual source. `E/social/preview-card.html:2–4,18–19,26–43,52,60–65` uses a white inverted `/osorio.svg`, absent from both E/public and dist, and imports the real `GlobeStill` and live data. White on the new stone ground is wrong for that recipe. The redesign brief 55,211, creative 160 and review 101 also refer to the card. Fix the source to reproduce the existing settled styling and current local mark, then recapture at the same dimensions after local fonts and the SVG resolve. Verify the image response is a PNG and all internal image responses have image MIME types. Preserve the alt text if the depicted facts remain unchanged. No new visual direction, automatic build capture or Vercel change needed.

### F3 · The workbook is a catalog

The standard-library ZIP/XML read found one worksheet named “Name inventory”, 659 rows including three title and heading rows, 656 catalog entries and zero formulas. Its columns describe category, label, context, ID and source file. For example there are 185 job titles, 48 specialties and 34 workstreams. There are zero employee IDs and zero exact employee-name matches against the seed. It lists `data/names.csv` once as a source. Only the CSV supplies the seed identities. A whole-tree search for `outputs/`, `.xlsx` and the inventory name plus the production output found the project-review brief at 305 and the local audit at 135,294. Neither is a pipeline dependency. Preserve the sheet separately if it has client-facing value. Add a one-sentence archive note with the snapshot date. No CI, answer key, deployment or data rewrite follows.

### F5–F8 · Keep the evidence and data contract

- **Briefs.** `a1bc014` deliberately added five. The local sixth was already untracked. The historical project review at 306 describes four untracked briefs. The design-studies brief at 30 names the redesign brief and creative at 108 refers back to design studies. The instructions changed over time. No app, workflow or publication entry consumes these filenames. Move the five as a set in a future commit and add a short chronological index. Preserve originals verbatim. Get an explicit decision on the sixth. Link this report from docs if it will remain public.
- **Identity source.** `scripts/generate.py:41–46`, `tests/test_snapshot.py:325–329`, `tests/test_operations.py:172–179` and `docs/development.md:27` use it. All 1,000 pairs matched the current R2 population, including the three disambiguated entries at IDs 594, 681 and 682. The additional 35 records originate in `scripts/operations.py:369–418`. Removing or reordering identity associations risks both releases, manifest hashes, generated review, key evidence, search, links and first-name presentation. Keep the CSV even though the browser reads the generated employees instead.
- **Release 1.** `scripts/generate.py:25–27,41–58` builds it. `scripts/explore.py:9` defaults to it. `scripts/verify.py:11,24–44`, `tests/test_snapshot.py:18`, `tests/review.py:10–14` and `tests/test_operations.py:22,147–170` depend on it. The R2 test checks unchanged bytes, added columns, original rows, assignment inclusion and agreement prefixes. See also root README 26, `docs/data-dictionary.md:11–18,40` and `docs/development.md:14`. Removal would break CI, lookup defaults, dictionary links and the baseline comparison. Browser and scenario calculations read R2, but removing their independent continuity check is a poor exchange for 217 KB.
- **Reachability.** The file register below lists the reader of every script and test. `scripts/explore.py` is a documented manual entry. `docs/verification.md` is a byte-checked output. `tests/brief.py`, `review.py` and `scenario_answers.py` are imported or invoked explicitly. Discovery in `verify.py:25` covers the other Python tests and `E/package.json:15` runs the 13 Vitest files. Keep `register.test.tsx` for its current assertions. No orphan document, test or utility outside the archive groups was established.

### Local cleanup only

Recursive file count and logical byte sum, one pass after building. These 12,955 ignored files total 535,266,103 B. Rebuildable dependency and dist folders are separate from the owner’s working notes and captures. Inspect scratch and review material for one-offs first. Nothing here reduces the tracked tree or a deployment by being deleted locally.

| Ignored path | Files | Bytes | Why present |
|---|---:|---:|---|
| `scratch/` | 462 | 50,146,579 | Local rebuilds and investigations |
| `E/dist/` | 2,190 | 36,493,408 | Current production build |
| `E/node_modules/` | 4,805 | 169,292,126 | Installed Explorer tree |
| `S/dist/` | 1,153 | 26,715,990 | Existing study output from before this audit |
| `S/node_modules/` | 3,431 | 162,208,775 | Study dependencies, including measurement tools |
| `S/.review/` | 914 | 90,409,225 | Ignored review artifacts |

<details>
<summary>Tracked-file register · 319 files with sizes, provenance, purpose and readers</summary>

December 2026 dates use Git’s commit date, shown as MM-DD. Commit and byte count refer to the last change at this path and the HEAD blob, including for grouped PNGs. Readers are direct entry points or representative upstream callers, with the full cross-project moves in section 5. Tests also have the implicit Vitest or unittest reader. The audit brief and this report are outside this index.

| Path | Files | Bytes | Last change | Purpose and readers |
|---|---:|---:|---|---|
| `.editorconfig` | 1 | 275 | 12-02 · `b5e5b37` | Whitespace, UTF-8 and newline defaults / compatible editors |
| `.gitattributes` | 1 | 130 | 12-02 · `b5e5b37` | Normalise Git text to LF, except CMD checkout / Git |
| `.github/workflows/explorer.yml` | 1 | 798 | 12-02 · `beef4e5` | Node 24 app gate / GitHub push and PR paths |
| `.github/workflows/verify.yml` | 1 | 383 | 12-02 · `b5e5b37` | Python 3.12 replay / GitHub main pushes and PRs |
| `.gitignore` | 1 | 213 | 12-02 · `beef4e5` | Omit scratch, build, dependency and editor trees / Git |
| `LICENSE` | 1 | 1071 | 12-02 · `b5e5b37` | MIT grant and notices / root README, distribution |
| `README.md` | 1 | 3877 | 12-10 · `eaccc33` | Public introduction and quick start / GitHub landing, explorer footer in Layout:13 |
| `S/.gitignore` | 1 | 29 | 12-14 · `b7211d6` | Ignore local review outputs / Git |
| `S/STUDIES.md` | 1 | 20931 | 12-14 · `9d478fc` | Adoption rationale, historical colour trials / study readers and creative brief |
| `S/capture.mjs` | 1 | 3980 | 12-14 · `43a5550` | Browser capture command / STUDIES:104 |
| `S/creative-palette.mjs` | 1 | 1878 | 12-14 · `9d478fc` | Former three-palette check / STUDIES:122 |
| `S/fonts.mjs` | 1 | 1348 | 12-14 · `43a5550` | Check bundled font cuts / STUDIES:103 |
| `S/index.html` | 1 | 342 | 12-14 · `43a5550` | Root shell / Vite entry, static:15 |
| `S/package-lock.json` | 1 | 79121 | 12-14 · `bf41867` | Resolve comparison toolchain / npm ci per STUDIES:101 |
| `S/package.json` | 1 | 1024 | 12-14 · `bf41867` | Study commands and dependencies / npm, static:4 |
| `S/palette.d.mts` | 1 | 94 | 12-14 · `43a5550` | Types for palette.mjs / TS discovery and design.test |
| `S/palette.mjs` | 1 | 1729 | 12-14 · `43a5550` | Colour distances under simulated vision / creative-palette.mjs:3, design.test:2 |
| `S/proportion-report.md` | 1 | 30306 | 12-14 · `cfc45a5` | Historic before/after values / Explorer README:15, DESIGN:109, proportion:1 |
| `S/proportion.mjs` | 1 | 14570 | 12-14 · `cfc45a5` | Historical Playwright sweep / report:3, DESIGN:109 |
| `S/public/mark.svg` | 1 | 194 | 12-14 · `43a5550` | Study icon / index:6 |
| `S/public/osorio.svg` | 1 | 1129 | 12-14 · `0e9d95f` | Historic wordmark / elements:66, specimen:68 |
| `S/screenshots/colourways/*.png` | 12 | 5101199 | 12-14 · `9d478fc` | Old colour trials / STUDIES:124–131 and Explorer README:9, static:3, verify:104 |
| `S/screenshots/counsel/*.png` | 14 | 4990143 | 12-14 · `43a5550` | Dossier captures / sheet:4–9,76, capture:34, static:3, verify:101–108 |
| `S/screenshots/dispatch/*.png` | 14 | 3504218 | 12-14 · `43a5550` | Data desk captures / sheet:4–9,76, capture:34, static:3, verify:101–108 |
| `S/screenshots/register/*.png` | 14 | 4398198 | 12-14 · `720cd39` | Annual report captures / sheet:4–9,76, capture:34, static:3, verify:101–108 |
| `S/screenshots/today/*.png` | 12 | 4333332 | 12-14 · `b7211d6` | Historical baseline / sheet:4–9,76, capture:34, static:3, verify:101–108 |
| `S/serve.mjs` | 1 | 994 | 12-14 · `43a5550` | Subfolder test server / STUDIES:103 |
| `S/src/annual.css` | 1 | 11647 | 12-14 · `720cd39` | Annual report layouts / main:5 |
| `S/src/avatars.d.ts` | 1 | 72 | 12-14 · `bf41867` | Virtual portrait types / TS, study avatar rendering |
| `S/src/common.css` | 1 | 9775 | 12-14 · `43a5550` | Shared primitives / main:2 |
| `S/src/content.ts` | 1 | 10706 | 12-14 · `720cd39` | Current Explorer data to study inventory / contract:1, design.test:4, design:2, desk:3, drawings:1, elements:3, home:2, pages.test:5, pages.test:34, pages:5, records:3, sheet:3, specimen:1 |
| `S/src/contract.tsx` | 1 | 2458 | 12-14 · `43a5550` | Content checklists / elements:5, pages.test:3, pages:4 |
| `S/src/counsel.css` | 1 | 11411 | 12-14 · `43a5550` | Dossier theme and fonts / main:6 |
| `S/src/design.test.ts` | 1 | 839 | 12-14 · `43a5550` | Contrast and palette assertions / study Vitest |
| `S/src/design.ts` | 1 | 3274 | 12-14 · `9d478fc` | Themes, paint and navigation helpers / design.test:3, drawings:5, elements:2, home:3, pages:6, records:6, sheet:2, specimen:2 |
| `S/src/desk.tsx` | 1 | 4420 | 12-14 · `720cd39` | Data desk graphics / home:1, records:1 |
| `S/src/dispatch.css` | 1 | 15982 | 12-14 · `43a5550` | Data desk theme and fonts / main:7 |
| `S/src/drawings.tsx` | 1 | 8553 | 12-14 · `720cd39` | Static illustrations from Explorer geometry / desk:4, home:5, records:8, specimen:4 |
| `S/src/elements.tsx` | 1 | 8035 | 12-14 · `720cd39` | Masthead and shared edition elements / desk:5, desk:6, drawings:6, home:4, pages:8, records:7, specimen:3 |
| `S/src/home.tsx` | 1 | 2176 | 12-14 · `720cd39` | Study covers / pages:2 |
| `S/src/layout.css` | 1 | 5884 | 12-14 · `43a5550` | Edition layout / main:3 |
| `S/src/main.tsx` | 1 | 529 | 12-14 · `43a5550` | Mount study selected by filename / index:11 |
| `S/src/pages.test.tsx` | 1 | 3759 | 12-14 · `720cd39` | Content checks / study Vitest |
| `S/src/pages.tsx` | 1 | 1817 | 12-14 · `43a5550` | Edition route map / main:9, pages.test:4, render:2 |
| `S/src/records.tsx` | 1 | 9488 | 12-14 · `720cd39` | People, records and organization / pages:3 |
| `S/src/register.css` | 1 | 955 | 12-14 · `720cd39` | Register theme and fonts / main:4 |
| `S/src/render.tsx` | 1 | 287 | 12-14 · `bf41867` | Emit HTML strings / static.mjs:14 |
| `S/src/sheet.css` | 1 | 3908 | 12-14 · `43a5550` | Comparison sheet layout / main:1 |
| `S/src/sheet.tsx` | 1 | 3540 | 12-14 · `43a5550` | Contact sheet and PNG paths / pages:1 |
| `S/src/specimen.tsx` | 1 | 3922 | 12-14 · `720cd39` | Type and controls specimens / pages:7 |
| `S/static.mjs` | 1 | 1074 | 12-14 · `43a5550` | Write pages, screenshot tree and licences / package build |
| `S/tsconfig.json` | 1 | 818 | 12-14 · `bf41867` | TS checks and aliases / tsc |
| `S/verify.mjs` | 1 | 5341 | 12-14 · `43a5550` | Browser and capture assertions / STUDIES:103 |
| `S/vite.config.ts` | 1 | 845 | 12-14 · `bf41867` | Aliases, avatar build and split / Vite, Vitest |
| `E/DESIGN.md` | 1 | 16625 | 12-15 · `0eb9104` | Design reference / Explorer README:15,21, earlier briefs |
| `E/README.md` | 1 | 13106 | 12-14 · `cfc45a5` | Local and deployment guide / root README:53, workbook |
| `E/codex-creative-pass-prompt.md` | 1 | 12395 | 12-15 · `a1bc014` | Register colours and creative pass / historical brief, a1bc014 |
| `E/codex-design-studies-prompt.md` | 1 | 19062 | 12-15 · `a1bc014` | Three alternative studies / creative brief:108, historical context |
| `E/codex-project-review-prompt.md` | 1 | 19021 | 12-15 · `a1bc014` | Old review and scenario proposal / historical brief, a1bc014 |
| `E/codex-proportion-pass-prompt.md` | 1 | 12076 | 12-15 · `a1bc014` | First-screen targets / historical brief, a1bc014 |
| `E/codex-redesign-prompt.md` | 1 | 19497 | 12-15 · `a1bc014` | Editorial migration / design-studies brief:30 |
| `E/index.html` | 1 | 2159 | 12-15 · `f6b8c5d` | Shell, arrive flag and share tags / Vite, prerender:46–48 |
| `E/package-lock.json` | 1 | 56340 | 12-14 · `48af2be` | Locked dependency graph / npm ci, explorer.yml cache, Vercel |
| `E/package.json` | 1 | 936 | 12-14 · `48af2be` | npm commands and runtime / local, CI, Vercel |
| `E/plugins/avatars.ts` | 1 | 11104 | 12-14 · `9d478fc` | Build and serve versioned portraits / S/vite.config:4, avatars.test:16, vite.config:5 |
| `E/plugins/firstNames.ts` | 1 | 5123 | 12-07 · `e204e58` | Name presentation map / avatars:8, avatars.test:17 |
| `E/plugins/prerender.ts` | 1 | 3523 | 12-07 · `8b01591` | SSR writer and preview fallback / vite.config:6 |
| `E/public/favicon.svg` | 1 | 320 | 12-14 · `48af2be` | Orbital mark / index:8, Layout, AboutProject |
| `E/public/og-image.png` | 1 | 178798 | 12-14 · `cfc45a5` | Shared card / index:18, Explorer README:66 |
| `E/social/preview-card.html` | 1 | 2542 | 12-14 · `ac28a24` | Manual card source / Explorer README:66 |
| `E/social/screenshots/*.png` | 44 | 4152694 | 12-14 · `cfc45a5` | Old Explorer captures / Explorer README:21 and historical briefs |
| `E/src/App.tsx` | 1 | 1985 | 12-15 · `bc7cfbe` | Route switch / main:4, prerender:3, editorial.test:4, pages.test:4, prerender.test:4, register.test:4 |
| `E/src/avatars.d.ts` | 1 | 179 | 12-07 · `e204e58` | Declare virtual:avatars / tsc, Avatar and EmployeeField |
| `E/src/components/AboutProject.tsx` | 1 | 7866 | 12-15 · `bc7cfbe` | First-visit and footer dialog / Layout:7 |
| `E/src/components/Avatar.tsx` | 1 | 557 | 12-15 · `eef8558` | Portrait image / AboutProject:8, EmployeeField:8, ReportingLines:5, SimulationCanvas:6, SimulationEnvironment:8, SimulationGlobe:5, Person:3, Workstream:1 |
| `E/src/components/Blocks.tsx` | 1 | 2503 | 12-14 · `c02e1d3` | Statement block renderer / Documents:4 |
| `E/src/components/DepartmentGlobes.tsx` | 1 | 14654 | 12-15 · `0eb9104` | Shelves, linking and spin / Departments:2 |
| `E/src/components/EmployeeField.tsx` | 1 | 55435 | 12-15 · `eef8558` | Overview globe, portraits and controls / preview-card.html:63, Overview:3 |
| `E/src/components/EngagementConstellations.tsx` | 1 | 12605 | 12-15 · `8c240c3` | Team plates and bloom / Engagement:1, Overview:4 |
| `E/src/components/Icons.tsx` | 1 | 1745 | 12-09 · `edd1305` | Shared SVG icons / EmployeeField:38, Layout:8, ReportingOrbit:18, SimulationGlobe:6 |
| `E/src/components/Layout.tsx` | 1 | 12166 | 12-15 · `bc7cfbe` | Masthead, search, navigation and footer / App:2 |
| `E/src/components/OnThisPage.tsx` | 1 | 5579 | 12-15 · `c7bb755` | Section list, adoption and scrolling / main:5, Departments:4, Documents:2, Engagement:2, Overview:5, Search:1, System:1, Workstream:2, prerender:4 |
| `E/src/components/Page.tsx` | 1 | 3202 | 12-14 · `03d9403` | Title, facts, breadcrumbs and recovery / App:3, Departments:7, Documents:7, Engagement:5, Engagements:3, Organization:1, Overview:6, People:5, Person:12, Search:3, Simulations:5, System:4, Systems:4, Workstream:5, prerender:5 |
| `E/src/components/ReportingLines.tsx` | 1 | 6012 | 12-14 · `c02e1d3` | Line and client-work cards / Person:13 |
| `E/src/components/ReportingOrbit.tsx` | 1 | 50372 | 12-15 · `c7bb755` | Orbit, camera, search and trace / Organization:2 |
| `E/src/components/Rolling.tsx` | 1 | 1395 | 12-15 · `02bf450` | Rolling count transition / SimulationCanvas:7, People:6, Systems:5 |
| `E/src/components/SimulationCanvas.tsx` | 1 | 6569 | 12-15 · `bc7cfbe` | Stage, switch and detail UI / SimulationEnvironment:9 |
| `E/src/components/SimulationEnvironment.tsx` | 1 | 11579 | 12-15 · `bc7cfbe` | Run, groups and roster state / Simulations:6 |
| `E/src/components/SimulationGlobe.tsx` | 1 | 9537 | 12-15 · `bc7cfbe` | Run canvas and input / SimulationCanvas:8 |
| `E/src/components/Table.tsx` | 1 | 4037 | 12-14 · `c02e1d3` | Responsive labels and sticky headers / Blocks:3, links:4, Departments:8, Documents:8, Engagement:6, Engagements:4, People:7, Person:14, System:5, Systems:6, Workstream:6 |
| `E/src/components/constellation.ts` | 1 | 4634 | 12-15 · `8c240c3` | Disc geometry and bloom / S/src/drawings:7, AboutProject:9, EngagementConstellations:7, constellation.test:12 |
| `E/src/components/departmentGlobe.ts` | 1 | 6176 | 12-15 · `0eb9104` | Shelf and level geometry / DepartmentGlobes:18, Departments:3, departmentGlobe.test:12 |
| `E/src/components/globe.ts` | 1 | 11363 | 12-15 · `c7bb755` | Sphere math, camera and hit testing / S/src/drawings:2, DepartmentGlobes:19, EmployeeField:37, SimulationGlobe:7, globe.test:27 |
| `E/src/components/lines.ts` | 1 | 9078 | 12-10 · `fe7cdcf` | Reporting and delivery layout / S/src/content:36, S/src/drawings:4, ReportingLines:6, lines.test:9 |
| `E/src/components/links.tsx` | 1 | 1943 | 12-14 · `9d478fc` | Record links and lookup labels / ReportingLines:7, ReportingOrbit:19, Departments:6, Documents:5, Engagement:4, Engagements:2, People:3, Person:11, Simulations:3, System:3, Systems:2, Workstream:4 |
| `E/src/components/motion.ts` | 1 | 5749 | 12-15 · `02bf450` | Motion hooks and scroll signals / Layout:9, OnThisPage:3, ReportingOrbit:20, SimulationGlobe:8, Table:2, Documents:6, People:4, Simulations:4, Systems:3 |
| `E/src/components/orbit.ts` | 1 | 21366 | 12-15 · `c7bb755` | Ring layout, hit tests and camera / S/src/content:35, S/src/drawings:3, ReportingOrbit:49, orbit.test:27 |
| `E/src/components/simulation-environment.css` | 1 | 17192 | 12-15 · `bc7cfbe` | Run styles / SimulationEnvironment:18 |
| `E/src/components/simulationPreview.ts` | 1 | 3108 | 12-15 · `bc7cfbe` | Account groups from the snapshot / SimulationCanvas:9, SimulationEnvironment:17, simulations.test:4 |
| `E/src/components/welcome.css` | 1 | 5792 | 12-15 · `bc7cfbe` | Guide styles / AboutProject:10 |
| `E/src/data/csv.ts` | 1 | 1562 | 12-02 · `a952591` | CSV parser / avatars:7, model:1, units.test:2 |
| `E/src/data/dates.ts` | 1 | 2613 | 12-02 · `a952591` | Date arithmetic and formatting / S/src/content:34, S/src/desk:2, EmployeeField:6, Layout:3, SimulationCanvas:1, SimulationEnvironment:2, model:2, queries:1, Documents:9, Engagement:7, Person:15, System:6, Workstream:7, company.test:2, units.test:3 |
| `E/src/data/departmentColors.ts` | 1 | 2089 | 12-14 · `48af2be` | Department colour maps and CSS bindings / S/src/design:3, AboutProject:4, Avatar:2, DepartmentGlobes:3, EmployeeField:5, EngagementConstellations:3, Layout:5, Page:2, ReportingOrbit:14, SimulationEnvironment:3, SimulationGlobe:2, links:2, Departments:12, Documents:1, Engagement:20, Engagements:7, Person:2, avatars.test:18 |
| `E/src/data/labels.ts` | 1 | 2706 | 12-02 · `a952591` | Number and enum formatting / S/src/content:16, S/src/contract:2, S/src/desk:1, S/src/drawings:25, S/src/records:5, preview-card.html:65, AboutProject:5, DepartmentGlobes:4, EmployeeField:7, EngagementConstellations:4, Page:3, ReportingOrbit:15, SimulationCanvas:2, SimulationEnvironment:4, queries:2, Departments:9, Engagement:17, Engagements:5, Overview:7, People:8, Person:16, System:7, Systems:7, Workstream:8, register.test:7 |
| `E/src/data/model.ts` | 1 | 15723 | 12-02 · `a952591` | Rows, coverage rules and indexes / S/src/content:2, Avatar:3, ReportingLines:3, ReportingOrbit:16, SimulationCanvas:3, SimulationEnvironment:5, SimulationGlobe:3, orbit:1, simulationPreview:1, labels:1, queries:3, search:1, snapshot:22, Departments:10, Engagement:18, People:9, Person:17, System:8, Workstream:9, orbit.test:28 |
| `E/src/data/queries.ts` | 1 | 3228 | 12-02 · `a952591` | Team, SOW and status queries / S/src/content:26, S/src/records:4, AboutProject:6, EngagementConstellations:5, SimulationCanvas:4, SimulationEnvironment:6, simulationPreview:2, Departments:11, Documents:10, Engagement:19, Engagements:6, Overview:8, People:10, Person:18, System:9, Workstream:10, prerender:6, company.test:3, editorial.test:5, register.test:6, simulations.test:5 |
| `E/src/data/search.ts` | 1 | 2821 | 12-09 · `edd1305` | Local search / orbit:2, Search:4, company.test:4 |
| `E/src/data/snapshot.ts` | 1 | 2534 | 12-07 · `fbd2968` | Published imports and model singleton / S/src/content:1, S/src/elements:4, preview-card.html:64, AboutProject:7, DepartmentGlobes:5, EmployeeField:9, EngagementConstellations:6, Layout:4, ReportingLines:4, ReportingOrbit:17, SimulationCanvas:5, SimulationEnvironment:7, SimulationGlobe:4, lines:12, links:3, simulationPreview:3, queries:4, Departments:13, Documents:11, Engagement:21, Engagements:8, Overview:9, People:11, Person:19, Search:5, Simulations:7, System:10, Systems:8, Workstream:11, prerender:7, avatars.test:19, company.test:5, editorial.test:6, globe.test:28, lines.test:10, orbit.test:29, pages.test:5, prerender.test:5, register.test:5, simulations.test:3 |
| `E/src/data/sow.ts` | 1 | 3190 | 12-02 · `a952591` | Statement parser / Blocks:2, queries:5, units.test:4 |
| `E/src/department-globes.css` | 1 | 4594 | 12-15 · `0eb9104` | Department shelves / main:12 |
| `E/src/directories.css` | 1 | 11638 | 12-15 · `02bf450` | Tables, directories and results / main:9 |
| `E/src/foundation.css` | 1 | 6681 | 12-14 · `48af2be` | Fonts, tokens and controls / preview-card.html:60, main:6 |
| `E/src/main.tsx` | 1 | 1665 | 12-15 · `0eb9104` | Adopt HTML or mount / index:36, index.html:36 |
| `E/src/orbit.css` | 1 | 11074 | 12-15 · `c7bb755` | Organization styling / main:11 |
| `E/src/overview.css` | 1 | 19456 | 12-15 · `8c240c3` | Cover and team styling / main:8 |
| `E/src/pages/Departments.tsx` | 1 | 10172 | 12-15 · `0eb9104` | Both department routes / App:4 |
| `E/src/pages/Documents.tsx` | 1 | 3608 | 12-15 · `02bf450` | List and agreement routes / App:5 |
| `E/src/pages/Engagement.tsx` | 1 | 10925 | 12-14 · `03d9403` | Engagement detail / App:6 |
| `E/src/pages/Engagements.tsx` | 1 | 2997 | 12-15 · `02bf450` | Engagement index / App:7 |
| `E/src/pages/Organization.tsx` | 1 | 714 | 12-14 · `cfc45a5` | Reporting chart route / App:8 |
| `E/src/pages/Overview.tsx` | 1 | 2853 | 12-14 · `03d9403` | Overview and closing band / App:9, Layout:6 |
| `E/src/pages/People.tsx` | 1 | 7412 | 12-15 · `02bf450` | People filter and paging / App:10 |
| `E/src/pages/Person.tsx` | 1 | 7836 | 12-14 · `03d9403` | Employee detail / App:11 |
| `E/src/pages/Search.tsx` | 1 | 2601 | 12-14 · `cfc45a5` | Grouped search results / App:12 |
| `E/src/pages/Simulations.tsx` | 1 | 15396 | 12-15 · `bc7cfbe` | Library and run switch / App:13 |
| `E/src/pages/System.tsx` | 1 | 7165 | 12-14 · `03d9403` | System detail / App:14 |
| `E/src/pages/Systems.tsx` | 1 | 5082 | 12-15 · `02bf450` | System directory / App:15 |
| `E/src/pages/Workstream.tsx` | 1 | 5840 | 12-14 · `03d9403` | Delivery team detail / App:16 |
| `E/src/pages/simulations.css` | 1 | 4443 | 12-15 · `bc7cfbe` | Library styles / Simulations:8 |
| `E/src/prerender.tsx` | 1 | 2435 | 12-15 · `bc7cfbe` | Route enumeration and SSR / vite.config:42, prerender:56–58, prerender:59, prerender.test:6, simulations.test:2 |
| `E/src/records.css` | 1 | 14638 | 12-15 · `eef8558` | Detail and article styling / main:10 |
| `E/src/styles.css` | 1 | 8518 | 12-15 · `ecebded` | Shell and shared motion / main:7 |
| `E/src/test/avatars.test.ts` | 1 | 4379 | 12-07 · `e204e58` | Portrait guarantees / Vitest, explorer.yml |
| `E/src/test/company.test.ts` | 1 | 5769 | 12-02 · `a952591` | Model totals and joins / Vitest, explorer.yml |
| `E/src/test/constellation.test.ts` | 1 | 4203 | 12-15 · `8c240c3` | Team layouts / Vitest, explorer.yml |
| `E/src/test/departmentGlobe.test.ts` | 1 | 3996 | 12-15 · `0eb9104` | Department spheres / Vitest, explorer.yml |
| `E/src/test/editorial.test.tsx` | 1 | 5560 | 12-15 · `02bf450` | Editorial markup / Vitest, explorer.yml |
| `E/src/test/globe.test.ts` | 1 | 12903 | 12-15 · `c7bb755` | Sphere math / Vitest, explorer.yml |
| `E/src/test/lines.test.ts` | 1 | 9392 | 12-10 · `fe7cdcf` | Reporting paths / Vitest, explorer.yml |
| `E/src/test/orbit.test.ts` | 1 | 13418 | 12-15 · `c7bb755` | Ring and camera math / Vitest, explorer.yml |
| `E/src/test/pages.test.tsx` | 1 | 2959 | 12-15 · `02bf450` | Record and heading contract / Vitest, explorer.yml |
| `E/src/test/prerender.test.tsx` | 1 | 2651 | 12-07 · `8b01591` | SSR routes, titles and index / Vitest, explorer.yml |
| `E/src/test/register.test.tsx` | 1 | 2310 | 12-14 · `c02e1d3` | Register data and markup / Vitest, explorer.yml |
| `E/src/test/simulations.test.ts` | 1 | 8405 | 12-15 · `bc7cfbe` | Scenarios, group scope and guide / Vitest, explorer.yml |
| `E/src/test/units.test.ts` | 1 | 2299 | 12-02 · `a952591` | Parser and utility cases / Vitest, explorer.yml |
| `E/tsconfig.json` | 1 | 674 | 12-07 · `e204e58` | Strict TS and data alias / tsc |
| `E/vercel.json` | 1 | 575 | 12-07 · `8b01591` | Install, build, static routing and headers / Vercel, Explorer README |
| `E/vite.config.ts` | 1 | 2177 | 12-07 · `8b01591` | Plugins, allowed root and alias / Vite, Vitest, prerender:50–56 |
| `config/company.json` | 1 | 2431 | 12-07 · `e340ea8` | Approved snapshot, staffing, calendar and catalog / generate:112, development:26 |
| `data/2026-12-31-r2/access_policy.csv` | 1 | 1825 | 12-02 · `b5e5b37` | R2 Entitlement rules / test_operations |
| `data/2026-12-31-r2/assignments.csv` | 1 | 70338 | 12-02 · `b5e5b37` | R2 Roster and date windows / test_operations, scenario_answers, snapshot:8 |
| `data/2026-12-31-r2/billing_milestones.csv` | 1 | 2406 | 12-02 · `b5e5b37` | R2 Payment triggers / test_operations, scenario_answers, snapshot:16 |
| `data/2026-12-31-r2/clients.csv` | 1 | 449 | 12-02 · `b5e5b37` | R2 Clients / test_operations, snapshot:9 |
| `data/2026-12-31-r2/departments.csv` | 1 | 750 | 12-02 · `b5e5b37` | R2 Organization / test_operations, scenario_answers, snapshot:10 |
| `data/2026-12-31-r2/employees.csv` | 1 | 137610 | 12-02 · `b5e5b37` | R2 Directory / test_operations, scenario_answers, snapshot:12 |
| `data/2026-12-31-r2/engagement_systems.csv` | 1 | 2433 | 12-02 · `b5e5b37` | R2 Delivery dependencies / test_operations, scenario_answers, snapshot:13 |
| `data/2026-12-31-r2/engagements.csv` | 1 | 4103 | 12-02 · `b5e5b37` | R2 Agreements and progress / test_operations, scenario_answers, snapshot:14 |
| `data/2026-12-31-r2/holidays.csv` | 1 | 592 | 12-02 · `b5e5b37` | R2 Working calendar / test_operations, scenario_answers |
| `data/2026-12-31-r2/invoices.csv` | 1 | 3039 | 12-02 · `b5e5b37` | R2 Billing ledger / test_operations, scenario_answers, snapshot:15 |
| `data/2026-12-31-r2/manifest.json` | 1 | 4417 | 12-07 · `e340ea8` | R2 hashes and counts / test_operations:438, scenario_answers:45, snapshot:6, explore:28 when selected |
| `data/2026-12-31-r2/offices.csv` | 1 | 217 | 12-02 · `b5e5b37` | R2 Locations / test_operations, scenario_answers, snapshot:17 |
| `data/2026-12-31-r2/rate_card.csv` | 1 | 164 | 12-02 · `b5e5b37` | R2 Hourly economics / test_operations, scenario_answers |
| `data/2026-12-31-r2/sows/ENG-001.md` | 1 | 1247 | 12-07 · `e340ea8` | R2 agreement ENG-001 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-002.md` | 1 | 2176 | 12-07 · `e340ea8` | R2 agreement ENG-002 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-003.md` | 1 | 1244 | 12-07 · `e340ea8` | R2 agreement ENG-003 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-004.md` | 1 | 1471 | 12-07 · `e340ea8` | R2 agreement ENG-004 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-005.md` | 1 | 1217 | 12-07 · `e340ea8` | R2 agreement ENG-005 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-006.md` | 1 | 1424 | 12-07 · `e340ea8` | R2 agreement ENG-006 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sows/ENG-007.md` | 1 | 1247 | 12-07 · `e340ea8` | R2 agreement ENG-007 / test_operations:169–170,232,266, snapshot:24, release-2-data-review |
| `data/2026-12-31-r2/sponsors.csv` | 1 | 472 | 12-02 · `b5e5b37` | R2 Client contacts / test_operations, snapshot:18 |
| `data/2026-12-31-r2/staffing_plan.csv` | 1 | 715 | 12-02 · `b5e5b37` | R2 Target matrix / test_operations, snapshot:19 |
| `data/2026-12-31-r2/system_access.csv` | 1 | 374305 | 12-02 · `b5e5b37` | R2 Accounts and last use / test_operations, scenario_answers, snapshot:7 |
| `data/2026-12-31-r2/system_dependencies.csv` | 1 | 1924 | 12-02 · `b5e5b37` | R2 Service edges / test_operations, scenario_answers, snapshot:11 |
| `data/2026-12-31-r2/systems.csv` | 1 | 5680 | 12-02 · `b5e5b37` | R2 Catalog and owners / test_operations, scenario_answers, snapshot:20 |
| `data/2026-12-31-r2/workstreams.csv` | 1 | 6783 | 12-02 · `b5e5b37` | R2 Delivery teams / test_operations, snapshot:21 |
| `data/2026-12-31/assignments.csv` | 1 | 67977 | 12-02 · `b5e5b37` | R1 Roster and date windows / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/clients.csv` | 1 | 449 | 12-02 · `b5e5b37` | R1 Clients / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/departments.csv` | 1 | 750 | 12-02 · `b5e5b37` | R1 Organization / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/employees.csv` | 1 | 125117 | 12-02 · `b5e5b37` | R1 Directory / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/engagements.csv` | 1 | 3798 | 12-02 · `b5e5b37` | R1 Agreements and progress / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/manifest.json` | 1 | 2785 | 12-07 · `e340ea8` | R1 hashes and counts / test_snapshot:307, explore:28, development:14 |
| `data/2026-12-31/sows/ENG-001.md` | 1 | 956 | 12-07 · `e340ea8` | R1 agreement ENG-001 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-002.md` | 1 | 1028 | 12-07 · `e340ea8` | R1 agreement ENG-002 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-003.md` | 1 | 968 | 12-07 · `e340ea8` | R1 agreement ENG-003 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-004.md` | 1 | 822 | 12-07 · `e340ea8` | R1 agreement ENG-004 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-005.md` | 1 | 929 | 12-07 · `e340ea8` | R1 agreement ENG-005 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-006.md` | 1 | 883 | 12-07 · `e340ea8` | R1 agreement ENG-006 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sows/ENG-007.md` | 1 | 831 | 12-07 · `e340ea8` | R1 agreement ENG-007 / test_snapshot:166, test_operations:169, dictionary:15 |
| `data/2026-12-31/sponsors.csv` | 1 | 472 | 12-02 · `b5e5b37` | R1 Client contacts / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/staffing_plan.csv` | 1 | 715 | 12-02 · `b5e5b37` | R1 Target matrix / test_snapshot, test_operations baseline, dictionary:18 |
| `data/2026-12-31/systems.csv` | 1 | 1481 | 12-02 · `b5e5b37` | R1 Catalog and owners / test_snapshot, test_operations baseline, explore |
| `data/2026-12-31/workstreams.csv` | 1 | 6783 | 12-02 · `b5e5b37` | R1 Delivery teams / test_snapshot, test_operations baseline, explore |
| `data/names.csv` | 1 | 24445 | 12-02 · `b5e5b37` | Permanent source identities / generate:42, test_snapshot:326, test_operations:174, development:27 |
| `docs/data-dictionary.md` | 1 | 8934 | 12-07 · `e340ea8` | Field semantics and joins / root README, scenarios:7, release-2-data-review:31 |
| `docs/development.md` | 1 | 4282 | 12-02 · `b5e5b37` | Commands and reproduction / root README, release-2-data-review:37 |
| `docs/release-2-data-review.md` | 1 | 9275 | 12-10 · `eaccc33` | Delivery evidence and limits / root README |
| `docs/scenarios.md` | 1 | 1234 | 12-02 · `b5e5b37` | Blind evaluation protocol / root README |
| `docs/verification.md` | 1 | 12307 | 12-07 · `e340ea8` | Generated named R1 review / review.py → verify:39–42, root README |
| `outputs/osorio-name-inventory/Osorio name inventory.xlsx` | 1 | 25718 | 12-07 · `e340ea8` | Label index / human reference, no pipeline reader located (F3) |
| `scenarios/answer_key.json` | 1 | 37542 | 12-02 · `b5e5b37` | Machine scoring reference / scenario_answers:420–423, test_operations:455–456, docs/scenarios |
| `scenarios/answer_key.md` | 1 | 12833 | 12-02 · `b5e5b37` | Readable scores / scenario_answers:364–411, test_operations:457, docs/scenarios |
| `scenarios/definitions.json` | 1 | 8447 | 12-02 · `b5e5b37` | Eight cases, scoring assumptions and expectations / scenario_answers:347–356, test_operations:458, both scenario and R2 review docs |
| `scripts/explore.py` | 1 | 4700 | 12-02 · `b5e5b37` | CSV lookup CLI, R1 default / root README, development:38–45 |
| `scripts/generate.py` | 1 | 6082 | 12-02 · `b5e5b37` | Build, compare and publish both packs / verify:29–34, development:8–10 |
| `scripts/operations.py` | 1 | 42264 | 12-02 · `b5e5b37` | Adds offices, billing and systems / generate:15,57, development:30 |
| `scripts/portfolio.py` | 1 | 21617 | 12-07 · `e340ea8` | Agreements, workstreams and staffing targets / generate:16,45, development:28 |
| `scripts/python.cmd` | 1 | 438 | 12-02 · `b5e5b37` | Select Windows interpreter / README, development, manual runs |
| `scripts/staffing.py` | 1 | 9881 | 12-02 · `b5e5b37` | Fill delivery seats deterministically / generate:17,46, development:29 |
| `scripts/verify.py` | 1 | 2061 | 12-02 · `b5e5b37` | Acceptance, exact replay and report gate / verify.yml, README, development |
| `scripts/workforce.py` | 1 | 15349 | 12-02 · `b5e5b37` | Build hierarchy, grades and responsibilities / generate:18,44, operations:15, development:28 |
| `tests/brief.py` | 1 | 2203 | 12-02 · `b5e5b37` | Independent reference constants / both test suites, review.py |
| `tests/review.py` | 1 | 9541 | 12-02 · `b5e5b37` | Produce named R1 review from exports / verify:40, development:20 |
| `tests/scenario_answers.py` | 1 | 23324 | 12-02 · `b5e5b37` | Recalculate scenarios / test_operations:18,454–458, development:21, docs/scenarios |
| `tests/test_operations.py` | 1 | 28950 | 12-10 · `eaccc33` | R2 acceptance and failure fixtures / unittest discovery, development:31 |
| `tests/test_snapshot.py` | 1 | 23560 | 12-02 · `b5e5b37` | R1 checks and fixtures / unittest, test_operations:19, review:10–11 |

</details>

## 5. Proposed structure

**S1–S4 · High confidence on dependencies. The layout and timing are recommendations of taste.** Optimize the path a reviewer follows from the project story to the exports, independent checks and running site. The Python root already does that well. A root npm workspace would change install boundaries, lockfile, module resolution, action cache keys and possibly host setup for the benefit of an app that should be archived. Keep E self-contained. If S stays temporarily, retain the separate manifests and locks. It already reaches into E through `@explorer`, so a workspace alone would not decouple it. Reconsider only if there are two maintained, co-released Node clients.

### Current tree, abridged

```text
.
├── README.md  LICENSE  .editorconfig  .gitattributes  .gitignore
├── .github/workflows/  explorer.yml  verify.yml
├── config/company.json
├── data/  names.csv  2026-12-31/  2026-12-31-r2/
├── scenarios/  definitions.json  answer_key.{json,md}
├── scripts/  python.cmd  generate.py  verify.py  explore.py  + 4 builders
├── tests/  brief.py  test_{snapshot,operations}.py  review.py  scenario_answers.py
├── docs/  5 documents
├── outputs/osorio-name-inventory/  workbook
└── apps/
    ├── design-studies/  src/  screenshots/  captures and checks  npm files
    └── explorer/  README.md  DESIGN.md  5 tracked briefs (+ 1 local)
        ├── npm files  tsconfig.json  vite.config.ts  vercel.json  index.html
        ├── plugins/  public/  social/{preview-card.html,screenshots/}
        └── src/  main.tsx  App.tsx  prerender.tsx  avatars.d.ts  7 CSS files
            ├── pages/       route components + 1 CSS file
            ├── components/  JSX, geometry, query logic, hooks + 2 CSS files
            ├── data/        snapshot adapter, model, queries and formatting
            └── test/        13 test files
```

### Proposed tree after approved batches

```text
.
├── README.md  LICENSE  .editorconfig  .gitattributes  .gitignore
├── .github/workflows/
├── config/  data/  scenarios/  scripts/  tests/     unchanged boundaries
├── docs/
│   ├── data-dictionary.md  development.md  scenarios.md
│   ├── release-2-data-review.md  verification.md  audit-report.md
│   └── briefs/explorer/  README.md  codex-*-prompt.md
└── apps/explorer/
    ├── README.md  DESIGN.md  npm and build configuration  index.html
    ├── public/  plugins/  social/preview-card.html
    └── src/  main.tsx  App.tsx  prerender.tsx  avatars.d.ts
        ├── pages/       route entry points
        ├── components/  JSX, view-specific behavior and motion hooks
        │   └── canvas/  shared browser setup, camera input and scene painters
        ├── geometry/    numerical layout and projection with explicit inputs
        ├── data/        files, model, selectors, preview scope and record chains
        ├── styles/      the ten global sheets in one explicit import order
        └── test/        data, geometry, rendering and integration contracts
```

Keep one-off traces, captures and trial reports out of the production project. Use already ignored `scratch/` locally or an attached release artifact for deliberate publication. Keep a small decision record and dated evidence in `docs/`. A blind exercise should never receive that folder. The two large controllers do justify narrower modules. The small page and table components do not justify a new package. Keep the integrated tests together. They frequently cross boundaries between records, SSR, geometry, labels and pages. Do not move tests solely to imitate a colocated convention.

### Move map and reference ledger

Paths below are under `E/src/` unless qualified. Every match in braces preserves its basename. For multiline imports the line is the module string. Stable importers outside each row require no edit.

| Current → proposed | All direct reference changes and reason |
|---|---|
| `E/codex-{redesign,design-studies,creative-pass,proportion-pass,project-review}-prompt.md` → `docs/briefs/explorer/` with the same five names | The index should say which commit each brief describes, that dated paths are historical, and that later work supersedes earlier instructions. Root README 31,55–60 can link the index. No code imports. Do not silently include the local sixth. |
| `S/`, `E/social/screenshots/`, workbook → archive at `a1bc014` | Link replacements and historical references are in F1–F3. The share source and PNG remain at their addresses. No imports point from E to S. |
| `components/constellation.ts` → `geometry/constellation.ts` | `components/AboutProject.tsx:9` and `EngagementConstellations.tsx:7` change `./constellation` to `../geometry/constellation`. `test/constellation.test.ts:12` similarly changes `../components/` to `../geometry/`. |
| `components/globe.ts` → `geometry/globe.ts` | `components/DepartmentGlobes.tsx:19`, `EmployeeField.tsx:37`, `SimulationGlobe.tsx:7` and `test/globe.test.ts:27` use `../geometry/globe`. |
| `components/departmentGlobe.ts` → `geometry/departmentGlobe.ts` | `components/DepartmentGlobes.tsx:18`, `pages/Departments.tsx:3` and `test/departmentGlobe.test.ts:12` use `../geometry/departmentGlobe`. |
| `components/orbit.ts` → `geometry/orbit.ts` | `components/ReportingOrbit.tsx:49` and `test/orbit.test.ts:27` use `../geometry/orbit`. Its type-only model and pure search normalizer imports at 1–2 keep `../data/`. This file also contains the people matcher at 499. Leave it with its only UI while it stays independent of the snapshot instance. |
| `components/lines.ts` → `geometry/lines.ts` plus `data/peopleLines.ts` | Move the whole file first if tracking history matters. Then take the snapshot import at 12 and the reporting/delivery selectors and their types at 53–114 to data, with `./snapshot`. Keep the layout types and `layOutLines` in geometry. Split `components/ReportingLines.tsx:6` and `test/lines.test.ts:2–9` between `../data/peopleLines` for the two selectors and `../geometry/lines` for the layout and types. |
| `components/simulationPreview.ts` → `data/simulationPreview.ts` | This module queries company records. Its lines 1–3 become `./model`, `./queries` and `./snapshot`. `components/SimulationCanvas.tsx:9`, `SimulationEnvironment.tsx:17` and `test/simulations.test.ts:4` use `../data/simulationPreview`. |
| `{foundation,styles,overview,directories,records,orbit,department-globes}.css` → `styles/` | `main.tsx:6–12` uses `./styles/<name>.css`. `E/social/preview-card.html:60` becomes `/src/styles/foundation.css`. Update `E/DESIGN.md:29` and `E/README.md:87–105`. Fontsource package specifiers stay intact. |
| `components/{welcome,simulation-environment}.css` and `pages/simulations.css` → `styles/` | Remove side-effect imports from `AboutProject.tsx:10`, `SimulationEnvironment.tsx:18` and `Simulations.tsx:8`. In `main.tsx` import these **first**, in that order, then the prior seven. See the cascade evidence below. |
| `pages/Overview.tsx:58–75` → `components/ClosingBand.tsx` | Before lazy routes, extract this function with its own Link import. Change `components/Layout.tsx:6` to `./ClosingBand`, keeping line 291. Overview still uses Link. This removes a reverse dependency on the home scene. |
| Parts of `EmployeeField.tsx` and `ReportingOrbit.tsx` → `components/canvas/` and sibling UI files | Keep both entry files, `GlobeStill` and `largestRing` exports stable. `pages/Overview.tsx:3`, `pages/Organization.tsx:2` and `E/social/preview-card.html:63` keep working. Only the controllers import the extracted helpers via `./canvas/...`. See the seams below. |

**If studies survive**, change `S/src/content.ts:35–36` to `@explorer/geometry/orbit`, `@explorer/geometry/lines` and `@explorer/data/peopleLines`. Change `S/src/drawings.tsx:2–4,7` to `@explorer/geometry/{globe,orbit,lines,constellation}` and `S/creative-palette.mjs:9` to `styles/foundation.css`, separately resolving its obsolete three-palette assertion. Its `@explorer/*` path still points to `../explorer/src/*` (`S/tsconfig.json:21–23` and `S/vite.config.ts`). The avatar plugin stays put. These cross-project edits disappear if F1 goes first.

**No changes required** to `E/tsconfig.json:10,22`, `E/vite.config.ts:8–9,41–42,49–54`, the snapshot glob, `index.html:36`, npm scripts or `vercel.json:3–17` for the moves. All new runtime paths stay under src and the deployed root stays `dist`. The hosting route fix and headers in section 8 are independent. `explorer.yml:6,8,18,25` keeps watching E and R2, running in E and caching the same lock. Moving briefs out of E avoids an Explorer job on later brief-only changes. `verify.yml` still runs. Python paths do not change.

### Seams, order and history

**S2.** Use one global-style rule. Declare the cascade once and keep feature-specific sheets named by subject. The compiled CSS currently starts with welcome controls, then simulation environment and library rules before the first `@font-face` at character offset 22,105 and `:root` at 26,926. Moving a base reset to the front for appearance’s sake could change specificity ties. Compare computed styles and all three widths before and after. This structure is most valuable **before** route splitting can move those imports behind asynchronous boundaries. With eager routes it is optional.

**S3.** `EmployeeField.tsx` has 1,301 lines and 55,435 B. Extract the bounded face-loading and tile cache (125–161,303–327), then isolate projection/paint (342–580) from cards and placement (581–751) and gesture/full-screen state (758–1037). Keep SSR still, controls, live labels and React ownership visible at 1117–1301. `ReportingOrbit.tsx` has 1,243 lines and 50,372 B. Extract person search (911–992) and panel (993–1119) as sibling components using props. Separate arrival projection (315–389), steady paint/trace (404–679) and pointer/camera policy (686–862) only as the drawing work warrants. Keep the single effect that owns the scene, subscription lifetime and cleanup. Give either painter explicit model and camera inputs. Avoid passing a copy of every local through a large options bag. See C1–C2 for shared code and tests.

**S4.** Keep `scripts/` as runnable files and `tests/` as the independent reference. `scripts/operations.py:357–656` is one 300-line function. When a real contract change reaches it, the seams are leavers, offices, billing, systems and access at 369,431,450,534,546. Extract private functions in that module only if they preserve the iteration order, rounding, seeded choices and byte stream. Never import those helpers into the evaluator. No `pyproject.toml` is needed to run this code. A short tool-only file would be justified if future static checks actually consume it. No package, new Python dependency or framework is warranted.

**Order.** First reconcile live documents and links. Preserve the archive point before removals. Move briefs and remove approved archives independently. Change importers in the same commit as each intact move. Move numerical modules before splitting the two chain selectors. Move all ten sheets together when isolating routes. Land browser checks before extracting controller state or loading asynchronously. Use section 9’s gates after every commit. Do not mix a format sweep with moves.

Git stores snapshots. Identical renames should be readily traceable with `git log --follow -- <new path>`. Small import edits ordinarily retain enough similarity. Detection is heuristic. It cannot reliably follow both sides of a split, a regenerated PNG or a deleted tree. Keep original controllers as entry files, use separate move and extraction commits and cite the source path and line range in extraction messages. The archive commit is a durable reference for removed paths. I made no moves or history changes.

## 6. Redundant code

I used the installed TypeScript parser in Prettier to walk declarations, imports, JSX, props, keys and member reads, then resolved relative imports, the two aliases, CSS imports, `virtual:avatars` and the HTML entry points. I checked the results against the build plugin’s string entry, route enumeration, tests, both package files and lockfiles, workflows, hosting rules, glob, Python paths, Markdown and both apps. The second pass enumerated text via `git ls-files -z`, searched the audit brief too, and counted exact strings and patterns independently in generated HTML, CSS, SVG and JS. Minification erases identifiers, so missing strings alone never qualified code for removal. Standalone folders and release assets are in section 4. No whole Explorer page, source module, test file or component qualified for deletion.

Line figures below are **estimates of net source lines** after extraction, before new tests. They include helper overhead and are not additive. Tightening a public surface usually saves zero lines. I would leave working code in place unless a batch has an independent benefit.

### C1 · Reuse the lifecycle, keep the drawing contracts

**High confidence on overlap, medium on savings.** I compared contiguous equal runs of at least three trimmed lines, ignoring blank lines, line comments and isolated braces. 180 distinct lines in `EmployeeField.tsx` match 183 in `ReportingOrbit.tsx`. Another 27 match `DepartmentGlobes.tsx`. This includes boilerplate. It is an upper bound on literal overlap in those runs. Keep separate controllers.

| Shared concern | Evidence under `src/components/` | Smallest useful common form | Estimated saving |
|---|---|---|---:|
| DPR, zero dimensions, size change | `EmployeeField:423–440`, `ReportingOrbit:410–421`, `DepartmentGlobes:158–176,216–218` | One backing-store resize helper taking measured CSS dimensions and DPR. Keep fit logic in each caller. Simulation uses a fixed 2× square (`SimulationGlobe:138–141`). | 6–12 |
| Paint, description, math | `EmployeeField:81–99,223–236`, `ReportingOrbit:100–120,247–259` | Read shared ink, accent and family once per setup, retain per-scene fallbacks. Share employee description and only identical numeric functions. | 15–24 |
| Wake, reduced motion, visibility, disposal | `EmployeeField:685–687,752–756,1039–1109`, `ReportingOrbit:627,681–684,858–900`, `DepartmentGlobes:254–319` | One per-instance scheduler with a single queued frame, a live flag, visible state, frame ID and resettable last time. Subscribe inside the effect. Expose `wake` and `dispose`. Keep the decision to continue painting local. | 25–50 |
| Wheel units, pointer map, pinch distance and removal | `EmployeeField:895–1007,1072–1101`, `ReportingOrbit:713–831,874–894` | Share coordinate and wheel normalization plus a listener teardown helper. Keep pitch, translation, capture, drag thresholds, exploration, selection and keyboard policies distinct. | 15–30 |
| Zoom controls | `EmployeeField:1239–1267`, `ReportingOrbit:1173–1201` | One group with supplied labels, reset glyph, state and actions. Preserve `aria-disabled` and guarded handlers. The simulation pair has different steps and native disabled behavior. | 10–18 |

Keep `index.html:26–31` as the pre-paint gate, including the reduced-motion choice. The overview waits for 30% visibility, the shelves wait as a group, orbit tests opacity, and the team row checks both height and fraction (`EmployeeField:282,1054–1069`, `DepartmentGlobes:141–149,278–291`, `ReportingOrbit:290`, `EngagementConstellations:119–155`). Visibility and opacity are distinct signals. `motion.ts:6–17,25–80,116–139` and `OnThisPage.tsx:60–95` schedule preference, measurement and scroll work. `pages/Simulations.tsx:149–239` coordinates a transition with focus and history. A global animation engine would couple unrelated clocks. Keep the CSS no-script and late-start escape routes.

**Risk medium to high.** Geometry, timing functions, and rendered markup have tests in `globe`, `orbit`, `departmentGlobe`, `constellation`, `editorial` and `register`. They run in Node (`vite.config.ts:56–58`). First add a browser check for no jump on late fonts, rapid navigation, resize and DPR change, live preference changes, capture cancellation, pinch-to-one-finger transition, offscreen stop/restart and return to the exact final still. Add a fake-clock test for one outstanding request and teardown with a pending observer or font callback. Extract one concern per review. Do not trade the art or the controls for a shorter diff.

### C2 · Two projections of the same people

**High confidence, low risk if positions are read-only.** `EmployeeField.tsx:40–48,59–61` creates ordered department members and calls `placeOnGlobe`. `SimulationGlobe.tsx:10–16` independently filters the same departments and calls the same function. Both use `globe.ts:111–146`. Filtering highlights fixed positions, which is correct. `DepartmentGlobes.tsx:21–35` needs the same current member lists but uses its own grade layout. Return immutable ordered groups, colors, ID lookup and unit positions from one snapshot adapter. Do not share a mutable projection buffer, sort by a different order, or import the Overview component into Simulations. Estimated 3–9 lines net, with a bigger benefit from one ordering invariant. If routes are split, initialize the adapter only when a consumer is loaded. `globe.test.ts` and `simulations.test.ts:107–159` cover position math and membership. Add a cross-view assertion for all 1,000 IDs, band, order and coordinates after filtering and after loading either route first.

### C3 · Directory controls

**High confidence, low to medium risk.** The matching-line scan finds 36 People lines matching 38 Systems lines. `pages/People.tsx:32–44,56–117` and `pages/Systems.tsx:12–35,49–104` copy parameters, set/delete one name, replace history, render three labeled selects and offer a reset. Use a typed parameter setter and one labeled select wrapper accepting options as children. Keep the distinct employment default, office and tier choices, cost total, per-table keys and batch focus. Read the three People values once, outside the 1,035-row filter (`People:21–35`). Avoid a schema-driven table component. `Table.tsx:5–83`, `Rolling.tsx`, `motion.ts:94–110` and the links already centralize the complicated parts.

Estimate 15–30 lines removed by replacing six repeated label/control blocks with a common element and two handlers with one. `pages.test.tsx:68` and `editorial.test.tsx:51–60` protect some URL and row behavior. Add tests for the two blank and invalid parameter cases, back, reset and clearing unrelated query parameters, and browser checks for the 101st row’s focus, keyboard selects and sticky labels. Decide explicitly whether clearing should remove unrelated parameters. Both reset buttons currently clear everything, while the setters retain unrelated entries.

**Related reuse.** `simulationPreview.ts:38–40` duplicates the current-team filter in `queries.ts:14–19`. Replace the map lookup and filter with `activeTeam(engagementId).map(…)`, keeping the Set. About 0–2 lines. Low risk with `company.test.ts` and the existing scope tests. Do not share any of this with the Python acceptance engine.

### C4 · CSS and markup that can be retired

**High confidence, low risk for the first two rows.** PostCSS counted 928 non-keyframe rules, 1,081 selector entries, 2,440 declarations, 200 class names, 50 declared custom property names and 17 keyframes in ten sheets. Of 200 classes, 64 were missing from the initial built DOM. I found the runtime names of 62 of those in TS/JS. I checked class assembly, attribute selectors, `dataset`, `attr()`, CSS variable reads and the compiled files before narrowing the list. CDP marked 914 distinct used rule ranges covering 72,054 of 83,739 compiled CSS bytes across all route types, hover, expanded menu and footer, filters, zoom, dialog steps and running scenarios. Neither `.grid{` nor `.search-count` occurred inside those ranges. A rule missed during a browser visit does not by itself qualify. The other 11,685 bytes include syntax and conditional rules. Do not delete that difference.

| Exact evidence | Recommendation, effect and test |
|---|---|
| `foundation.css:37,188–192`. Only `.grid` reads `--tracks`. Standalone class and selector search returned one compiled CSS definition and zero JS, HTML or SVG matches. `Layout.tsx:281` emits `page-grid` and `home-grid`. | Delete the five-line rule and its declaration, 6 lines. Check the Overview and both grids at three sizes. |
| `directories.css:97–101`. `search-count` appears only there and once in the compiled CSS, nowhere in the JS, HTML, SVG, tests or config. The only two `.filters` forms precede a table wrapper, even at zero rows (`People.tsx:114–117,143–146`, `Systems.tsx:102–105`). Zero `</form>` immediately followed by `<p>` across generated HTML. | Remove the whole five-line group including `.filters + p`. Test empty lists, reset, search results and phone. |
| `foundation.css:312–313`. Two `var(--band, var(--bg))` reads and zero definitions or JS writes. `--band-space` is a separate live property. | Direct `var(--bg)` in both places, 0 lines. Low risk. Verify bleed backgrounds in both contexts. |
| `People.tsx:59,76,93`, `Systems.tsx:52,69,86`. Six `select-wrap` and `data-default` outputs each, no selector, dataset lookup or test reader. `EngagementConstellations.tsx:231` similarly prints `constellation-frame` once. | Strip inert names and data attributes only. Keep the wrapper nodes because they can be grid items. 0 lines, medium risk from CSS ancestry. Verify keyboard and narrow layouts. |
| `Table.tsx:85–94` renders ` long-text` 23,259 times. No selector or script tests for that modifier, but `editorial.test.tsx:106–116` reads `cell-text` and validates the conditional title. | Keep `cell-text`, the span and title. Simplify the class expression. 0–3 lines. Exactly 232,590 raw HTML bytes across dist at 10 bytes each, under 1% of HTML and highly compressible. Low risk. Recheck titles and the count. |

**Keep** `--signal`, read by `EmployeeField.tsx:231`, and `--at`, `--dx` and `--dy` produced for the bloom at `EngagementConstellations.tsx:35–48`. `data-practice` and `data-person` are tested (`editorial.test.tsx:29,43` and `register.test.tsx:49`). `data-label` comes from `Table.tsx:18` and `directories.css:241` consumes it. `data-group` restores focus in `SimulationEnvironment.tsx:230`. All 17 keyframes have animation references. No confirmed dead keyframe or orphaned declaration besides the conditional removal of `--tracks`.

### C5 · Existing tokens cover most repeated styles

**High confidence on counts, taste on consolidation.** All six hex declarations in Explorer CSS are in `foundation.css:8–13`. The 61 small-type and 45 muted-color declarations use tokens. Repeated `display: flex` (67) or `margin: 0` (43) alone is weak evidence for extracting a utility. Direct ink/rule borders at `directories.css:29,34,112,142`, `foundation.css:133`, `orbit.css:438` and `styles.css:374` can refer to `--heavy` and `--hairline` (`foundation.css:40–49`). Four 8 px gaps in `components/simulation-environment.css:164,656,692,736` match `--space-1`. A 24 px local face does not necessarily match the responsive `--type-section`. Keep fixed sizes where the metrics matter.

The canvas literals `#85827c` and `#1b1c1e` at `SimulationGlobe.tsx:75,100` and the transparent ink at `ReportingOrbit.tsx:93` can use explicit paint tokens with those exact current values read once in the effect. Preserve numerical alpha and the existing fallbacks. Semantic ink, accent and signal have different roles even where the current values match. Net estimate 0 lines saved, possibly 3–8 added for paint setup. Low risk for the aliases, medium for canvas color resolution. Check computed values on paper and stone, reduced motion, SVG stills and live canvas. Skip a general token rewrite.

### C6 · Private declarations and quiet fields

**High confidence in current readers.** Resolving 991 import specifiers against their module paths and 384 export declarations across both projects, including namespace member use, identified **31 Explorer exports with local uses only**. Make the symbols private while retaining their implementations. The scope is this private app, including plugin and test imports.

| File | Local-only declaration and line |
|---|---|
| `components/constellation.ts` | DOT_SPACING 10, Wedge 16 |
| `components/departmentGlobe.ts` | SHELVES 21, GlobeDot 44 |
| `components/globe.ts` | GlobePoint 87 |
| `components/lines.ts` | Column 16, LineNode 18, LINE_OFFSET 51, DeliveryRole 68, DeliveryLine 70 |
| `components/motion.ts`, `components/orbit.ts`, `components/Page.tsx` | Settle 86, OrbitLayout 37, ArrivalPose 361, Crumb 28 respectively |
| `data/departmentColors.ts` | DepartmentColor 12 |
| `data/model.ts` | IsoDate 5, Department 41, Office 48, Client 55, Sponsor 61, Workstream 96, PlannedStaffing 120, Account 178, Manifest 194 |
| `data/search.ts`, `data/snapshot.ts` | SearchHit 3, SearchGroup 9, snapshotFiles 26 |
| `plugins/avatars.ts` | Person 97, Look 102, avatarSvg 183, AvatarSet 188 |

For example, `App.tsx:4,11,16` imports page components with three of those names from different files. `index.html:35–38` calls `mountExplorer`, `social/preview-card.html:63` consumes `GlobeStill` and `avatars.d.ts:3` types a virtual import. The SSR string entries and test-only math exports also stay. In studies, `src/elements.tsx:6` Mark and `src/records.tsx:81` Part have local JSX calls. `static.mjs:14` resolves render dynamically. No new cleanup effort there if archiving.

Drop only unnecessary `export` modifiers during related edits. Estimated 0 lines, essentially 0 runtime bytes for types, low risk with typecheck, build, tests and the card. A type referenced by an exported signature can still be useful to readers. Keep readable interfaces.

`data/model.ts:52,143,270,358` maps Office.city and Invoice.periodEnd. No member reads outside the mapper in either TS project or their tests. The manifest interface at 194–200 also exposes quarterStart, timeZone and currency without a current app reader. These fields exist in the data and support other consumers. Retain them, or omit only the two scalar mappings from an explicitly narrower browser model later (up to 4 lines). Do not edit CSV headers, policies, dictionary, generator, answer keys or independent tests. The nine source arrays returned at 443–457 without direct page reads feed indexes or acceptance checks. For example `company.test.ts:74–90` and `simulations.test.ts:141–151` read assignments, invoices, dependencies, accounts and engagement links. Removing arrays would recover little because their objects remain indexed.

### C7 · Stale names and false positives

**High confidence.** The search for review and colourway parameters, palette attributes, monograms, dark plates and the pyramid across source, configuration, tests, captures’ references and built code found historical instructions, social artwork and a stale comment at `src/data/departmentColors.ts:40`. Replace the comment with “A record’s department colors for marks and portrait backgrounds.” The fallback on a missing face at `EmployeeField.tsx:156–160` is a colored circle. `register.test.tsx:19–49` protects current staffing, orbit and engagement evidence. `department-register`, the six plate captions and stone field selectors remain live. Keep them, the current design and the portrait pipeline. Estimate 0 lines. Low risk. I found no other prop or branch with sufficient evidence to remove it. In particular, error, empty-result, missing-API, reduced-motion and pointer-cancel paths are meaningful even when the published snapshot or a desktop pass cannot exercise them.

### C8 · One Python import and a long function

**High confidence, low risk.** `tests/test_operations.py:19` imports `check`. A standard-library AST visit over the twelve Python files found no name load in that module. A second independent pass over 3,663 paths (index, brief and both dist trees) found no import from the module, `test_operations.check` or corresponding `getattr`. `test_snapshot.py` itself has eight name uses. Drop just the word and comma from the former import. The change saves **zero lines**. Discovery and `verify.py` cover the change. No data or key diff is expected.

**Medium confidence, taste.** `scripts/operations.py:357–656` puts workforce exits, billing, licensing and evidence assembly in a 300-line function. The calendar and stable ties already have separate helpers. When next changing billing, extract the contiguous invoice and milestone work around lines 451–542 with the same ordered arguments, closures and rounding. Expect roughly **0 lines saved**, potentially 10–20 extra for explicit inputs. Prefer small pure seams over an object hierarchy. Guard the calendar boundaries, discounts, payment timing, delivered file order, named report, both export digests and both keys. Reordering a deterministic loop could change assignments, every downstream invoice and all affected employee, engagement, system, statement and simulation views. This is medium-risk and optional. Do not combine production and acceptance calculations.

### C9 · Stable simulation scope and one name normalization rule

**High confidence in behavior, medium in desired treatment.** On D and P with regular and reduced motion (four fresh S2 runs), Zoom in enabled Zoom out. “Restore access” disabled Zoom out immediately even though “1,000 employees” remained. `SimulationEnvironment.tsx:212–225,273–276` passes `reviewing && applied` but invalidates the result for every change to `applied`. `SimulationGlobe.tsx:39–42` treats the new member array as a new team. Use `const inactiveOnly = reviewing && applied` as the memo input and dependency, and explicitly identify scope changes by scenario, system, group and filter when deciding to reset. Keep Reset, team changes and S7 scope changes effective. Estimate 1–4 extra lines and one avoided preview/group recomputation on an outage toggle, low-to-medium risk. This preserves the chosen view without changing turn or zoom motion.

In the same four runs I opened all 1,000 employees. `Garcia` found four entries and missed EMP-000006. `García` found six including her. ID returned one and `zzz` zero. The orbit's eight visible suggestions for `Garcia` included her on both screens. `SimulationEnvironment.tsx:139–143` lowercases a combined string. Use the existing `normalize` from `data/search.ts:14–15` for both operands as in `orbit.ts:499`. Keep the simulation’s role and ID fields and current substring semantics. Estimate 0–1 added lines, low risk. `simulations.test.ts` covers the model and URL but does not drive either interaction. Add the four queries and the restore, genuine change and explicit reset sequences to a production-preview browser test. Keyboard Escape first cleared a nonempty field, then a later Escape returned to Run simulation. Preserve that sequence and the first-new-row focus on pagination.

### C10 · Pinch and the one remaining contact

**High confidence in reproduction, medium in whether this is the desired gesture contract.** `EmployeeField.tsx:946–953,968–1002` and `ReportingOrbit.tsx:764–775,787–826` both clear the drag when the second pointer starts a pinch. They clear the pinch on the first release. Neither reconstructs a drag for the contact that is still down.

In two fresh phone-sized Chrome touch emulations per drawing, with reduced motion to isolate input, I tapped into the zoomed view, stretched two contacts from 64 to 136 CSS pixels apart, lifted one, moved the other finger by 63 px horizontally in seven events, then repeated that drag after lifting and touching again. I checked the captured pointer IDs and the coordinates of the first drawn arcs transformed into canvas pixels. For both views all four runs changed coordinates during pinch, then produced seven more clears with **no coordinate change** for the remaining finger. The same one-finger movement after a fresh touch changed them again. No exception occurred. This is a reproducible interrupted gesture on the emulator. Native device behavior still warrants a check.

When consolidating the pointer bookkeeping in C1, return the remaining spot after a normal pinch ends. Re-anchor at the current camera and set a moved flag so lifting cannot activate a person. Preserve each projection and the initial scroll behavior, and separately test cancellation and capture loss. The shared release branch could save 4–8 duplicated lines. Re-anchoring adds about 6–10. Estimated net change from two lines saved to six added, medium risk. No new gestures or drawings. Geometry tests cover transforms. Add a trusted CDP touch sequence plus a real phone check before shipping. If lifting both is intentional, keep the behavior and document the test instead.

### C11 · Section labels belong to the document being adopted

**High confidence in the transient mismatch.** `main.tsx:37–39` unconditionally calls `adoptPrerenderedSections` when hydrating. `OnThisPage.tsx:18–25,36–58` puts all main H2s into a module variable. The first mounted contents component initializes its labels from that variable, clears the variable in a layout effect and eventually replaces the labels with live headings. Simulations has 11 H2s but no contents component. Its headings survive until another route mounts one.

To reproduce, hard-load `/simulations` with the guide already seen, follow the visible SYS-002 link and compare the contents button labels to `main h2` at each React commit. On D and phone, with and without motion, **all four** first destination commits began the contents list with “System outages, Billing delays, Software costs” while the actual first sections were “Owner, Accounts, Client work that needs it”. All four corrected themselves. On both phone runs the wrong text was still present at a frame callback. The phone list starts collapsed. No claim that anyone saw a flash. Twelve control navigations from Overview, People and EMP-000006 did not commit the previous page’s list.

Only capture labels when the initial DOM actually contains the matching contents nav. Key the capture by normalized route and restrict consumption to that initial mount. Alternatively pass the captured labels through a route-scoped context that expires on navigation. The first guard solves the demonstrated leak with an estimated 1–3 lines added. Context would add around 10–20 lines. Prefer the guard and scoped check. Low risk if the 92 real server lists and their labels still hydrate. Keep the two-pass server render, no window access during render, identical headings and existing section jump focus. Node render tests can't catch the browser handoff. Add this navigation and a direct SYS-002 adoption assertion. Do not take “pre-rendered” as permission to reuse titles between pages.

## 7. Speed

### What a visitor waits for

**P1–P7, P10–P12 · High confidence in local file sizes and test outcomes. Medium in timing attribution. Byte and time projections below are estimates.** A visitor at `/` received 19,120 B of document, 16,840 B of CSS, 230,010 B of JS, 343,619 B of fonts, 6,425 B of guide portraits and a 1,174 B icon under preview. The 617,188 B response set explains why removing 26.8 MB of repository material would make no difference to the opening page. There are two distinct startup costs. The browser constructs the company before mounting React, then makes the relevant content interactive. The original `buildCompany()` call took a median 35.75 ms on first use in 15 fresh Node processes and 21.18 ms warm. Chrome’s separately sampled model and CSV work on Overview took 22.14 ms at desktop size and 96.23 ms on the throttled phone at the median of three guide-seen cold loads. Browser and Node times are separate measurements.

Across the 15 requested addresses the median of cold address medians, equally weighted, was 148 / 140 / 1,184 ms LCP on W / D / P for a new visitor, with 33 / 31 / 597 ms post-FCP blocking. For a returning visitor with a cold HTTP cache the values were 140 / 144 / 456 and 30 / 30 / 473 ms. The phone’s first-visit interval includes the guide. In a separate instrumented run Chrome selected the guide paragraph on 12 of those 15 phone addresses. The three exceptions were the Overview count, Departments and the agreement heading. **The two cases show different content.** Exclude that 728 ms difference from the savings estimate. Keep the guide. Use both cases for regressions and compare FCP, startup, interaction and layout as well as LCP.

`/people` on P illustrates the difference. The first visit painted content at 432 ms and recorded its largest paint at 1,700 ms. The returning case had 424 ms LCP but still 756 ms post-FCP blocking. The additional `/systems/SYS-002` sample reached 2,984 ms LCP, 1,173 ms post-FCP blocking and 524 ms to first React commit from mount on the first visit. The HTML is already useful. A late guide or a large synchronous mount can still delay interaction. Keep early reading and that first action as separate goals.

### How transfer and rendering overlap

**Measured on the unmodified build, 5 Mbit/s down, 50 ms configured latency.** First-visit phone Overview painted its largest element at 600 ms. The script body ended at 1,152 ms, fonts at 1,122 ms and the first React commit at 1,788 ms. The script’s 968 ms streaming span included waiting for bytes. Corresponding background parse CPU was just 33 ms. CSS, JS and fonts shared the pipe. Shaving 100 ms of transfer need not bring forward this page’s largest paint, though it can advance interactivity. Compare with new-visitor phone People at 584 ms first content, 1,687 ms commit and 2,100 ms largest paint, and SYS-002 at 1,088 / 2,698 / 3,204 ms. Both later paints were paragraphs. That makes room for an earlier interactive page if code arrives and runs sooner.

The returning phone People control exposed a different problem. It had 596 ms LCP, then **0.2486 layout shift in all three runs**. It scored zero on loopback. The new-visitor guide also changes what is visible. Keep a cold, guide-seen, limited-bandwidth check alongside the ordinary first-visit run. See P12.

### P11 · A shared link can discard correct HTML

**High confidence in the difference, medium in the estimated saving.** This is the first load-path change I would test after B2. `main.tsx:36–42` treats every query string as a reason to start over. I paired each of `/`, `/people` and `/systems/SYS-002` with the same URL carrying `?utm_source=portfolio`, which no component uses to select content. I repeated each case three times per size with the guide shown and remembered. In **108 additional cold visits**, all 54 clean routes retained the initial main. All 54 tagged routes replaced it. Each pair transferred the same median bytes. This comparison uses two existing URL forms of the untouched build.

| Phone at 4× · clean → tagged | React startup ms | FCP ms | LCP ms | Post-FCP blocking ms |
|---|---:|---:|---:|---:|
| Overview · first visit | 317.0 → 421.5 | 220 → 224 | 220 → 1,408 | 541 → 646 |
| Overview · guide seen | 314.4 → 398.4 | 204 → 220 | 204 → 1,272 | 476 → 556 |
| People · first visit | 418.6 → 540.1 | 384 → 424 | 1,660 → 1,740 | 1,011 → 1,118 |
| People · guide seen | 371.8 → 516.6 | 416 → 432 | 416 → 1,532 | 726 → 864 |
| SYS-002 · first visit | 578.6 → 1,070.4 | 552 → 512 | 3,216 → 3,672 | 1,308 → 1,892 |
| SYS-002 · guide seen | 505.3 → 1,072.5 | 520 → 500 | 520 → 3,244 | 844 → 1,684 |

On Overview both variants identify the large `strong` count as LCP. The HTML can already paint that count early. When the original DOM disappears, the replacement becomes the measured candidate. The first visitor's **1,188 ms later LCP** does not mean a 1,188 ms blank page. The comparable first paint separated by only 4 ms is a useful check. On desktop the D first-visit mount difference was 13.9 ms and W 16.9 ms. On the heaviest phone page remounting thousands of cells magnifies the difference.

**Recommendation.** Share clean links now. If campaign tags occur in actual referrals, allow just recognized presentation-neutral parameters on exact matching routes. Begin with `utm_source` as tested. Compare a normalized pathname after legacy-hash handling and ensure **every** key is on the inert list. Do not strip the URL, turn every query into a hydration or rely on a catch-and-retry. Start with a conservative fallback for unknown and mixed combinations. Explicitly protect `department`, `office` and `status` on People, `department`, `capability` and `tier` on Systems, `q` for Search and `run` or `scenario` in Simulations. See `People.tsx:21–35`, `Systems.tsx:14–17`, `Search.tsx:11–12`, `Simulations.tsx:243–249` and `Layout.tsx:52–56`. Recheck if later work makes any of the inert keys meaningful. The eligibility check belongs in the browser entry, with the same section adoption, `hydrateRoot` and matching tree. No change to pre-rendered output, crawler access or disabled-script links.

Estimated on **tagged** P visits, using the clean controls as a proxy, about **84–105 ms less React startup on Overview**, 122–145 ms on People and 492–567 ms on the largest system page. Zero transfer reduction and zero expected change on clean visits. Traffic share is unknown. Risk is hydrating the wrong data if the allowlist grows carelessly. The actual saving requires a reviewed change and rerun. Keep this separate from the P1–P2 bundle estimates.

### Initial JavaScript, ranked by likely value for effort

**Shared constraints for every row.** Keep a single authoritative map from addresses to components and required data. Let the Node renderer resolve them eagerly. A browser entry can use a small route registry of dynamic imports. Resolve the legacy hash and normalized pathname first, including the query-dependent simulation choice. Fetch the matched code and data **in parallel before mounting**. Use the resolved component on the first render with the same keys, wrappers, section context and props as the server. Do not rely on a Suspense fallback matching an already rendered page. Resolve section labels just before the existing `hydrateRoot` branch. Keep fresh renders for content-changing queries and missing routes. P11 discusses known campaign-only links. See [React’s hydration contract](https://react.dev/reference/react-dom/client/hydrateRoot).

In `plugins/prerender.ts:59–68` derive same-origin, hashed module preloads from the actual build graph for the current page. That avoids a discovery round trip after the entry loads. Preserve the CSS cascade and server SVG while controllers arrive. Later navigations should resolve the destination before swapping views, including Back, direct deep links, slow connections and aborted navigation. Keep a failed first import from blanking working HTML. Avoid accessing a browser global in render. Avoid duplicating a singleton between Vite chunks. Keep the exact same fixed-page links, titles, data and no-JS markup for crawlers. **A smaller JS file is a win only when the waterfall, first action and subsequent navigation also hold up.**

The byte evidence is in the `M` rows. Transfer times below use a **modeled** 5 Mbit/s connection matching the limited-network test, 625 bytes/ms, before round trips, overlap, cache hits or main-thread work. A parallel transfer can hide some or all of the delay. At 20 Mbit/s divide these bandwidth terms by four. No fix was tried.

| Priority and option | Evidence and estimated gain on an eligible first visit | Complexity, SEO and risk |
|---|---|---|
| 1 · P1 · Defer just the accounts table | `system_access.csv` is 374,305 raw B, 43,575 B gzip marginal, about 70 ms of transfer before overhead. Warm Node CSV parsing spends 9.30 of 15.71 ms on it. Applying that 59% share to the profiled 14–15 ms D and 58–65 ms P CSV work gives about 8–9 and 34–39 ms less parse CPU. Index work may also fall. | M–L, medium. Separate account rows and both indexes with typed requirements. Full content remains in static HTML. Avoid empty-array fallbacks on pages requiring accounts. |
| 2 · P2 · Group route code by page family | Excluding off-Overview modules accounts for 103,770 raw / 28,724 marginal gzip B (46 ms). The off-People cut is 128,508 / 37,879 (61 ms). Both are upper bounds. The graph must actually separate first. | L, medium to high. Same SSR route list, mounted component and focus. Preload the match. A waterfall or a new wrapper could cost more than this. |
| 3 · P2 · Delay off-route drawing code and the simulation scene | Orbit 26,055 raw / 9,566 marginal gzip B (15 ms), Simulations 25,058 / 7,481 (12 ms), Overview field and teams 26,208 / 8,895 (14 ms), shelves 7,450 / 2,534 (4 ms), reporting lines 5,632 / 1,924 (3 ms). These overlap the previous row. | M per family, medium. Retain visible drawings’ first-paint and arrival timing. Split the inactive route or isolate the imperative controller. Shared geometry, static SVG and the library’s briefs stay available on their matched pages. |
| 4 · P7 · Precompute typed JSON at build time | The full typed-row serialization is 1,544,996 raw / 102,126 gzip B. Today’s data slice alone is 624,420 / 88,094. That is **+920,576 raw and +14,032 gzip**, about 22 ms extra transfer by this comparison. Warm JSON.parse 5.48 ms versus 15.71 ms CSV parsing suggests about 10 ms CPU headroom in Node before indexing. | M–L, medium. Map construction, predicates and joins remain. These sizes model serialization alone. Little case for a verbose dump. A compact columnar representation needs an explicit schema, parity checks and decoding. Preserve identical SSR. |
| 5 · P7 · Embed page data or shard every relation | The absolute upper bound across all R2 bodies would be 624,420 raw / 89,473 marginal gzip B, about 143 ms. Every useful page still needs some of it. A full typed dump repeated in 1,135 HTML files would add **1,753,570,460 raw B** before escaping or markup. Duplicating account rows once by employee and again by system is already about 0.75 MB of aggregate CSV before indexing. | L, high. Inline data repeats across navigations, complicates escaping and CSP and still needs a way to load other pages. Cache versioning, deep links, full-company search, cross-links and blind boundaries are harder. Keep one shared core and at most a few coarse same-origin modules. No SEO advantage over the complete static pages. |

**What I would budget.** A combined cut on Overview accounts for 478,075 raw B, 72,284 B of whole-script gzip delta, leaving an analytical floor of 579,313 raw / 149,977 gzip B. For planning, allow an estimated 10–25 KB raw and 4–10 KB compressed for route registration, shared imports, bootstrap and request overhead across several chunks. Measure this allowance again after the first split. Target about **590–605 KB raw and 154–160 KB gzip** initially, about 43–44% fewer raw bytes, 28–31% fewer compressed. That represents roughly **100–110 ms less bandwidth time** at 5 Mbit/s and about **35–40 ms less CSV work** on the emulated phone. Measure separately. Do not add these to forecast an LCP improvement. Where the initial HTML already supplies the largest paint the LCP gain can be zero. A serial import can even regress it. On loopback the CPU portion is the more relevant target. Measure re-entry with a warm cache, too.

**Why the scope matters.** `snapshot.ts:7,42,55` constructs the whole model once per document load. `model.ts:391–396,456,487–488` builds the two access indexes. Direct consumers are `Person.tsx:33,144–161`, `System.tsx:19–24,132–153` and `simulationPreview.ts:22–34` during a run. Of 1,135 fixed documents, 1,035 employee and 30 system records need those rows immediately. **Only 70 fixed addresses can initially skip the full relation** with this simple partition, but that includes the principal entry points and no traffic distribution is available. On the other 1,065 addresses expect roughly zero account-transfer saving, with a small split overhead. Loading the module on demand after the first navigation still costs it once. Neither directories nor site search need it. Do not extend the app’s import allowlist beyond R2. Continue to use employee IDs and names at build time for avatars.

`Layout.tsx:6,291` statically imports `ClosingBand` from the Overview page. Cut that dependency before expecting a deferred Overview. `AboutProject.tsx:1–10,30–51` needs team aggregation and constellation math. `App.tsx:4–16` eagerly imports every page and `SimulationGlobe.tsx:11–16` places people at module load. Keep shared primitives small. The budget above includes the combined grouping only. Extracting controllers alone cannot save all the bytes shown for their whole modules. A build gate should check the **sum** of entry and matched preloads, with gzip or Brotli and raw thresholds. `chunkSizeWarningLimit: 1200` in `vite.config.ts:44–47` merely changes warnings. Set thresholds against a measured baseline with a small documented allowance, then lower them after a successful split.

#### What distributing only the relevant accounts would cost

A separate byte estimate addresses the 1,065 record pages that need accounts. I split the **existing text in memory for measurement only** by first column and again by second column. I retained the original header and file order and compressed each group separately. The 12,483 rows appeared once in each grouping. No alternative model, site build or changed data was tested.

| Grouping | Raw B, median / maximum | Gzip 9 B, median / maximum | Existing page examples, raw / gzip B |
|---|---|---|---|
| One employee | 395 / 605 | 145 / 180 | EMP-000006 · 365 / 135 |
| One system | 4,985 / 30,215 | 726 / 3,719 | SYS-002 · 30,215 / 2,880. SYS-008 · 995 / 204 |

Compared to a separately compressed access CSV of 41,631 B, the median person needs about 41,486 fewer B for that relation, the median system 40,905 fewer. Both changes would avoid about **65–66 ms** of bandwidth at 5 Mbit/s before request overhead. Both could save most of the account parse time on the first load, with some fixed index cost remaining. A full account dump on an employee page is unnecessary if offline cross-record navigation is not a requirement. Any split must preserve the remaining record details.

Aggregate raw output of those two independent groupings would be 410,495 + 375,320 = 785,815 B, about 412 KB above the single CSV. Gzip performed separately totals 192,355 B vs 41,631. This is a **proxy for sharding**. Real per-visit transfers and escaping overhead would depend on the implementation. A literal separate file per employee is particularly poor value for a 145 B body. If large-scale optimization is authorized, test a compact ID list embedded for the initial record or a moderate group of adjacent IDs. Account row data must be safely escaped, marked with a snapshot version, used in exactly the same initial render, kept out of executable inline scripts and recoverable for client-side deep navigation. Simulations that require the whole set still need a full loader. Preserve the static account table even at 1,006 rows. This is materially more complex than P1. Without traffic data I would defer it.

### P12 · Let the current narrow table layout arrive with the HTML

**High confidence in the cause, medium in the projected reduction.** This was the largest layout problem I could reproduce. At 5 Mbit/s the unenhanced table was visible for about a second before the first React commit. The shift was repeatable with the guide already seen. The first paint could be fast while a visitor’s intended tap target subsequently moved.

| Phone route | Table before → after, CSS px | Single table shift · guide seen | Full-load median CLS · guide open / seen |
|---|---|---:|---:|
| `/engagements` | 747 × 741 → 351 × 2,120 | 0.6324 | 0.0296 / **0.6620** |
| `/documents` | 351 × 610 → 351 × 1,135 | 0.5030 | 0.0066 / **0.5096** |
| `/systems` | 578 × 1,865 → 351 × 6,776 | 0.3662 | 0.0011 / **0.3674** |
| `/people` | 619 × 6,344 → 351 × 6,346 | 0.2486 | 0.0000 / **0.2486** |
| `/workstreams/WS-003-INT` | 351 × 1,066 → 351 × 2,762 | 0.0709 | 0.0004 / **0.0713** |
| `/departments` | 369 × 810 → 351 × 1,667 | 0.0246 | 0.0009 / **0.0255** |

A separate set of cold loads omitted the layout probe. With the guide seen, **all 18** repeated the corresponding shift to four decimal places. With the guide open, none of those 18 loads recorded the large event. First-visit-only monitoring would miss it. The five directories and sample workstream all showed an affected table in the first viewport. In **18/18** diagnostic loads a layout-shift record named the table body immediately after the column attributes appeared. The per-route median lag was 2–10 ms. Other cases serve as controls. On EMP-000006 the first table is below the viewport at y=1,724 and the biggest system page starts its first table at y=825. On TECH the first tables have row headers. None of the other 15 loads recorded that same immediate table-body shift. The shift score describes visible motion using displacement and impact area.

**Why.** `Table.tsx:9–23,71–80` returns a plain `<table>`. A layout effect writes `data-label` and then `data-columns`. Only then can `directories.css:201–246,396–459,474–476` change the wide, scrolling rows into the existing narrow grid. A layout effect can run before React’s next paint and still be much too late for HTML that arrived earlier. On People the first row moved from y=435 to 402, the table narrowed from 619 px to 351 and previously offscreen assignment values became visible. Documents was already 351 px wide, but grew by 525 px as the grid and captions arrived. This is separate from the delayed fonts in P4.

**Recommendation.** Supply a column count in the common Table render for these tables, with the same values in SSR and the first React view. Use the same header strings for the actual `th` and each nonfirst cell’s `data-label` where the narrow caption displays. Leave `thead`, scopes, linked cells, combining rules, motion, hover and sorting intact. For People only the count is necessary because its seven-column layout hides those captions (`directories.css:404,445–447`). Systems also has seven columns and **does** show captions. Distinguish that case explicitly. Leave row-header-only and two/three-column tables in their existing layout. Do not branch on screen size during render or hide the table until scripts or fonts finish. This also gives script-disabled readers the established narrow layout.

Start with the five list pages and the visible Workstream tables. A local tuple of visible header strings per table or a narrowly scoped prop suffices. Use explicit JSX for mixed contents. No need for a general table engine, a DOM walk at boot or another inline script. Keep the existing effect only for tables still awaiting conversion. Remove that portion once every consumer supplies what it needs. P3 remains an independent small guard for non-reflowing tables if the migration is deferred.

**Cost and target.** Counting only opening-attribute syntax and the current literal headings gives estimated increases of 17 raw B on People, 784 on Departments, 1,453 on Engagements, 4,127 on Systems, 500 on Documents and 1,417 on WS-003-INT. The largest directory addition corresponds to 6.6 ms of **uncompressed** transfer at 5 Mbit/s, before repeated text compresses. Across all 736 affected documents, 1,438 reflowing tables would add about 330,810 raw B, 1.15% of fixed HTML. Actual JS and compressed transfer deltas require a build of an approved change. These figures come from header text lengths and row counts on the current output, with matching header and aggregate body-cell counts for every column-header table. No candidate site was built.

Aim to remove the measured second layout change. The single shifts in the table are ceilings for that contribution alone. Use **<0.10 total CLS** as a lab target, then compare the full load with and without the guide. No direct LCP time saving is assumed. Medium risk from mismatched headers or changed accessibility. Assert identical loaded layout at all three sizes, 1099 / 1100 px, delayed and missing scripts, both motion settings, after filter changes, on adding a second batch and on resize. Check the row headers in Department, sticky transitions on wide screens, and both the 100-row People page and 1,006-account detail.

### P3 · Stop writing labels that cannot display

**High confidence, small change.** `Table.tsx:9–23` reads header text and walks every cell, even on desktop. `directories.css:201–245,396–425` uses `data-label` only at up to 1099 px and excludes 2- and 3-column tables. Counting body cells by the size of their column header row in the built files found 24,966 two-column cells and 38,418 three-column cells out of 81,842 cells with column headers (81,940 total including the 98 in tables with row headers only). The totals span the entire site. Of SYS-002’s 3,108 cells, 3,096 are in three-column tables, including 3,018 for 1,006 accounts (`System.tsx:132–158`). The rest are 12 cells of engagement needs. I observed 3,108 label writes and 6,216 dataset reads on that page.

When keeping the current effect, set `data-columns` first. For 2 and 3, return before the loops. Preserve genuine headers, sticky behavior and the local scroll fallback. For the other counts, weigh a media listener that labels only when narrow, including a resize from desktop, against the modest further saving. Do not make SSR depend on the viewport. Avoid rendering a few hundred rows and silently dropping the rest. A system page with JavaScript off must still carry every account. Keep the People directory's existing 100-row batches separate.

The observed SYS-002 access span was 8.4 ms D / 40.0 ms P with instrumentation. The independent sampled Table cost was 6.46 / 25.65 ms. **Estimate** about 4–6 ms D and 15–25 ms P saved here, assuming most Table work on this page is the eliminated loop. Gain in wire bytes effectively zero. Attribute assignments are client-side. The desktop-only guard could avoid part of People’s 1.8 ms D span. On narrow People the column count matters but the labels themselves are hidden, unlike those on Systems. See P12. Test headers before scripts, after hydration, across the breakpoint, at 200 people and under empty filters. This is worthwhile for its small scope. It will not recover the entire half-second spent mounting the largest page.

### P4 · Fonts and desktop layout shifts

**High confidence in causality for the delayed responses, medium in improvement estimates.** `foundation.css:1–3` selects three variable faces, and the built CSS has 15 `font-display:swap` rules. Archivo provides Latin, Latin Extended and Vietnamese. Each Source Serif face adds Cyrillic, Cyrillic Extended, Greek, Latin, Latin Extended and Vietnamese. File sizes span 29,500–130,188 B. The 15 files total 1,112,904 B. Only three Latin files transferred during the cold runs, 342,652 raw B together. In the static HTML census the non-ASCII set was `©·áéíó–—’›→↓`. Keep the variable axes and accent support. Limiting to the observed Latin files saves 770,252 B of output and **0 measured font bytes per visit**, with some possible CSS saving. A future name could use a different subset. Keep the declared ranges unless a full corpus and fallback test justifies trimming them.

Archivo and roman Source Serif loaded everywhere. They cost 213,108 B of CDP transfer together. People, either Search URL and the unknown address stopped there. All other tested URLs also fetched the 130,511 B transfer for italic, including the open S1 address where the unfiltered library HTML can request it first. It is live on captions, figures, section introductions, reporting text and agreements (`foundation.css:289–292`, `overview.css:59–63`, `directories.css:279–282`, `records.css:529–530,563–566`, `orbit.css:407–409`). A universal italic preload would add about 209 ms of bandwidth at 5 Mbit/s on the four URLs that avoided it.

The D medians for Overview and EMP-000006 were **0.1083 and 0.1384 CLS**. Their large movement involved the department register and total, and the reporting drawing, respectively. Both exceed [the 0.1 good benchmark](https://web.dev/articles/cls) in these runs. Field assessment would need real-user percentiles. With just the roman response held, the Overview shifted 0.10256 after release. With just italic held, the profile shifted 0.09043 after release. Holding all three led to 0.15155 and 0.12923. Archivo on its own accounted for much smaller late shifts. A response ending before paint does not mean font application has completed.

First align fallback metrics and reserve the final caption/heading box that moves the drawing. Measure the current line breaks at all three sizes against the loaded reference, including the longest names. If using `size-adjust` and ascent/descent overrides, derive them from actual local fallbacks. Keep swap and both selected families. A reasonable **test target** is to halve the measured late serif component, about 0.05 less CLS on Overview and 0.045 on the profile, for zero additional font requests. The improvement remains unmeasured. Add a delayed-font check. Next, trial one early `rel="preload" as="font" type="font/woff2" crossorigin` for the hashed roman from the build graph. Use the exact URL already in CSS. Estimate 0 extra bytes when reused and 0 to one discovery round trip, e.g. 0–50 ms on an assumed 50 ms RTT. Drop it if style or JS delivery suffers. See [web font loading guidance](https://web.dev/articles/optimize-webfont-loading).

### P5 · Keep the portraits, fix the tile limit first

**High confidence.** `Avatar.tsx:5–11` uses a decorative same-origin SVG with dimensions and async decoding. `People.tsx:157–177` contains text links. Cold People made **zero roster portrait requests** and exactly three on an unseen visit for the guide (`AboutProject.tsx:37–40`). The requested profile used 8, the workstream 17, plus those three on new visits. Rendered portraits across all 1,035 employees occupy 5,247,565 raw B. Gzipping each separately gives 2,149,432 B in aggregate. The folder version covers the entire set. A changed portrait can invalidate the group, but repeat access to the same URL benefits from `vercel.json`’s year-long immutable rule. Local preview sent `no-cache`, so its results do not establish CDN hits.

`EmployeeField.tsx:72–90,124–161,303–325,499–520` starts fetching before the fade, sizes a blob SVG to 280, loads an Image, revokes the URL, and draws a round tile on its department tint. A 300-entry recency cache survives route changes. The first keyboard step from 1× to 2.7× fetched 99–104 portraits in nine drawing runs. A separate instrumented sequence on D and P fetched 100 each, 534,371 B raw / 217,267 B encoded bodies, comparable to the entire compressed application script. This is **interaction cost only**. Source to load was 20.9 ms D / 235.6 ms P at the median of per-run medians. The respective load spans were 274 / 940 ms. The first offscreen image draws cost 10.7 / 48.9 ms in aggregate. P’s last clear came about 1,547 ms after starting the nominal 800 ms step. Loading many faces concurrently is more revealing here than the 32 ms keyboard response. Decode and raster work can overlap the event and subsequent frames.

As an isolated cross-check, I retained the actual 43 sized SVG blobs from a reduced-motion step and awaited `HTMLImageElement.decode()` sequentially on fresh image objects and local blob URLs, excluding network. Median source assignment to decode readiness was 1.4 ms per face D and 5.4 ms P, about 62 and 248 ms in summed waits per batch. This measures readiness including SVG parsing and scheduling. It does not isolate hardware decoding, or imply the app decodes them serially.

**Verified cache defect.** The guard at line 310 compares a cached size capped at 256 with the uncapped requested pixels at 508. When the request exceeds 256, the same image gets a new 256-pixel canvas on every paint. At 2133 × 1012, DPR 2, the third zoom movement made a median **471 offscreen draws for 14 distinct images in 50 frames**. DPR 1 needed no new tiles during this step. At 2× there were 457 repeated draws. At four bytes per pixel that represents 114.25 MiB of nominal touched surfaces. Actual memory use was not measured. The repeated `drawImage` calls alone took a median 15.2 ms across this step. Other material costs would include setup and garbage collection.

Proposed change for the later session, preserving the resolution ceiling and every visual state.

```diff
- if (!face.tile || face.size < need) {
-   const size = clamp(2 ** Math.ceil(Math.log2(need)), 32, 256);
+ const size = clamp(2 ** Math.ceil(Math.log2(need)), 32, 256);
+ if (!face.tile || face.size < size) {
```

Estimated reduction on the observed 2× step up to 457 redundant draws and about 15 ms of that direct work, zero network saving. Move the shared size calculation outside the per-face loop if convenient. Test at DPR 1, 2 and 3 for all five stops, pinch, turn, resize and cache eviction. Assert one build per ID and requested size unless evicted, a stable maximum, a real upgrade from a smaller bucket, matching crops and an unmodified static view.

Second, profile prioritizing faces by actual step destination while retaining sufficient lead time and the exact visible fade. The phone sample built 40 tiles for 100 loaded images by the end of the first step. If 20 noncritical loads can move outside that step without a single late face, about 43 KB of encoded traffic and 69 ms of 5 Mbit/s bandwidth move with them. This is a conditional estimate, and the deferred bytes may still be needed on zoom out. Do not impose a blind concurrency cap. An atlas of every portrait would couple an initial selection to a much larger download and trade vector detail for raster memory. A single SVG library would still move many unneeded faces. Inlining duplicates artwork in HTML and bypasses reuse. Retain per-ID SVGs unless actual hosted traces show request overhead dominating. No portrait, dependency or avatar rule should be removed.

### P6 · Which frames are worth work

**High confidence in control flow and the observed transitions. Medium in the single ten-second samples.** The Draw rows separate cadence from work. At D, Overview and the shelves used 742 and 823 ms of main-thread task time per ten seconds, around 7.4% and 8.2% busy. Actual thread CPU readings were 772 and 848 ms. P’s corresponding task times were 2,373 and 4,733 ms under the artificial slowdown. Orbit, S1 and the team area were each below 18 ms of tasks over ten seconds on all three screens once still. No reason to reduce the chosen motion. Concentrate on the moving cases while visible.

| View | What it does, with source evidence | Intervention, gain estimate and risk |
|---|---|---|
| Overview | `EmployeeField.tsx:423–493,623–688` resizes conditionally, reuses depth-sorted points and shade batches, and draws about 150 fills per frame according to the code comment. Labels and tiles have caches. Only stage and featured-person changes need React. The whole globe continues spinning, about 30 clears/s at rest. | Do P5 first. Keep the paths, group order, continuous animation and existing cap. A static bitmap of the whole sphere cannot survive a rotation. Cache measured geometry between resize events only if a forced layout appears in a trace. Likely well below 1 ms/frame on D, with a 1.7 ms measured median for the whole settled callback. Medium risk at DPR and full-screen changes. |
| Organization | `ReportingOrbit.tsx:66–77,509–558,623–628` caches curves, batches shades and culls. Redraws until a trace, flight or emphasis finishes. `rings.slice(1)` creates a tiny array each frame. | Move the slice outside paint only alongside related work. Zero idle frames to save, estimated <0.1 ms per active frame. Low risk. Another big offscreen layer would have to change on view and emphasis changes. |
| Departments | `DepartmentGlobes.tsx:150–176,216–255` caches positions and reuses turned dots but sorts and individually fills up to 1,000 across 13 globes each paint. The shelves turn at about 60 clears/s once settled. | In `departmentGlobe.ts:98–102` compute sine and cosine of yaw and pitch once per globe as in `globe.ts:131–134`. About 8,000 source calls become 52 in the point loop, before engine optimizations. **Low-confidence estimate** 0–10% of the callback, 0–0.07 ms D and 0–0.55 ms P at rest, since sort and fill still run. Low risk with coordinate parity tests. |
| Simulations | `SimulationGlobe.tsx:32–35,44–105,152–169` creates a projection on every camera update and issues a path per point, plus affected rings. `globe.ts:130–146` allocates 1,000 objects and an array without an output buffer. A selection produced about 22 commits, suggesting roughly 20,000 transient dot objects per turn if about 20 update the camera. | If profiling a slow device warrants it, hold the mutable array in an imperative drawing effect, update at most once per frame and notify React of meaningful changes. Never mutate an earlier render's data during render. Reuse would avoid roughly 19,000 of those allocations. Estimated 0–0.4 ms/frame P if at most a fifth of the 2.1 ms measured drawing/commit proxy is avoidable. The proxy omits some projection work. Medium to high risk for hover, interruption, hit testing and portrait alignment. Do C9 first. |
| Overview teams | `EngagementConstellations.tsx:35–51,119–155` stores both compact paths and individual bloom instructions. CSS animates the 650 people once. I counted up to 652 running animations across the page. P’s p95 sampler gap was 83.4 ms during bloom, D’s 33.1 ms. | Keep the SVG still and the existing timing and shape. Profile style/paint before adding a renderer. If investigating, prepare only the transient dot elements when the section is eligible, keeping them ready **before** the timed entrance. Goal of one fewer missed 60 Hz interval on a slow frame is about 17 ms. That outcome remains unverified. High risk. No steady-state saving. |

The shelves have continuous per-dot opacity and overlap. Batching approximate alpha buckets like the main globe would change appearance. A cached layer is plausible for **fully stopped, unchanging** groups when attention moves to one globe. It would need invalidation on color, opacity, size, DPR and arrival changes. Even eliminating half the work caps the estimated gain around 0.35 ms D / 2.75 ms P per such frame and zero on fully moving frames. I would skip it. There is no case here for permanently promoting all marks to GPU layers.

**Inputs.** In a D mouse drag of 40 moves after the initial action, Overview and Orbit produced 42 and 42 canvas clears with zero React commits. Simulations made 38 clears and 39 commits. Profile the simulation’s camera updates before changing its architecture. On the throttled phone, taps took 128 ms on Overview, 32 ms on Orbit, 104 ms to open TECH, 64 ms to select a person in S1 and 64 ms to open the first client team. Those median event-to-next-paint samples measure initial feedback. The zoom, turn or navigation continues beyond that paint. They do not establish a field INP. The 128 ms tap and 32 ms keyboard result on Overview exercise different modes. A tap also opens full-screen exploration.

**Visibility.** I scrolled each drawing completely out during motion. Intersection observers stopped the first three after a pending frame or two and all resumed. S1 completed its finite 320 ms turn (9 → 23 clears) while out of view. The team observer disconnects once started. Its CSS bloom kept progressing (652 → 457 running page animations) and then finished. I measured team frames using an independent sampler. All five produced zero additional samples in the measured hidden-tab intervals. The code largely relies on the browser pausing animation frames in the background. This does not imply timers are frozen. The long-running loops already gate offscreen work well. A new global visibility system has **0 observed hidden frames to save**. On return ensure the clocks resume without a jump. See C1, B16 and the visibility rows.

### HTML · Keep the readable document

The audited build is **36,493,408 B**, including 28,810,481 B of fixed HTML (79.0%), 5,247,565 B of SVG portraits (14.4%), 1,112,904 B of fonts, 1,057,388 B of JS, 83,739 B of CSS, a 178,798 B share image, a 320 B favicon and a 2,213 B shell. The 1,035 profiles account for 21,770,065 B. The 30 system details add 5,177,978 B. Median HTML is 23,410 B, with a low of 8,017 B for Search and a high of 408,321 B for SYS-002. There the 3,108 table cells dominate, with only 254 B of inline SVG. The next seven heaviest system pages are all at least 398,966 B.

The Overview has 111,760 B of SVG in 129,242 B. Organization has 191,435 in 202,802 B. Departments has 69,060 in 90,085 B. Those inline drawings are the first view, read without scripts and morph into the interactive state through the existing handoff. They compress well. For example, all of Overview HTML took 19,120 B including headers. Keep the fallback drawings and repeated page structure. No per-page inline copy of the raw release is needed. Do not prune links or account rows to reduce aggregate dist. For large accounts, do P3 and measure layout and first interaction again. The median page and the outlier merit separate guardrails.

### P10 · Resist a query cache

`data/queries.ts:14–29,56–71` uses grouped Maps and already memoizes parsed agreements. Median Node time for **all seven** active teams was 0.075 ms, all seven mixes 0.119 ms, all seven cached agreements 0.0008 ms and one employee’s reporting filter 0.0083 ms. Even sorting 1,000 current people took 0.37 ms here. A perfect delivery-manager index would at best avoid about 8.6 ms of the measured filter sweep across all profiles before construction. Likely visitor saving on one lookup is below 0.01 ms on this CPU, with additional startup memory and invalidation rules. Fix ordering in B2. Skip speculative memoization. Revisit only if a trace or a much larger release changes these costs.

### P8 and P9 · Build and CI

- **One type pass.** `package.json:11–15` already checks before building. `.github/workflows/explorer.yml:27–32` invokes the same check separately. Remove the standalone workflow step, or keep the fail-fast gate and run a dedicated Vite-only script in that job. I favor the first option to keep `npm run build` self-contained for Vercel and local use. Estimate 0.5–1 s saved on green jobs using the local 941 ms and one-second remote step. Low risk, with types reported later on failures. No change to the delivered bytes.
- **Render serially.** `plugins/prerender.ts:43–73` starts a Vite SSR server, loads the entry, renders each route and writes synchronously. The two build windows from shell write to last HTML were 4.92 and 4.32 s. Routes alone occupied at least 3.81 and 3.38 s. In the regular build profile pages spanned 2.74 s and systems 0.70 s. `src/prerender.tsx:45–58` rerenders pages with at least three h2s to build a contents list, 93 second passes and 1,228 renders by inspection. Ninety-two use the list. Simulations has enough headings but no list. Skipping one render saves an estimated few milliseconds at about 3 ms per average render. Avoid a route exception. `Page.tsx:11–25` mutates a single server title slot. Isolate title collection per render before any concurrent rendering. Parallel infrastructure for a seven-second build is hard to justify.
- **Keep regenerating the portraits.** The unchanged helper alone produced 1,035 in 64.2 ms median after warmup. Their emitted file timestamps spanned 498 and 473 ms. These overlap bundling and disk writes. Even assuming the whole window could be removed, only about half a second is at stake on this machine. Persistent caching would need the exact inputs, names, version and generator options in its key. Keep the deterministic filenames. No external image service.
- **Cache proportionately.** Explorer uses the lockfile-keyed npm cache, then `npm ci`. The remote install step took one second. There is no Python dependency cache to populate. Verify data ran on the briefs-only latest push and took five seconds for the job, two for the command, in parallel with a 17-second explorer job. Filtering out app-only pushes would have saved about five runner-seconds and **zero completion time** on that push. Keep all-push replay. If queue volume changes, include `config/**`, `data/**`, `scenarios/**`, `scripts/**`, `tests/**`, `docs/verification.md`, `.gitattributes` and the workflow itself, and check required-check behavior before skipping any workflow. Include `.gitattributes` in Explorer’s paths for data and line-ending changes too.
- **Superseded runs.** Neither workflow specifies concurrency. If pushes overlap often, group by workflow and PR or ref and cancel superseded PR runs. Keep main verification if each deployed revision needs evidence. Estimated saving from zero to the unspent part of that 17 s / 5 s job pair per superseded push. Do not assume cancellations protect or gate a separate Vercel deployment. Job timings are a single GitHub observation, linked in the ledger. See [GitHub’s workflow syntax and path-filter caveat](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) and [concurrency guidance](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

**Order by value for effort.** Remove duplicate CI checking independently. For visitors, establish locale parity and get mobile tables into their final layout at first paint. Resolve the campaign-tag adoption case, fix known high-DPI waste, skip redundant cells and stabilize fallback metrics. Then isolate access data on a non-account page behind a parity check and measure cold and warm startup. Split inactive page families only if the waterfall and focus tests pass. Profile the shelves and S1 before changing their loops. Defer wholesale JSON, per-address data, query caches and build parallelism. None of these proposals needs new visuals, fewer animations, an external request, a smaller static route list or a different release.

## 8. Best-practice checklist

**Pass** means supported for the stated scope. **Partial** includes unverified edges or mixed results. **Fail** means a missing control, an explicit target not met or a reproducible counterexample. These are project judgments. A fail need not be a standards violation or worth a large investment. Confidence is high for file facts and the observed behavior, medium for priority and applicability outside these samples. Each reference below expands here or in sections 4–7.

| Item | Result | Evidence and proportionate response |
|---|---|---|
| React 19 · adoption | Fail | B2 · 184 replaced main elements in 3,405 locale visits. Standardize ordering and test production HTML. |
| React · effect cleanup | Partial | C1 · timers, observers, listeners and frame IDs mostly clean up. Protect the late font callback in Orbit. |
| React · StrictMode and render purity | Partial | `main.tsx:26–31` wraps the app. `motion.ts:94–109` reads a changing ref during render. `Page.tsx:11–25` uses a server singleton. See below. |
| React · keys | Pass | `People:161`, `Systems:120`, `Engagement:116,199,237,269` and `Workstream:76,111,142` use IDs or natural compound keys. Block, breadcrumb, dot and section index keys label ordered, presentational items. |
| React · derived state | Partial | Most filters and sums are calculated in render. C9 shows a reset on an unrelated change. `OnThisPage:51–58` needs post-commit DOM reads. Preserve them where required. |
| React · route error containment | Fail | B5 · wildcard routing covers bad addresses. No rendering error boundary in `App.tsx:19–41` or layout. |
| Static HTML, SSR global safety | Partial | B3 · content survives disabled scripts on fixed addresses. Some phone navigation and actions require JS. The open About portal reads the document only on a later client render. |
| Landmarks and headings | Pass | Static pass over 1,135 documents. One H1, main present, no skipped levels inside main, no duplicate IDs or broken label / ARIA ID references. `Layout:100,280,292`. |
| Focus after navigation | Partial | B4 · normal route, skip, search, menu, pagination, contents and scenario paths tested. The tap-opened globe lets focus leave the visible view. |
| Canvas and SVG alternatives | Pass | B4 · named controls, fallback labels, linked records, finder, key and roster. I tested their presence and actions. Screen reader behavior remains unverified. |
| Keyboard access | Partial | B4 · working zoom, pan/turn, selection, menus and return paths. Full-screen escape and the global printable shortcut need attention. |
| 44 × 44 target | Fail | B4 · real narrow-screen secondary hits and several short labels miss the requested size. Check 24 px minimum and exceptions separately. |
| Accessible names | Fail | B4 · 13 shelf links omit the visible department code from their accessible names. |
| Contrast | Partial | B4 · minimum token pairs checked mathematically. Axe left contrast cases for review. Alpha and overlapping data marks are not certified. |
| Reduced motion | Partial | B16 · idle loops stop. Re-enabling normal motion can leave the shelves stopped. |
| Rendering stability | Fail | P12 / P4 · late reflow of six mobile tables and measurable serif shifts on two desktop screens. Keep first and final geometry consistent. |
| Page titles | Pass | 1,135 distinct titles. `Page:6–26`, `plugins/prerender.ts:61–65`. |
| Descriptions and social metadata | Partial | B6 / F4 · one generic description and OG title, working local PNG from the previous design. |
| Canonicals and discovery | Fail | B6 · zero canonicals, no robots or sitemap files. Twelve employee pages outside the static link graph. |
| Unknown-path status | Fail | B6 · observed 200 plus empty shell, later “Not found”. No production assertion. |
| Legacy hash links | Pass | B6 · three tests preserve paths and query. Keep the tiny bridge. |
| CSP, framing, referrer, MIME and permissions | Fail | B7 · absent from the checked-in headers. Test the proposed policy in report-only mode. |
| Cache policy | Partial | B7 · immutable versioned assets and portraits. Verify deployed revalidation of HTML and unversioned artwork. |
| Same-origin runtime | Pass | 342 cold loads without automatic off-origin requests. GitHub is a visitor-activated link. `EmployeeField:141–156` uses local blobs. |
| Strict TypeScript | Partial | B8 · checks enabled, no explicit any or expected-error escapes. Validate concentrated assertions at inputs. |
| Lint and format | Partial | B9 · tsc and EditorConfig work. Add targeted Hooks checks, avoid whole-repo churn. |
| Dependencies and lockfiles | Pass | B10 · two locks and zero advisories from both registry responses. Patch selectively. |
| Runtime policy | Partial | B11 · broad engine range, CI 24, Python 3.12 job vs 3.11+ guides. Narrow the documented primary versions. |
| Git hygiene | Partial | B12 / F1–F3 · normalized index, eight unexpected working EOLs, heavy historical binaries. |
| CI permissions and cache | Pass | B13 / P9 · both jobs read-only, live app cache keyed by its own lockfile. No required studies job needed. |
| CI action pinning and triggers | Partial | B13 / P8–P9 · major tags, duplicate tsc, one path-filtered workflow. Pin action SHAs, keep both independent lanes. |
| Documentation and links | Partial | D1–D6 · current measurements differ from older documents. Historical briefs are records. |
| MIT, OFL and artwork | Partial | B14 · root MIT and creator metadata present, browser dependency notices missing from dist. |
| Python layout and verification | Pass | S4 / B11 · two releases, independent checks, 29 passing tests, standard library only. Type hints are optional improvements. |
| Scenario fidelity | Partial | B1 / D4 · outage arithmetic cross-check passed. Lower savings definition and invoice wording need agreement. |
| Blind-test boundary | Pass | B15 · import and compiled-string checks detailed below. Keep scoring materials separate when sharing a challenge. |

### B5 · React lifecycle, recovery and first paint

**High confidence on code paths.** `EmployeeField.tsx:1072–1109` releases resources and guards the closing animation with `alive`. `DepartmentGlobes.tsx:310–319` disables its starter, `SimulationGlobe.tsx:55–61` cancels the turn, `OnThisPage.tsx:89–95` removes listeners, `Table.tsx:25–35,67–69` disconnects and unsubscribes, and `Rolling.tsx:11–20` clears its timer. `ReportingOrbit.tsx:593–598` can call `start` after `883–901` has canceled the frame. `start` at 681 checks `onScreen` but cleanup never resets it. Clear that flag and guard any asynchronous resumption on disposal. This is a potential stray callback. No persistent leak was measured. Test delayed fonts and rapid mount / unmount before and after C1.

The welcome dialog guards `showModal` and reads storage inside an effect (`AboutProject.tsx:16–27,104–108,217–227`). Its portal evaluates `document.body` during a later render when `open` is true. The initial server and hydration renders are safe. To meet a literal rule of **no browser globals in any render**, capture the portal target in the client mount or open effect and pass the node, rendering only after it exists. No need to move a DOM read into a state initializer. Preserve the same pre-rendered footer, storage fallback, focus and first-visit timing.

React's [StrictMode checks](https://react.dev/reference/react/StrictMode) run extra development cycles. The production preview and Node render passes cannot verify these development cycles. `useSettling` reads `shown.current` while rendering and writes the new set in a passive effect. [React’s refs guidance](https://react.dev/reference/eslint-plugin-react-hooks/lints/refs) makes this worth isolating. Preserve prior committed IDs across remounts. Test rapid filter changes, back, repeated loads and interrupted transitions before replacing the hook with a pure diff of previous and next IDs or a post-commit marker. Do not recompute IDs from uncommitted renders. `Rolling` tracks an outgoing value that is needed for the animation. `Layout.tsx:52–56` resets an editable query on navigation. Neither is a reason for a blanket rewrite. Counts and static labels should continue to come from render-time data.

Use a small [React error boundary](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary) around the changing outlet at `Layout.tsx:284–288`, reset by the relevant route identity. Reuse existing recovery links, title and focus behavior and distinguish a render failure from a missing record. Catch a rejected deferred import at the loader too. A boundary will not catch module initialization before mount, arbitrary event handlers or server rendering. Keep pre-render failures fatal to the build. Do not clear readable HTML on an entry import failure. Test an intentionally throwing fixture in the later implementation, a blocked module, navigation back to a healthy page and no disclosure of raw errors. No external telemetry needed.

### B2 · Reproducible locale-dependent hydration

**High confidence.** I requested `/people`, `/systems/SYS-002` and `/workstreams/WS-003-INT` once in each of 13 Chrome locales, compared the original response’s ordered person links with the live DOM and captured page errors. Danish put Ada Asher before Aaron Byrne (first mismatch at row 1). Czech put Alejandro Díaz in the spot occupied by Alejandro Christian (row 11). Both differences affected People and SYS-002. Each produced [React error 418](https://react.dev/errors/418), indicating React regenerated the mismatched tree. The sampled workstream did not fail. No error appeared in this three-route probe for en-US, en-GB, de-DE, sv-SE, tr-TR, es-ES, pl-PL, fr-CA, zh-CN, vi-VN or is-IS.

I then visited **every fixed route** once in each of en-US, da-DK and cs-CZ. I retained the main element from the original document and compared object identity after the first React commit. Across 3,405 visits there were 184 instances on 168 distinct paths, with 16 paths in both failing sets. The logged failures and replaced main elements agreed exactly. The same build retained the original main in 1,135/1,135 US English tests. This is a reproducible refutation of universal hydration, even though the final page still displays. Production impact depends on the visitors’ locales. It is important for a portfolio claiming pre-render reliability.

| Chrome locale | Original main retained | #418 with replacement | Affected families |
|---|---:|---:|---|
| en-US | 1,135 | 0 | None |
| da-DK | 1,115 | 20 | People and Organization, 3 people, 14 systems, 1 workstream |
| cs-CZ | 971 | 164 | People and Organization, 1 department, 127 people, 27 systems, 7 workstreams |

<details>
<summary>Exact reproduction list, with space-separated suffixes for repeated prefixes</summary>

- **da-DK** · `/organization`, `/people`, `/workstreams/WS-002-SYNC`.
  - `/systems/SYS-` + `001 002 003 004 006 012 013 015 016 022 025 026 028 030`
  - `/people/EMP-` + `000130 000452 000710`
- **cs-CZ** · `/departments/LEGAL`, `/organization`, `/people`, `/workstreams/WS-001-CENT`, `/workstreams/WS-001-DEP`, `/workstreams/WS-002-FIELD`, `/workstreams/WS-002-LOAD`, `/workstreams/WS-003-BAL`, `/workstreams/WS-003-CTL`, `/workstreams/WS-003-FILE`.
  - `/systems/SYS-` + `001 002 003 004 005 006 007 009 011 012 013 014 015 016 017 018 019 020 021 022 023 024 025 026 028 029 030`
  - `/people/EMP-` + `000007 000040 000054 000055 000070 000077 000078 000086 000089 000105 000109 000110 000118 000132 000137 000139 000147 000155 000158 000162 000165 000187 000203 000211 000217 000218 000231 000257 000261 000271 000282 000292 000296 000298 000311 000316 000320 000322 000343 000345 000350 000353 000363 000369 000379 000387 000391 000398 000399 000411 000412 000421 000424 000427 000430 000433 000461 000469 000474 000484 000487 000500 000501 000505 000506 000510 000511 000540 000541 000553 000557 000562 000564 000569 000572 000574 000586 000596 000600 000607 000619 000625 000630 000645 000653 000659 000673 000675 000678 000680 000693 000705 000706 000712 000719 000723 000742 000755 000762 000768 000774 000796 000797 000813 000817 000818 000820 000829 000842 000852 000858 000860 000867 000868 000882 000884 000887 000891 000899 000908 000932 000946 000948 000950 000980 000983 001000`

</details>

The common problem is relying on the default host [locale for comparisons](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare). `data/queries.ts:7–10` feeds `People.tsx:35`, `Departments.tsx:92–96` and `Person.tsx:28,124`. The latter also sorts service names at 33–35. See `System.tsx:18–21`, `Workstream.tsx:21–26`, placement IDs in `Departments.tsx:120–123`, and the orbit’s sibling and finder sorts in `orbit.ts:69–72,499–505`. An order difference there changes the drawing. `data/search.ts:31` sorts client-side results. The company’s dates already use explicit locale and time zone (`data/dates.ts`).

Use a shared ordering policy named for the content language. A small immediate step is one `Intl.Collator("en-US")` for names and a stable ID tie-break, and plain code-unit comparisons for ASCII IDs. Keep numeric priorities such as lead-first, department order and descending team size. The strongest guarantee across different ICU versions is to compute ranks once from R2 at build time and use the same ordered IDs on both sides. This is a small explorer-only artifact, separate from the published files. I would begin with explicit collation and test current data, then add ranks only if engines disagree. Align system names as well as employees. Keep route, canvas and section markup identical. Do not suppress hydration errors, remount intentionally or rely on deferring sort to a second paint. This change has no reason to touch a release file, a key or an independent acceptance formula.

Add a production-browser check that captures the initial `main`, waits for the app and verifies both identity and no recoverable hydration errors. Exercise the two directories, one affected employee, system, workstream and the department in all three locales. Use the full list before signing off. The Node render tests and an all-English preview both passed on this revision.

### B3 and B4 · Reading, input and focus

**Fixed addresses, high confidence.** With scripts disabled every sampled fixed page had its intended heading and content. The fixed People list includes 100 rows, while the largest system detail has 1,035 body rows across tables. A request for `/search?q=fairmont` shows the Search prompt. `/simulations?run=S1` shows the library’s eight briefs. The parameters take effect only with JavaScript. An unknown route has no main at all. These are three different contracts. A script-dependent interactive view is reasonable. The read-only content and navigation should remain useful.

On the unenhanced phone, People had **0 visible header navigation links** and only the brand link in the footer. At D there were eight and ten. The phone Menu button, search trigger, footer toggles, skip button, contents buttons and additional-row button require code. `styles.css:325–368` hides both navigation lists, `Layout.tsx:167–227,231–245,271–280` needs a handler to reveal them or skip to main, and `OnThisPage.tsx:99–130` renders buttons. Make the existing footer’s links available by default and collapse them only after enhancement, or scope a no-script override to the existing lists. Use an ordinary `href="#main"` for the skip link with the same appearance and preserve focus when enhanced. Do not use `data-arrive` to detect JavaScript. It intentionally stays absent for reduced motion. Test with scripts disabled and when only the module fails. Document the 100-row starting slice. No second directory or new interface is needed.

**Failed module control.** I also let the inline arrival gate execute and deliberately blocked only the production JS file in the test browser. In six loads (Overview, Departments, Organization at D and phone) the globe, team dots and shelves went from hidden to visible and the orbit from opacity 0 to 1. The second reading was 2.91 s after the first. This supports the 2.5 s fallback in `overview.css:194–212,558–577`, `department-globes.css:141–154` and `orbit.css:35–55`. Preserve these rules and SVGs. The six expected failed requests belong to this isolated test.

**Good paths observed at both sizes.** On a first visit the guide focused its H2 on step one. I walked three steps. Escape returned to the body from automatic opening and to About on manual reopening. First Tab on People reached Skip. Enter moved to main. Search focused the field, Escape returned to its trigger and a Fairmont search focused main with one result. Opening ENG-003 focused main. Choosing Client in its contents focused the H2. Adding a People batch focused Anna Rawlings at the start of the new batch, total 200. On phone, opening Menu focused Close and reverse Tab wrapped to Simulations. Selecting Systems returned focus to Menu. See `Layout.tsx:182–225,255–267`, `AboutProject.tsx:98–145` and `OnThisPage.tsx:99–107`. Menu return is intentional in code and should be documented.

Opening S2 from the library focused the scene H1. Entering its employee list focused Back to groups. Returning through the group control restored focus to View all. Exiting restored the Run button, or main when opened directly at S7. `Simulations.tsx:155–199,286–299` and `SimulationEnvironment.tsx:126–164,227–232` protect those cases. The automation also checked paging, an active filter, a zero-match combination, a two-system capability, reset, orbit suggestions and selection, hover on department links and team emphasis. These are good candidates for a small permanent browser suite.

**Focus can leave the full-screen globe.** I tapped the Overview globe at 390 × 750, with an attached emulated keyboard, once per sequence and motion preference. Starting on the canvas, Tab traversed Close, Zoom in, Zoom out and Show the whole globe. The next Tab focused Executive Office in the page underneath. `scrollY` changed from 82 to 515 while the drawing still filled the viewport. At the link center `elementFromPoint` returned CANVAS. Reverse Tab from the canvas reached the covered Menu button. The global slash shortcut moved focus to a covered Name or ID field. Escape from those positions did not close the globe. Six of six sequences left the active view. This is a [focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) and [focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) issue even though the regular phone tap flow works.

`overview.css:359–379` covers the page. `EmployeeField.tsx:813–869,1019,1207–1267` implements opening, closing, canvas-only Escape and controls. While exploring, temporarily make unrelated siblings inert, keep focus within the current controls and card, handle Escape at the frame and restore focus and prior inert state on exit or unmount. Do not remount the live canvas. Gate the window shortcut at `Layout.tsx:58–85` while a modal surface is active, like `AboutProject.tsx:129–132`. Independently, `/` is a printable global shortcut with no disabling or remapping path found. For [WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html) decide whether to limit its scope to a focused component or adopt a modifier chord. Match `aria-keyshortcuts`, docs, hint and tests if changing the binding. This is an owner choice. Keep the ordinary search button usable.

**Targets.** The owner's 44 px check is useful. [WCAG 2.2 AA minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) is 24 × 24 CSS px with spacing and other exceptions. [44 × 44](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) is the enhanced criterion, also with exceptions. Small inline text is not automatically a violation. Axe flagged 107 secondary People links on the phone. The first Technology link was 122.7 × 14 px, with a reported safe spacing diameter of 10.6 px. Direct hit testing down a vertical line through the link center in rows 1, 2, 3, 4, 10, 29, 48, 65 and 97 showed 45 hit pixels for all nine names, despite their 16 px text box. That matches the `::after` extension in `directories.css:415–426`. Adjacent department and engagement links sometimes hit for just 14 or 15 px (`396–413`). A control in its own grid cell should not automatically be treated as prose. The contents buttons at ENG-003 all measured 44 px tall but Client was only 34 px wide.

Use the free area of each existing cell or list item as its target, keep hit regions disjoint and include a real 24 px spacing check. Prefer 44 where the existing area allows it. Some rows are too dense for 44 px-high neighbors in the same column. Do not stretch an invisible overlay across the next link. Bring any required density trade-off back to the owner. Test hit ownership at edges in addition to DOM box dimensions. No proposed restyling.

**Text and names.** `EmployeeField.tsx:1121–1122,1185–1194,1222–1228` and `ReportingOrbit.tsx:142–143,1131–1140,1210–1222` provide named stills, instructions, keyboard controls and equivalent record access. `SimulationGlobe.tsx:138–145,182–198` connects instructions to a focusable surface and supports arrows, +/− and selection by Enter or Space. The roster supplies the same people in text. `EngagementConstellations.tsx:28–29,91` names each team and its mix. Keep the portraits decorative next to names. Check the two application roles with a real screen reader before claiming complete nonvisual access.

The department links have a specific mismatch. `DepartmentGlobes.tsx:44,347–359` shows “TECH 245” but names it “Technology Consulting” followed by the count and grade mix. All 13 had the same axe result on both screens. Begin the accessible name with the existing visible code and formatted count, followed by the full name and breakdown. That preserves both the visible hierarchy and [speech matching](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html). Test all 13 via their computed names and links.

**Contrast.** `foundation.css:8–26` and `data/departmentColors.ts` give the ledger’s minima. FINADV dark on paper is 5.4602 and on its tint 4.6359. The lowest light on stone is IT at 3.0422. Opaque ink and muted text exceeded [4.5 for regular text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). The opaque light mark narrowly clears [3 for meaningful graphic boundaries](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). The thin rule by itself measures about 1.45 on paper and 1.44 on stone. Decorative dividers need not serve as control boundaries. These calculations do not prove contrast for every composited opacity, overlapping dot, anti-aliased stroke or focus state. Retain the accompanying names, counts and text. Check the live controls for an alternative visual cue before making any palette decision.

### B16 · Reduced motion and changing the preference

**High confidence in Chrome.** A reduced-motion load of all five drawings on D and phone at 1× CPU yielded zero idle clears, no growing team samples and no running CSS animations in the 800 ms observation after setup. Keyboard actions still zoomed, selected or emphasized. Focusing another department produced 30 / 29 clears on D / phone. This is the strength fade at `DepartmentGlobes.tsx:187–206`. Pitch is assigned directly and spin starts at zero. The application distinguishes reduced movement from removal of all feedback. Keep the intentional treatments.

Changing the system preference **back** to normal with the shelves still visible uncovered a restart defect. In three D repetitions the shelves decelerated for another 84 clears after the change to reduce and then stopped. After restoring normal motion each visit painted once, then zero more times over 900 ms. Resizing by two pixels caused one more paint with no continuation. Focusing the first department restored continuous motion, 27–28 clears in the final 460 ms. Overview resumed with 27 clears in the comparable 900 ms period on all three visits.

`DepartmentGlobes.tsx:178–181,197–208,254–269` resets the clock to zero on wake. The first frame gets `dt = 0`. It tests whether current spin exceeds a threshold and omits the still-positive target. With all globes at rest and no strength change, nothing asks for the second frame. Include the nonzero spin target in the continuation test and keep the offscreen guard. Check that reduce → normal restarts the existing spin without replaying arrival, that reduce settles normally, and that cleanup stays idempotent. The fix preserves the movement and does not seek extra animation. Low risk, about one line.

For [WCAG's pause criterion](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), distinguish the brief arrivals from the continuing rotations. Check the available mechanism with keyboard and assistive technology in the target environment. I verified system preference response and some focus states. I did not establish full criterion conformance. No removal or new controls are proposed here.

### B6 · Discovery, status and previews

**High confidence locally.** `plugins/prerender.ts:61–68` writes the page title. The HTML census found 1,135 unique titles and just one description, one `og:title` and one `og:image` URL inherited from `index.html:6–23`. The local OG image URL is relative as designed. `vite.config.ts:11–32` uses an explicit `SITE_URL`, then [Vercel’s production host variable](https://vercel.com/docs/environment-variables/system-environment-variables), then empty for local builds. It does not establish a live address for this review. The image exists but needs replacement (F4). Generate page-specific descriptions from visible, fictional facts such as role and department, client and engagement, or system purpose. Keep descriptions concise, escape attributes like titles, and never include scores. Reuse the page title for previews where appropriate. Use the verified production origin for the image and per-page absolute canonical. Keep query variants pointing to their base record if appropriate. Never set a single home-page `og:url` on every route. See [Google’s snippet guidance](https://developers.google.com/search/docs/appearance/snippet) and [canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

A breadth-first walk of all literal internal HTML anchors starting at `/`, including footer links, reached 1,122 fixed pages. Ignoring query links altogether produced the same count. It takes three hops to reach EMP-000006. The 13 pages outside this graph are `/search` and `/people/EMP-` followed by `001005 001009 001012 001019 001023 001025 001029 001030 001031 001032 001034 001035`. The CSV join confirms all twelve are leavers with zero account rows. The search form, filters and More control can expose pages beyond the literal link graph. The static documents themselves exist. This is a discoverability gap independent of rendering.

If the whole fictional firm should be indexed, generate `sitemap.xml` from `routes()` with canonical absolute URLs, no query strings, no shell or error addresses and an explicit decision about Search. Give `robots.txt` a matching sitemap location. Neither file exists now. Both local requests returned HTML with a 200. A sitemap is especially useful for the twelve profiles with no crawl path. It does not ensure indexing. If the portfolio should primarily surface the project, index the overview and useful directories, allow the app to work, and keep fictitious individual profiles out of the discovery feed. Omitting them from a sitemap does **not** prevent indexing. Use explicit indexing directives for any intentionally excluded pages. Do not use robots as an access control. See [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview).

**Unknown addresses.** Local HTTP GET of `/not-an-address` and `/people/EMP-999999` returned 200 and `<div id="root">` without a pre-rendered route. Chrome showed “Not found” after mounting the latter and the baseline unknown. `plugins/prerender.ts:30–40` maps missing files to `app.html` in preview. `vercel.json:7–8` rewrites unresolved non-asset, non-avatar paths to `/app` with no explicit error status. That is a [soft 404 risk](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes). Keep client-side unknown routing for in-app navigation. Emit the existing missing-page content as `dist/404.html`, let valid files and clean URLs resolve and remove the catch-all rewrite **together**. [Vercel’s static 404 behavior](https://vercel.com/docs/routing/custom-404-pages) serves that file with a 404 on unmatched non-API paths. Mirror the status and body in the preview middleware. Preserve absolute asset URLs and a functional Home link if scripts fail. Decide whether a missing asset is a plain 404. Never synthesize JS from HTML.

A different issue appears at `/people/` and `/departments/TECH/` in preview. The middleware strips final slashes when testing whether the file exists but forwards the original URL. Vite returned the Overview HTML. React corrected both with JS on. D and phone with JS off read Overview. Normalize or redirect to the proper clean path, preserving the query, and include both forms in deployment tests. [Vite preview is a local server](https://vite.dev/guide/static-deploy.html). It does not prove what Vercel sends. Check an existing URL, trailing slash, filter, absent ID, arbitrary path, robots, sitemap and missing asset with GET on a future authorized preview.

**Legacy bridge.** `src/main.tsx:18–22` changes history with `replaceState` before the route comparison. `/#/people`, `/#/people/EMP-000006` and `/#/search?q=fairmont` resolved to the correct content with query preserved. A URL fragment is client-side. Without JS the root still reads as Overview. No evidence of usage volume is available. Keep the four-line compatibility block. It is independent of the hosting rewrite and should survive its removal.

### Hosting, notices and external services

**Security headers · high confidence on the repository, unverified on the deployed domain.** `vercel.json:9–18` specifies only caching on the two hashed directories. Pages use inline style attributes in all 1,135 fixed documents, a small inline gate in `index.html:26–31`, a local external module, local fonts, and same-origin SVG fetches decoded through a blob URL (`EmployeeField.tsx:139–158`). Do not disable that gate, allow inline JavaScript generally, or accidentally block the portraits. A restrictive initial policy for a future preview is below. This snippet is a proposal. Test in report-only mode first, inspecting the console locally. Use the same site for any reporting endpoint if one is ever needed.

```http
Content-Security-Policy-Report-Only: default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self' 'sha256-hUO3f7+WIWRoaJ+BgvmkWyAN9GyF5yYDjFTX77egv2o='; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' blob:; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

The SHA-256 value is for the observed built inline script with browser newline normalization, including whitespace. Generate or validate that hash against the actual built HTML on CI. Test direct navigation, filters, fonts, portrait zoom, transition styles, mobile controls and shared links before changing the first header to enforcing `Content-Security-Policy`. `frame-ancestors 'none'` blocks embedding. If a portfolio embeds this site in an iframe, explicitly permit only that parent. A plain link or a social crawler does not require framing. Put the policies under a catch-all rule, retaining the immutable cache entries. No auth or sensitive real identities appeared in this static fictional dataset. This is preventive work for a public site. See [MDN on CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy), [style attributes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src-attr) and [OWASP’s headers guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html).

**Caching and indexing · high confidence on config.** Keep `public, max-age=31536000, immutable` for `/assets/` and `/avatars/`. HTML, favicon, OG, any generated 404, sitemap and robots have no equivalent hash. Confirm HTML revalidates on navigation and after a release, e.g. `public, max-age=0, must-revalidate`, and give mutable share assets short revalidation or change their URLs when replaced. Check that CDN and browser headers agree on a Vercel preview. Local preview implements route selection. Verify [Vercel cache behavior](https://vercel.com/docs/caching/cache-control-headers).

**Distribution notices · high confidence in shipped files, medium in the legal interpretation.** The repository’s `LICENSE:1–21` is MIT, credited to Orlando Osorio in 2026. Keep it for the owner’s work. The build also includes React, React DOM and Scheduler with Meta notices, and React Router with the original React Training, Remix and Shopify notices. See installed `node_modules/{react,react-dom,scheduler}/LICENSE` and `react-router/LICENSE.md`. The bundle has zero matches for `copyright`, `@license`, `permission is hereby`, `Meta Platforms` or `Remix Software`, and the complete dist file census has no license file. The root MIT notice does not carry those notices. [The MIT terms](https://opensource.org/license/mit) require preserving the copyright and permission notices for substantial copies. Configure [Vite’s license output](https://vite.dev/config/build-options.html#build-license), for example `build.license = { fileName: "third-party-licenses.md" }`, check the contents against the mapped modules, and keep a reference to it with the bundle. Check the response body and MIME type to rule out an HTML fallback. This is a small release hygiene task with no need for a visible redesign.

Both installed variable font packages declare OFL 1.1. Fontkit found the authors’ copyright and SIL license URL on all 15 emitted WOFF2 files. The packaged Archivo text names the Archivo Project Authors. Source Serif’s package LICENSE starts with Google Inc. while the binary identifies Adobe and the reserved name Source. Preserve the metadata and ship full license texts and accurate notices with the fonts. Reconcile the Source Serif author information against the exact upstream version before publishing. Do not assume the package header alone is complete. S already copies its five font licenses at `static.mjs:4–7`. See [the OFL FAQ](https://openfontlicense.org/ofl-faq/) and [Adobe’s Source Serif license](https://raw.githubusercontent.com/adobe-fonts/source-serif/release/LICENSE.md).

The installed `@dicebear/avataaars/LICENSE:4–16` separates Pablo Stanley’s design from the MIT code. [DiceBear’s Avataaars terms](https://www.dicebear.com/styles/avataaars/) allow personal and commercial use. Neither that listing nor the installed design section states a separate visible-attribution condition. The original linked host did not pass TLS verification here, so I would not assert broader rights. Retain the README’s explicit credit at 78 and the SVG metadata. All 1,035 generated SVGs contain Pablo Stanley as creator. The library code is build-side, absent from the browser module list. Distribution review is technical. Obtain legal advice for disputed rights.

### Types, dependencies and repository hygiene

**B8 · High confidence in counts, medium in priority.** `E/tsconfig.json:10–22` enables strict mode, unchecked-index checks, unused parameters and locals, fallthrough checks and isolated modules. No emits. A TypeScript syntax-tree pass over the two apps counted the following nodes. The `as const` column is included in the previous column. A second text check covered suppression directives. The counts guide code review. An assertion can be correct.

| Scope | Files | `as` | `as const` | Postfix `!` | Explicit `any` / `@ts-expect-error` |
|---|---:|---:|---:|---:|---:|
| Explorer src excluding tests | 51 | 60 | 19 | 112 | 0 / 0 |
| Explorer plugins and Vite | 4 | 17 | 14 | 6 | 0 / 0 |
| Explorer tests | 13 | 18 | 8 | 86 | 0 / 0 |
| Studies including its config and declaration | 18 | 9 | 4 | 69 | 0 / 0 |

`model.ts:209–222,251–255,306–310,348–401` checks missing exports and some numeric values but asserts 13 field unions, including tier, effect and invoice status. `Number.isNaN` also permits infinity. Prefer finite numeric checks and a short literal-membership assertion at the build or test boundary, with file, column and record in the error. Try one bad tier, effect and missing reference in isolated tests. Avoid runtime schema libraries for these controlled exports. `orbit.ts`, `DepartmentGlobes.tsx`, `ReportingOrbit.tsx` and `EmployeeField.tsx` account for 30 + 29 + 19 + 18 assertions. Many are bounded indices. Keep those with local proofs. Prioritize uncontrolled joins and keys, e.g. `Workstream.tsx:79` and `SimulationGlobe.tsx:47`, over substituting silent fallbacks. `skipLibCheck` is reasonable at this scale.

**B9 · Medium confidence, recommendation of taste.** No lint or formatter configuration or script appeared in the inventory. `.editorconfig:3–18` sets whitespace. Retain tsc. Start with a small TypeScript-aware ESLint configuration for the live app. Use React Hooks `rules-of-hooks` and `exhaustive-deps`, review `refs` and `set-state-in-effect` initially as warnings, add `react/jsx-key`, `@typescript-eslint/no-explicit-any` and `@typescript-eslint/ban-ts-comment`, and use core `no-unreachable` and `no-constant-binary-expression`. Review timer and interaction closures individually. Blind dependency fixes can restart a 320 ms turn on every frame (`SimulationGlobe.tsx:44–61`). Avoid blanket bans on assertions and a second unused-local check.

An in-memory trial with the already installed Prettier 3.10.3 at width 120, LF-normalized inputs and default syntax options compared lines by longest common subsequence. Of 80 E TS/TSX, HTML and CSS files, 18 would change. **Estimated first formatting diff** is 107 removed and 537 inserted lines, 644 changed diff lines. That includes 13/55 code files (95/494), 3/13 tests (7/24), both HTML files (5/19), and 0/10 CSS files. No writes, JSON, Markdown, generated files or Python in that estimate. Lint checks alone change zero lines. Prefer a separate opt-in formatting commit or touched files only. No need to install multiple formatting systems.

**B10 · High confidence.** Existing trees and lockfiles were checked with `npm.cmd outdated --json` and `npm.cmd audit --json` in each project. Nonzero exit 1 for outdated listed the following direct versions. Audit exited 0 with no reported advisories at check time. That result concerns known advisories in that response. It is neither a guarantee nor a reason to install new majors.

| Project | Package | Installed → wanted → latest | Treatment |
|---|---|---|---|
| E and S | `@dicebear/core` | 9.4.3 → 9.4.3 → 11.2.0 | Both keep core and Avataaars at 9.4.3. Preserve deterministic portraits. Evaluate any major as a coordinated visual and license review. |
| E | `@types/node` | 26.6.11 → 26.6.12 → 26.6.12 | Prefer the chosen runtime major for the next type refresh. |
| E and S | `@types/react` | 19.3.3 → 19.3.4 → 19.3.4 | Routine type patch in E. |
| E | `react-router` | 8.5.3 → 8.5.4 → 8.5.4 | Patch in isolation with deep-link and navigation checks. |
| E | `vite` | 8.4.1 → 8.4.4 → 8.4.4 | Patch with complete output comparison. |
| S | `vite` | 8.4.1 → 8.4.1 → 8.4.4 | Exact pin. Preserve in the archive. |
| S | `fontkit` | 3.0.0 → 3.1.1 → 3.1.1 | Only `fonts.mjs` needs it. Leave archived environment alone. |

`E/package.json:17–34` has 14 direct dependencies including tools. CSS imports both variable font packages, the plugin and avatar tests use both DiceBear packages, and tsc, types, Vitest and Vite have script/config consumers. No removal in E. `S/package.json:16–39` adds five static font families, Sharp, Playwright Core and fontkit for its studies and capture scripts. Its Prettier entry at 34 has no checked-in command, import or config I could find, though it can be run by hand. Its DiceBear pins support `S/vite.config.ts:4,9` through the sibling plugin and are explicitly required in the historical brief (`codex-design-studies-prompt.md:75`). Resolution can involve E’s node_modules. Archive the pair together with those setup instructions. Caret ranges plus a reviewed lock and `npm ci` are sufficient for ordinary dependencies. Exact pins make particular sense where changing artwork would be a regression.

**B11 · High confidence on version differences, medium on production implications.** Both engines ask for `>=22.22`. Local Node 24.12 and CI Node 24 worked. [Vercel’s major-version rules](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) list 22, 24 and 26 and can select 26 for an open lower bound. Use `24.x` in the live package, its lock root, build settings and docs, keep the action on 24, and verify the next authorized build log. Leave managed patch versions to the host. The checked-in file does not establish the running deployment’s Node version.

The Python implementation uses only the standard library. The 12 files under scripts and tests parsed with 3.11 grammar. My AST count found 122 function definitions, none annotated. Keep `scripts/python.cmd:5–18` and `unittest discover -s tests -v` through `verify.py:24–43`. Annotate the calendar, scenario inputs/outputs and CSV boundary when touching them, beginning with dates, Decimal and nullable fields. No type checker dependency or package install is required. Recommend “Use Python 3.12 to match CI” in both guides. If retaining a **tested minimum** of 3.11, add a separate inexpensive minimum-version verification or explicitly call 3.11 syntax compatibility unverified at runtime. This session tested 3.14.6 locally and checked the 3.12 job result. Python linting and the studies need no additional required job.

**B12 · High confidence.** `.gitattributes:2–3` requires LF except CMD. `git ls-files --eol` and normalized byte comparisons show six non-CMD CRLF copies (`E/index.html`, `src/components/Layout.tsx`, `src/{foundation,orbit,overview,records}.css`) and two mixed (`src/{directories,styles}.css`). `scripts/python.cmd` is intentionally CRLF. The eight account for 3,640 extra working bytes, CMD another 19. All indexed blobs matched after applying LF normalization where appropriate. No published CSV has that problem. Save those working files with the configured endings as they are touched, or refresh only clean files in an approved session. Avoid a repository-wide renormalization diff. Recheck `git ls-files --eol` and run replay after any data checkout change.

`.gitignore:1–17` covers Python caches, local rebuilds, node_modules, dist, IDE and OS files. `S/.gitignore` adds `.review/`. Neither file covers Vercel CLI output or developer-local environment overrides. If using them, add `.vercel/`, `.env.local` and `.env.*.local`, preserving an example if ever needed. No local secrets are required by the current build. A dedicated LFS setup would cost more than keeping the old captures at their historical commit.

**B13 · High confidence.** Both workflows use `contents: read`, an appropriate minimum. Their action inputs are mutable major tags (`explorer.yml:20–25`, `verify.yml:15–18`). Use reviewed full commit SHAs with version comments, including checkout and both setup actions, and budget periodic updates. [GitHub’s secure-use guidance](https://docs.github.com/en/actions/reference/security/secure-use) explains why full-length pins matter. Keep the npm cache and the independent Python check. See P8–P9 for timing, optional cancellation and path trade-offs.

### What a blind test can and cannot see

**Pass · high confidence in the import boundary.** `E/vite.config.ts:8–9,49–55` and `E/tsconfig.json:10` resolve `@snapshot` to R2. `src/data/snapshot.ts:6–24,26–55` selects 15 CSVs, the manifest and an eager glob restricted to seven `sows/*.md` files. `access_policy.csv`, `holidays.csv` and `rate_card.csv` are listed in the manifest but their bodies are absent. The earlier “every CSV” lead is false. `src/pages/Simulations.tsx:10–133` contains eight hand-written public prompts with system and office IDs. `components/simulationPreview.ts:22–78` counts current holders and groups them by project, department or location. It can reveal facts inferable from those records. It does not run the independent propagation, billing or savings engine. `src/test/simulations.test.ts:16–105,107–154` tests the library, scope, shared links and inactive accounts.

I checked the TS/TSX imports and dynamic paths, the HTML entry, both Vite configurations, the generated module list and the only emitted JS. Of 78 source map entries, zero matched `answer`, `scenario`, `studies` or `test/`. Literal matching against the emitted script found 0/19 scoring notes, 0/8 verbatim questions, 0/8 exact definition titles, 0/14 unique answer strings longer than 65 characters and 0/23 path or scoring markers including `answer_key`, `definitions.json`, `clientHoursLost` and `savingKeepingAccessUsd`. This is stronger evidence than grepping for the word “simulation”. It is not proof that no individual number can be reconstructed.

**Independent UI check.** I also opened all eight runs directly at D and phone size with the guide seen and motion reduced. A separate Python join of employee IDs, active primary assignments, offices, departments and accounts produced fresh counts from R2. All 16 initial, toggled and reset totals agreed. Across 48 combinations of scenario, size and grouping, all 340 group numerators matched. I selected each of 30 systems in the software review and each of three in the collaboration outage at both sizes, 66 selections with both toggle states. All agreed. The review initially shows 326 distinct current employees with at least one inactive account, then 1,000 on Show all accounts. This is a union across systems, so it should not be read as 326 cancellable subscriptions. Each direct Escape returned to the same scenario in the library with focus on main. There were no request failures or off-host requests in these visits.

Keep the hand-written prompts independent. A low-cost regression guard can fail the production build on a resolved module under `/scenarios/`, `/tests/` or the studies directory and check for a few distinctive answer field names in the output. Exercise the site with JS disabled as well as hydrated. **For an actual blind exercise supply only the approved release folder and prompts.** The public repository includes the keys, this review discusses them, and the explorer footer links back to the repository. Do not import the keys into an app test fixture that can reach the browser graph.

### Independent checks on the published figures

**B1 · High confidence in the discrepancy. The definition of preservation is the owner's decision.** See `docs/scenarios.md:9`, `scenarios/definitions.json:25–26,136–147`, `tests/scenario_answers.py:247–313,374–380` and `scenarios/answer_key.md:174–183`. The key describes \$391,860 as the saving when every current employee keeps access. The calculation protects the number of seats during right-sizing. It also counts cancellations and retirements in full in both columns. In particular, it explicitly requires holders for a flat-fee cancellation, then sets `requiresAccessChange=False`.

I grouped R2 `system_access.csv` by system and employee, joined to the 1,000 employed IDs and counted nonblank dates on or after 2026-10-02. SYS-029 has 38 current holders, zero recent users and a unique capability (`systems.csv:30`). Cancelling it removes availability for those 38. SYS-017 has 90 current holders, all already on SYS-016. SYS-021 has 42, all absent from SYS-020, which has 75 holders for 80 seats (`systems.csv:17–18,21–22`). Moving everyone needs 37 seats. At \$300 each the latter retirement nets \$21,600 − \$11,100 = \$10,500. These are snapshot counts, with former employees excluded.

| Meaning of preservation | Annual amount | Arithmetic on the six existing findings |
|---|---:|---|
| Current lower column, no seat cuts below current holders on retained systems | \$391,860 | \$48,480 + \$76,200 + \$76,680 + \$60,000 + \$10,500 + \$120,000 |
| Keep equivalent capabilities for every holder, permitting those two migrations | \$271,860 | Remove the \$120,000 research cancellation. Assumes capability equivalence and purchased seats. |
| Keep the actual service accounts | \$201,360 | Also remove both retirements. Sum only the three seat reductions. |
| Existing unrestricted case | \$521,220 | Retain all six decisions, including the larger seat cuts. |

These are alternative definitions applied to the **existing proposals**. I held the proposed actions constant. I recommend the capability definition and a separate explicit name for the unrestricted case. Add independent assertions for the retained holder set, replacement capacity, the unique-capability cancellation and the lower dollar sum. `tests/test_operations.py:453–473` currently checks a regenerated key, the expected list, the full saving's range and the inequality between columns. The same semantic mistake can pass all four.

Change the wording and assumptions in `definitions.json` first, adjust `tests/scenario_answers.py` and `tests/test_operations.py`, regenerate **both** keys with the documented writer in an approved session, revise `docs/scenarios.md` and rerun `verify.py`. Keep the alternative amounts out of the app. The S7 prompt at `E/src/pages/Simulations.tsx:110–126` should name the approved meaning without disclosing results. Its inactive filter already uses current employees (`simulationPreview.ts:22–34`). The exports, manifests, baseline, System and Person account counts have no reason to change.

**D4 · High confidence.** S4 asks about cash receipts (`definitions.json:89`) while assumption 22 explicitly excludes receipt forecasting. The engine shifts issue dates (`scenario_answers.py:187–212,231–237`). Four scheduled invoice rows total \$15,772,348.80, with no predicted receipt date. Use “Which invoices would be issued late, and what is their combined face value?” Regenerate the JSON and Markdown question via `scenario_answers.py:356,373` and rerun the scenario and replay checks. No recalculation rule, CSV or explorer record needs to change. `Simulations.tsx:83–98` already asks about billing.

**Reconciliation · High confidence.** In one independent Python standard-library pass over both CSV header sets and the R2 rows, I found 9 baseline and 18 R2 CSVs. The baseline columns remain, with `officeId` on employees, five commercial columns on engagements and nine purchasing columns on systems. The other nine R2 files have the keys described at `docs/data-dictionary.md:44–56`. No named CSV field in the dictionary was absent. The first table links to R1, including the 12-service catalog. Qualify those links in the release 2 reading instructions. Headers are authoritative for the complete list.

The same pass counted 1,035 distinct names after case folding, decomposition and removing punctuation, spaces and accents. Current offices, including remote, contain 337, 182, 179, 158 and 144 employees (NYC, Boston, Pittsburgh, Philadelphia and remote). Current staffing totals 650 + 230 + 50 + 40 + 30 and 35 leavers have blank status. The seven current roster counts are 230, 185, 150, 28, 24, 18 and 15. The leading three sum to 565. Four fixed fees plus three ceilings total \$354,890,000. Of 28 milestones, 13 are achieved and 15 pending. Of 32 invoices, 16 are paid, 11 open, one overdue and four scheduled. Thirty systems cost \$3,393,840 annually. Of 12,483 accounts, 76 are on six former employees (14 + 14 + 12 + 12 + 11 + 13). This supports the rounded root README and `docs/release-2-data-review.md:7–33`. Keep the deliberate leaver evidence. Removing it changes S7, acceptance and access rules, the review, system and employee records and release hashes.

**Outage cross-check · high confidence for the fields tested.** In a second independent Python pass I inverted the 26 blocking dependencies and walked reachable services from the failed IDs, adding the sign-in consequence for remote employees. I joined 650 current primary assignments to whole-engagement and workstream needs, used the specified quarter-share / full-loss factors and half-team threshold, and applied bill or cost rates. I recomputed January scheduling from weekdays, holidays, three available approval days and invoice type. No generator or answer-engine imports. Comparing with `scenarios/answer_key.json`, all 49 engagement combinations matched on status, size, people affected, hours, revenue and absorbed cost. All seven office breakdowns, 56 aggregate fields and delayed invoice IDs, values and new dates matched. This did not independently grade every fallback narrative or milestone explanation.

| Definition | People affected / client hours lost | Delayed billing | Preview interpretation |
|---|---|---|---|
| S1 | 179 / 1,108 | None | Pittsburgh limits the 1,000 sign-in holders to 179. |
| S2 | 1,000 / 2,105 | None | All sign-in holders. |
| S3 | 144 / 704 | None | The app filters the 1,000 remote-access holders to OFF-REM (`Simulations.tsx:42–51`). |
| S4 | 0 / 0 | 4 · \$15,772,348.80 | 32 current holders. Invoice effects are separate from lost staff hours. |
| S5 | 0 / 0 | 3 · \$14,986,348.80 | 1,000 holders. Delayed approvals affect time billing. |
| S6 | 650 / 3,224 | None | 1,000 holders. The model distinguishes client work. |
| S8 | 650 / 1,396 | None | 1,000 distinct holders across the three services. |

These numbers belong in audit and scoring material only. The app’s own wording identifies the dots as account holders and excludes project-delay and savings estimates (`SimulationCanvas.tsx:172–186`, `SimulationEnvironment.tsx:312–315`). Preserve that distinction.

### Document and link corrections

**D1–D6 · High confidence on the mismatches. The suggested wording and sequence are editorial choices.** These are proposed substitutions, leaving the sources intact. For a recruiter, lead with a concrete trace they can follow in under a minute. Put a verified, absolute live link in the first paragraph when the production address is known. A useful second link is the existing R2 review. I checked the concrete chain against the built main-content anchors. From `/documents/ENG-003` follow `/engagements/ENG-003`, `/workstreams/WS-003-BAL`, `/people/EMP-000006` and `/systems/SYS-025`. The separate benchmark stream ending in INT does not contain this employee.

| Reference and test | Suggested wording |
|---|---|
| D1 · Root `README.md:3–10` says “sidebar”, with scenarios still to come. Compare `Layout.tsx:100–116,292–316` and `Simulations.tsx:298–383`. | “I built a reproducible model of a fictional 1,000-person consulting firm. Follow Fairmont’s agreement to María Elena García, her delivery team and the software they use. A Python generator publishes two verified snapshots, a React and TypeScript explorer renders 1,135 fixed pages, and an independent engine scores eight outage and cost scenarios. The interactive previews show who holds access.” |
| D1 · `README.md:35,38–50`. `explore.py:9,25` defaults to R1. `verify.py:24–44` runs the Python suite. The workflows have different triggers. | “For the data tools use standard-library Python 3.12 to match CI. To query the current release, pass `--snapshot data/2026-12-31-r2` to `explore.py`. The verifier runs the data tests and replays both exports. GitHub verifies data on pushes to main and pull requests. The Explorer job checks changes to the app, R2 or its workflow. To run the site, use Node 24, enter `apps/explorer` and run `npm ci` followed by `npm run dev`.” |
| D1 · `README.md:21–31,55–60`. No study or workbook entry. | “The design studies, historical captures and name-inventory workbook are retained at the archive revision. The live identity register is `data/names.csv`.” Use the archive sentence only after F1–F3. Mention briefs and this report separately if published. |
| D2 · `E/README.md:3,7–9,15,21`. See `foundation.css:1–22`, `Layout.tsx:11–15` and F1–F4. | “The Explorer pairs Source Serif 4 headings and captions with Archivo for reading and controls. Paper and stone sit behind ink text. Color identifies data. See DESIGN.md for the current principles. The first visit opens a three-step guide, also available from About this project in the footer.” Remove the four port-4180 palette links and the claim that the old screenshots cover current routes. |
| D2 · `E/README.md:13,17,19,25–33,51`. See `OnThisPage.tsx:5–25`, People 109–194 and the preview checks. | “Record pages with a contents list use it for three or more section headings. People starts with up to 100 matching employees. More rows, filtering and running a scenario require JavaScript. Build with Node 24 and `npm ci`, then use `npm run build` and `npm run preview`. Preview defaults to port 4173 and approximates clean paths. Test hosting headers and redirects separately. Matching fixed paths hydrate. Query and unmatched requests render in a fresh root.” |
| D2 · `E/README.md:36–51,72–74`. `App.tsx:19–40` and snapshot/bundle checks. | “`/simulations` lists eight previews. `/simulations?run=S1` opens the Pittsburgh exercise. The explorer imports 15 of 18 R2 CSVs, the manifest and seven agreements. The public prompts and account-holder views use those records. The scored answers, propagated impacts and dollar estimates stay outside the app.” State the current 200 fallback until B6 ships, then “Unknown addresses return a static 404 with recovery links.” |
| D2 · `E/README.md:78–85`. Compare `plugins/avatars.ts:136–155` and P5. | “The build creates one SVG for each employee ID. The browser fetches visible record portraits, three portraits for the introductory guide and a group of faces as the globe approaches portrait zoom. Appending later IDs preserves earlier assignments under the same name mapping, options and pinned artwork versions.” The 560 / 407 / 68 presentation totals do match 1,035. Keep the creator credit. |
| D2 · `E/README.md:89–105`, `public/favicon.svg:1–8` and `main.tsx:6–12`. | “Components include the guide, shelves and simulation scene. Pages include Simulations. Main imports seven sheets, and the welcome, simulation library and workspace import three more. Public holds the concentric-circle favicon and generated share image. Social holds the share-image source. DESIGN.md records the current design.” Update paths again only if S2 ships. |
| D2 · `vite.config.ts:45–47`. Original comment says about 190 KB gzipped. | “The release contributes about 611 KB of raw CSV. Check the generated script and transfer budget in CI.” If recording a point estimate at this commit, state 222,261 B gzip 9. |
| D3 · `E/DESIGN.md:1,19,27,45–50,62–76,89–111`. Color math and measured rows below. | “Osorio Explorer uses the paper, stone and ink palette. The lowest dark mark measures 5.46 to 1 on paper and 4.64 to 1 on its tint. At 1440 × 800, People and Systems show 11 complete rows, Engagements and Documents show all seven, and Departments fits five below the two shelves. At 2133 × 1012, Departments fits eight.” Counts describe the tested settings. The bars at 66 remain in `Departments.tsx:72–74`. Keep that reference. |
| D3 · Same reference. The last section is a historical pass and the current route list has grown. | “Simulations shows eight briefs and an interactive, keyboard-accessible account-holder globe. The three-color comparison and 1,134-page sweep describe an earlier revision. This release has 1,135 pre-rendered fixed addresses.” Label the older browser notes as historical, record current validation separately, and link to the archive revision after F1. “Using a mobile menu item returns focus to Menu. Ordinary record navigation moves it to main.” |
| D3 · `S/STUDIES.md:3–28,109–124`, `S/proportion-report.md:3–7`. | “These notes describe prior versions and the alternatives compared at the time. Build the study project before opening its local `dist/index.html`. Reproducing the former color checks needs the matching historical Explorer.” Keep the archived documents intact. Add this qualification in the archive index or retained link. |
| D4 · `definitions.json:22,89` and S4 key. | “Which invoices would be issued late, and what is their combined face value?” See the reconciliation above. |
| D5 · `docs/development.md:3,14,16–21,35–45`. R1 has `schemaVersion`. R2 adds `release` (`scripts/generate.py:60–72`). | “For the CI interpreter use Python 3.12. On Windows set PYTHON to the installed executable if needed. Release 1 contains nine baseline CSVs. The manifest records the schema version, dates, time zone, lengths, digests and CSV row counts. The R2 manifest also records the release number, currency and working hours. Verification compares temporary output. The review and `--write` commands regenerate tracked reports or keys. CLI lookups default to R1. The first shows the direct line manager, engagement roles, client sponsor and agreement path. The final example uses R2 to show an employee who left in October.” Link to both manifests. |
| D5 · `docs/data-dictionary.md:3–18,36–40,44–56,58–64`. Header comparison and `tests/test_operations.py:147–170`. | “The first table describes the nine baseline CSVs, all also present in R2. Its file links open R1. Open the corresponding R2 files for the full firm. R2 preserves the baseline field values and extends the statements of work with commercial terms. Calculate time-and-materials ceilings from discounted roster fees and fixed fees from undiscounted roster fees, add 5%, then apply the stated rounding rule.” No answer or score belongs in this document. |
| D5 · `docs/scenarios.md:3,7–9`, `scenarios/answer_key.md:3` and `tests/scenario_answers.py:45–48,347–357,364–381`. | “The answer engine reads the published R2 CSVs and manifest plus the scenario definitions and assumptions. It computes the results independently of the generator. Run the writer with `--write` only to refresh both keys.” Under the recommended B1 option add “The lower saving preserves each current holder’s capabilities, including replacement seats where needed. It excludes cancellations without a replacement.” Change the report template, then regenerate. |
| B1 · `definitions.json:25–26,140–146`, `tests/scenario_answers.py:374–380`, `Simulations.tsx:110–126`. | “Compare unrestricted savings with savings that retain equivalent service for every current holder.” Use “Which costs could fall while every current user keeps equivalent access?” on the public brief if that definition wins. Keep figures out of the explorer. |

**D6 · Link evidence.** For all project Markdown including the local brief I resolved inline links relative to each file and compared them against the index, then checked the three local fragments against headings. Of 119 local links, 118 resolve in a clean tree. The exception, `S/STUDIES.md:24`, targets generated, ignored `dist/index.html`. It exists locally. The separately read 14 R1/R2 agreements contain no Markdown link targets. The old prompts are instructions for their own iterations, including review queries and captures. Retain their historical wording, with a single label such as “Archived working briefs. Use the current README and DESIGN.md for setup and behavior.” `docs/verification.md:3` reports the 16 R1 tests correctly and regenerated byte for byte. `docs/release-2-data-review.md:7–37` reports the combined 29 correctly. No numerical correction emerged from checking the current rosters, name examples, billings or system requirements.

The four full-commit links in section 4 returned 200 from GitHub. An HTTP GET pass followed redirects to [Vercel](https://vercel.com), [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) and [DiceBear](https://www.dicebear.com/) successfully (200). The bare and www Avataaars domains failed TLS trust validation on this machine. Substitute “The portraits use [Pablo Stanley’s Avataaars through DiceBear](https://www.dicebear.com/styles/avataaars/).” That destination returned 200. The four other Markdown URLs are the obsolete localhost comparison links in E README line 9. No app code implements them. The study reference sites at Anthropic and its news path and the Vercel schema also returned 200. These checks establish reachability at one time. Actual social crawls remain unverified.

`Layout.tsx:13,313` points to the public repo with `#readme`. The [repository](https://github.com/orlandoosorio1/Digital-Twin) returned 200. Its initial HTML referenced `#readme-ov-file` and had no matching `id="readme"`. Client-side handling of the old fragment is unverified. Prefer a direct README blob link on main. This is an explicit visitor navigation, the only external href in rendered pages. There were no automatic external requests in 342 cold loads.

## 9. Implementation plan

These are proposed commits for a later authorized session. These rows form a menu of independent changes and optional follow-ups. The first group addresses the portfolio, accuracy and observed visitor problems. Each row stands alone at its named checkpoint. Skip optional work if the preceding measurements no longer support it. Keep the historical register in this report tied to `a1bc014`. Do not rewrite its evidence when paths change.

**Gates used throughout**

- **E** on every row means run `npm run typecheck`, `npm test` and `npm run build` in Explorer. Expect the existing suites plus any new tests, 1,135 fixed records, 1,035 portraits, no external requests and no answer module. A 404 artifact is counted separately. Inspect the actual deployment inputs after a path change.
- **D** adds `scripts/verify.py` at root using the configured interpreter and `-B`. Run it for anything touching data, config, scripts, tests or scenarios, plus changes to their docs, CI or line-ending policy. Both releases and the generated verification must still match. Only an approved scoring change can alter its own definitions or keys.
- **V** adds the 15 requested URLs listed in the ledger, both with and without the first-visit flag, at W, D and P (P at 4×). Include normal and reduced motion, keyboard, touch, script-disabled text, links, focus, no overflow or hydration errors, and four extra controls in section 2. For visual work compare against the current loaded reference and intermediate animation states. For performance work repeat three cold runs and compare medians, check warm navigation and retest the ten-second drawing windows that changed. Never validate a performance change solely by total dist size.
- **H** adds GET status, content type, cache and policy checks on an owner-approved hosting preview. Test direct and shared paths, hash, trailing slash, query, arbitrary missing page, invalid record, assets, missing assets, avatar zoom, robots, sitemap and 404. No deployment is part of this audit.
- **Undo** means revert the named commit in a future approved session and rerun its gates. A file set in that column identifies what must come back together. Undo later dependents first. Avoid resetting or force-pushing public main. **Agent** means “can implement without a further product decision once the batch itself has been approved.”

### First sequence

| Proposed single commit | Findings | Files, using the pre-move names unless indicated | Gates and particular assertion | Undo | Agent |
|---|---|---|---|---|---|
| Docs - Show what the twin proves in the first screen | D1–D3, D5–D6, C7 | Root and E READMEs, DESIGN, docs development, dictionary and scenario guide, `departmentColors.ts` and Vite comment | E D · verify every link, pin historical references before removal, follow the example with the real IDs. Leave the live URL for later | Restore prose and comments | Yes for the repository copy |
| Scenarios - Define the savings case that preserves access | B1, D5 | `scenarios/definitions.json`, both keys, `tests/{scenario_answers,test_operations}.py`, `docs/scenarios.md`, E `Simulations.tsx` and scenario tests | E D V · independent holder, migration, seat and total assertions. Check only agreed S7 changes in keys, no exported or public answer data | Revert definition, engine, expectations, keys and public question as a set | No |
| Scenarios - Ask about delayed billing in the invoice exercise | D4 | `definitions.json`, key writer test and generated key files as applicable, `docs/scenarios.md` | E D · identical amounts, dates and release hashes. Confirm S4 wording and no new public answer | Restore question and key text together | No |
| Tests - Check adoption and focus in the built explorer | B2–B5, B15, P11 | E browser harness and test files, package and lock if tooling approved, `plugins/prerender.ts` or build check, Explorer workflow | E V · introduce passing en-US controls and blind guard, record known failing cases as reproducible probes until their fixes enable assertions. Keep tooling independent of S | Remove harness, dev-only dependency and workflow invocation together | No for permanent runner |
| Rendering - Make name order identical in the browser and build | B2 | `data/{queries,search}.ts`, `orbit.ts`, `pages/{Departments,Person,System,Workstream}.tsx`, order and browser tests | E V · force all three locales, cover ties, lead-first order, diacritics, orbit layout and all 1,135 routes. Zero replaced mains on matching fixed paths | Restore comparator and corresponding expectations | Yes |
| Tables - Render narrow rows correctly on first paint | P12 | `Table.tsx`, People, Departments, Engagements, Systems, Documents, Workstream and browser tests | E V · 5 Mbit/s and 50 ms, guide seen and new, disabled and delayed JS, 1099/1100 resize, captions, headings, sticky behavior, CLS and full-loaded parity | Restore old row metadata and layout-effect path as a unit | Yes |
| Sections - Use only the current page’s contents labels | C11 | `main.tsx`, `OnThisPage.tsx`, prerender and navigation tests | E V · check first committed list from Simulations into SYS-002 and all 92 original indexes | Restore capture and adoption logic | Yes |
| Links - Adopt the page on known campaign links | P11 | `main.tsx`, small eligibility helper, hydration tests and E README | E V · paired tagged controls, mixed filters, unknown parameters, search, deep simulations, fragments and mismatched paths | Restore conservative query branch | Yes |
| Focus - Keep keyboard input inside the expanded globe | B4 | `EmployeeField.tsx`, `Layout.tsx`, keyboard tests | E V · six disclosure sequences, Tab and reverse, Escape on every control, slash, card removal, focus after exit and navigation | Restore prior focus and shortcut handling | Yes |
| Access - Match department names and test secondary targets | B4 | `DepartmentGlobes.tsx`, `directories.css`, `styles.css`, tests | E V · all 13 computed names, 107 flagged links, nine hit samples, 44 px audit. No overlap or reflow. Leave unresolved density choices for owner | Revert label and target changes | Yes within current spacing |
| Keys - Scope the search shortcut for keyboard and speech use | B4 | `Layout.tsx`, keyboard tests, E README and DESIGN | E V · hint, key binding and accessible shortcut agree, no activation during text entry or modal input | Restore key, hint and copy together | No |
| Navigation - Keep the existing links usable without scripts | B3 | `Layout.tsx`, `styles.css`, enhancement entry, tests | E V · check disabled and blocked JS, footer links, skip, unchanged enhanced views, correct hydration with both preferences | Revert enhancement and selector together | Yes |
| Portraits - Reuse the largest tile at high pixel density | P5 | `EmployeeField.tsx`, tile and browser tests | E V · 1×/2×/3× DPR, all stops, eviction, first face and close. Recount same-size draws and exact IDs | Revert cache guard only | Yes |
| Tables - Skip labels that narrow tables never display | P3 | `Table.tsx`, table and browser tests | E V · verify 2/3-column behavior and all other labels across resize. SYS-002 should retain all visible captions in its 12 four-column cells | Revert early return and count expectations | Yes |
| Departments - Resume rotation after motion is enabled again | B16 | `DepartmentGlobes.tsx` and live preference test | E V · normal → reduced → normal, hidden and detached views, no repeated arrival | Revert scheduler condition | Yes |
| Simulations - Preserve the camera and match accented names | C9 | `SimulationEnvironment.tsx`, `data/search.ts` import and tests | E V · S2 zoom and four lookup probes, reset and actual scope changes in S7, restored focus | Revert normalization and scope memo changes | Yes |
| Sharing - Refresh the preview card from the current explorer | F4, D2 | `social/preview-card.html`, `public/og-image.png`, `index.html` alt if needed, E README | E V · 1,200 × 627 PNG, valid local mark, font faces and SVG, no failed loads. Compare current visual language | Restore prior recipe and image together | Yes |
| Typography - Stabilize the page while the serif loads | P4 | `foundation.css`, responsive caption or heading metrics where proved, font regression checks | E V · delayed roman, italic and combined responses. Same loaded lines and geometry. Measure CLS and first paint | Restore metrics and reservations | Yes |
| Data - Check the company input boundary before rendering | B8 | `data/model.ts` or build-only validator and malformed-input tests | E V · finite numbers, field unions and joins, unchanged valid records and no new dependency | Revert boundary checks and new fixtures | Yes |
| Recovery - Isolate route errors and guard browser effects | B5, C1 | `Layout.tsx`, `AboutProject.tsx`, `ReportingOrbit.tsx`, boundary and lifecycle tests | E V · late fonts, guarded portal, thrown render in test fixture, healthy next route, development remount check | Revert boundary and effect guards together | Yes |

### Hosting, archive and maintenance

Keep the site and share link available throughout. The archive can move earlier once reference edits and the independence of browser tooling are verified. Archive each optional group at the common original revision before removing its working copy.

| Proposed single commit | Findings | Files | Gates and particular assertion | Undo | Agent |
|---|---|---|---|---|---|
| Hosting - Serve a real missing page and normalize clean links | B6 | `plugins/prerender.ts`, `src/prerender.tsx`, `vercel.json`, `main.tsx` as needed, tests and E README | E V H · 1,135 fixed successes plus 404, deep links, hash and static recovery content | Revert catch-all change and error artifact logic together | Yes locally, host approval for H |
| Search - Describe public pages and publish the chosen site map | B6 | `index.html`, `vite.config.ts`, `plugins/prerender.ts`, `src/prerender.tsx`, build tests and E README | E V H · approved canonical host and scope, escaped metadata, valid XML, clean profile coverage, robots MIME | Restore head template and discovery output as one unit | No |
| Licenses - Include dependency and font notices in the build | B14 | `vite.config.ts`, copied notices or build step, E README and built-file check | E H · compare emitted notices with mapped modules, font binary metadata and SVG credits. Verify served MIME | Restore prior distribution only after checking obligations | Yes, with review of font attribution |
| Headers - Validate a same-origin policy in report-only mode | B7 | `vercel.json` and inline-hash check | E V H · collect local console reports, check CSS attributes, blob faces, cache and agreed parent policy | Remove policy rules only, keep immutable headers | No |
| Headers - Enforce the tested policy | B7 | `vercel.json` and header test expectations | E V H · accept only after the prior preview has no unexplained violations | Revert enforcing change to report-only | No |
| Briefs - Index the prompts that shaped the explorer | F5, S1 | Five existing briefs → `docs/briefs/explorer/`, index and root README | E · compare content hashes, verify historical links, leave the local file alone unless authorized | Reverse moves, restore index links | No for scope of sixth |
| Cleanup - Archive the superseded design studies | F1, S1 | `apps/design-studies/**`, E README, DESIGN, archive index | E V · no S tooling dependency in live app. Confirm 108 files and working revision links | Restore whole folder and links from parent | No |
| Cleanup - Archive superseded explorer captures | F2 | `E/social/screenshots/**`, E README, archive index | E · compare 44 names and archive links. Preserve card source and current PNG | Restore 44 images and links | No |
| Cleanup - Archive the historical name catalog | F3 | `outputs/osorio-name-inventory/Osorio name inventory.xlsx` and root archive reference | E D · seed intact, no data or key diff, catalog retrievable | Restore workbook and reference | No |
| Build - Align the live runtime and run typechecking once | P8, B11, D1–D2 | E package engine and lock root, `explorer.yml`, runtime guides and host setting separately | E D · CI still runs types via build, host reports Node 24, verify interpreter guide | Restore ranges, lock metadata and workflow step, then host major if needed | No |
| Actions - Pin the checks and cover shared attributes | B13, P9 | Both workflows | E D · confirm reviewed action SHAs, read permissions, cache key and path events, no required-check deadlock | Restore prior action refs and triggers | Yes |
| Dependencies - Refresh tested patches in the live app | B10 | E package and lock | E V · confirm reviewed changes only, npm outdated and audit, router links, output sizes and exact portraits. Leave S pins alone | Restore both package files together | Yes |
| Tests - Drop the redundant operations import | C8 | `tests/test_operations.py` | E D · all 29 existing tests and key comparison pass, no byte changes | Restore import | Yes |
| Styles - Remove confirmed unmatched rules and marker strings | C4–C5 | `foundation.css`, `directories.css`, `Table.tsx`, `People.tsx`, `Systems.tsx`, `EngagementConstellations.tsx` and affected tests | E V · repeat token search, compiled outputs, computed styles, conditional titles and empty states | Restore selectors and emitted attributes as a set | Yes |
| Tooling - Check hook usage and local output hygiene | B9, B12 | E linter config, package and lock, workflow, root ignore and development guide | E D · lint, ending check, no bulk rewrite or build-output lint. Treat new Hook findings individually | Restore tooling, lock, workflow and ignores together | No for new tooling |

### Optional work gated by measurements

The current eager build works in the ordinary locale. I would authorize these only after the first sequence, keeping the simpler implementation if the gain does not survive an end-to-end comparison.

| Proposed single commit | Findings | Files | Gates and particular assertion | Undo | Agent |
|---|---|---|---|---|---|
| Fonts - Preload only the measured critical roman face | P4 | `plugins/prerender.ts` and hashed preload test | E V · one request, unchanged italic/Archivo behavior, improve delayed-network paint without pushing work later | Remove preload generation | Yes if measurement supports it |
| Directories - Share the filter controls and active team query | C3 | People, Systems, small shared control, preview selector and tests | E V · URL round trip, history, reset, filtered empty and first-added focus | Restore local handlers and selector | Yes |
| Geometry - Move layout math and scope queries to explicit homes | S2, C6 | Exact four numerical modules, `lines.ts` and `simulationPreview.ts` and all import sites in section 5 | E V · first move intact, compare source hashes and outputs, S checks if retained | Reverse moves and imports | No for reorganization |
| Data - Separate reporting selectors from line layout | S2, C6 | `geometry/lines.ts`, `data/peopleLines.ts`, ReportingLines, its tests and any retained S imports | E V · exact reporting, delivery and ended-employment chains | Restore intact moved lines file and importers | Yes |
| Styles - Declare all sheets in the original cascade order | S2 | Ten CSS files, three component/page side effects, `main.tsx`, social recipe, E docs and S reference if retained | E V · compare compiled order, first paint, portal, motions and current card | Reverse moves, side effects and imports together | No for reorganization |
| Drawing - Share immutable globe inputs and exact rotation math | C2, P6 | Overview, simulation and shelf modules, ordered input adapter, `departmentGlobe.ts`, geometry tests | E V · identical 1,000 positions, ordering, colors and transient depth. Rerun frame and CPU samples | Restore original sources and local math | Yes |
| Canvas - Isolate face tiles and standalone orbit controls | S3, C1, C6 | EmployeeField, ReportingOrbit and the smaller UI/cache modules in section 5 | E V · stable still exports, hover, cards, delayed fonts, picker, arrival and observer teardown | Inline helpers from parent | No for scope |
| Canvas - Share the proven lifecycle and input helpers | S3, C1, C5 | Controller modules, per-instance scheduler, numeric utilities, paint tokens and tests | E V · one live request, visibility and cleanup, no shared mutable camera, compare clips and tones | Restore per-scene subscriptions and constants | Yes after controller decision |
| Touch - Keep dragging after one pinch contact lifts | C10 | Two controllers, pointer helper and browser regression test | E V · verify on a real phone too. No spurious taps after pinch or cancellation | Restore prior release policy | No |
| Data - Defer accounts on pages that do not need them | P1, B15 | `snapshot.ts`, `model.ts`, account adapter, page requirements, mount, prerender, data and bundle tests | E V · compare full HTML, direct record and each scenario, searches, warm back, sum of preloads, trace profile, blind guard | Revert typed adapter, entry and loaders as a unit | No |
| Routes - Separate the home footer from the drawing page | P2 | Overview, Layout and ClosingBand with existing tests | E V · no direct layout → Overview import. Same footer, title and focus | Restore original import and export | Yes |
| Routes - Resolve the matched view before adoption | P2 | App, route registry, browser entry, prerender, Vite graph, tests, E README and workflow size gate | E V H · preload only match, slow and failed imports, total gzip and first interaction, every fixed route in three locales | Restore eager registry, static supplied views and asset list together | No |

Keep F6, F7, F8, S4, P7 and P10 as explicit no-change decisions. Keep B12 ending fixes opportunistic. Additional extraction in C8, general formatting, persistent avatar caching, loop replacement and parallel rendering need fresh evidence first. Never combine a release contract adjustment with an unrelated cleanup or format sweep.

## 10. Decisions for the owner

These decisions are independent. The order below puts changes to what the portfolio claims before implementation preferences.

| Decision | Options | My recommendation |
|---|---|---|
| What S7 protects and what S4 measures | Retain exact service accounts (\$201,360), retain equivalent capabilities (\$271,860), or keep the current \$391,860 with a narrower label. Forecast cash or ask about delayed invoices. | **Equivalent capabilities and delayed invoicing.** Make both assumptions explicit, then approve regeneration of the keys. A cash forecast would require unprovided payment behavior and a broader contract. |
| Which public URL and pages represent the work | Defer the production hostname until later as agreed. Publish all factual records for discovery or focus on the portfolio entry points. | **Use one verified project origin** in README, metadata and sitemap. I favor indexable project pages and directories first so fictional people are not the lead search result. Keep every record readable and linkable. If indexing all records, include the twelve disconnected profiles. |
| Where the historical work belongs | Keep S runnable, keep the current commit as history, tag that whole revision, or publish separate archive assets. Decide whether the sheet has standalone value. | **Tag the existing revision if desired and remove F1–F3 from the next checkout.** No history rewrite or LFS. Keep the card recipe and live PNG. Update production links first. |
| What to publish about agent-assisted work | Keep five briefs in place, index them together, or include the sixth and/or the audit in that index. | **Index the five dated briefs.** This highlights working with agents without obscuring the app. Review the local sixth separately. This report contains answer discussion, so exclude it from any blind-test packet. |
| Where the site may be embedded | Direct links only, or a specific portfolio iframe parent. | **Block framing** unless a real embedding origin needs access. Approve the host preview and a policy check before enforcement. |
| Keyboard and touch contracts | Keep global `/` or restrict it to focus / a modifier binding. Accept documented target exceptions or adjust spacing in later work. Require both fingers up after pinch or continue with one. | **Contain focus now.** Favor a modifier binding after platform conflict testing. Retain current typography and density in this scope. Improve hit ownership without overlap. Confirm the pinch handoff on hardware. Escalate any spacing decision that would change the design. |
| Runtime, browser and lint maintenance | Continue manual smoke checks, or authorize an Explorer-owned browser harness and minimal lint dependencies. Match a chosen host runtime or test a broader matrix. | **Use Node 24.x, Python 3.12 as the primary guide, and an independent production-browser smoke check.** Start with adoption, focus, discovery and blind boundaries. Add Hooks lint separately. Leave the Python dependency list empty. |
| How far to optimize | Stop after the observed defects, then compare a coarse account split with keeping the single bundle. Further options include route groups, a layout move and scene extractions. | **Fix the first mobile layout and other observed defects first.** If use of Overview and directories merits a larger project, budget P1 and then P2. Require better actual cold loads, parity in static HTML and no warm navigation regression. Defer a complete model rewrite, general-purpose renderer or workspace conversion. |

No other owner input is required to decide that the identity register, both releases, artwork, motion, no-script output and separate acceptance logic should stay.

## 11. Not checked

- **Live Vercel responses.** I verified the public GitHub job metadata at the audited SHA, the committed configuration and local production output. The repository homepage field was null. By owner preference, the live domain and deployment checks are deferred. The actual deployed revision, runtime major, clean-path behavior, CDN headers, compression, social-crawler rendering, indexing and embedding are unverified. No deployment or external message was made.
- **Field results and other platforms.** I used headless Chrome and browser CPU emulation. I did not test field networks or an actual Vercel edge. No real phones, Safari, Firefox, screen readers, speech systems, hand-held pinch, GPU frame presentation, battery, field INP, real visitor distribution or production network traces. Event Timing, CPU attribution and blocking windows are local proxies. The limited-network, campaign and delayed-font samples describe controlled conditions. Three-run medians are sensitive to scheduling and caching. The single settled CPU windows should be repeated before acting on small differences.
- **Scope of visual and accessibility checks.** All fixed documents and links received automated checks. Three locale sweeps checked DOM adoption. I did not inspect every page visually in every state or certify contrast and accessibility. The built CSS range union is not exhaustive. Screen fit depends on fonts, content and the browser. No speculative style or code removal was tested.
- **Code changes and tooling.** No candidate fix, lazy rewrite, browser budget, header, formatter, server error page or archive operation was applied. New behavior, byte savings, transfer calculations, line estimates and effort remain estimates or targets. I used installed parsers, source-map mappings and cross-checks in place of downloading Knip, ts-prune or source-map-explorer. I did not run a development StrictMode session, reinstall packages, change dependencies, benchmark alternate runtimes, run a fresh clone or execute the design studies’ write-capable capture scripts. I inspected their code and existing files. Git object sizes do not predict an exact clone transfer.
- **Measurement limitations and retries.** The restricted shell initially denied some release reads and npm registry requests. Successful authorized read-only retries supplied the reported release checks, dependency results and Git state. Local Python used the installed CPython located offline. CI used 3.12. A CDP visibility override was unavailable. I validated actual hidden tabs separately. The fast first phone pass with JS disabled recorded 16 aborted favicon requests during navigation. Neither these nor the intentional JS aborts are errors in the 342-load matrix. The 44-load disabled-script follow-up with a longer dwell had no failed requests. The Avataaars host did not pass TLS verification. No independent legal opinion was obtained.
- **Data limits.** The independent cross-check covered the stated counts, headers, outage calculations and savings alternatives. No claim of real-world economics, future payment behavior, contractual interchangeability of products, exhaustive independent regeneration of every narrative, or protection of answers when the whole repository is handed to a test subject.

### Working-tree integrity

The original `git status --porcelain` already reported the untracked local brief. The read-only instruction took priority over hiding it. No tracked file was changed. The approved build refreshed ignored `apps/explorer/dist/`. The mapped comparison build went to a separate `%TEMP%` directory, outside the repository. No captures or analysis scripts were added. I verified the audit Vite child’s command line, creation time, parent and loopback listener, then stopped that child by PID 10556. The preview command exited. A follow-up check found zero listening sockets on port 42671 and zero Node processes with that port in the command line.

Final `git status --porcelain`

```text
?? apps/explorer/codex-audit-prompt.md
?? docs/audit-report.md
```

The second line is the **only new entry**. The first was present before work began. `git diff --stat` was empty. Removing, ignoring or staging the owner’s brief simply to produce a one-line status would change the repository.
