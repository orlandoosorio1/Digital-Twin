// Run against the built Explorer preview. See proportion-report.md for the two passes.
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const sizes = [
    [1280, 720],
    [1536, 730],
    [1440, 800],
    [1920, 960],
    [2133, 1012],
    [390, 750],
    [360, 640],
];
const routes = {
    Home: "",
    Organization: "organization",
    People: "people",
    Person: "people/EMP-000006",
    Departments: "departments",
    Department: "departments/TECH",
    Engagements: "engagements",
    Engagement: "engagements/ENG-003",
    Systems: "systems",
    System: "systems/SYS-008",
    Workstream: "workstreams/WS-003-INT",
    Documents: "documents",
    Statement: "documents/ENG-003",
    Search: "search?q=fairmont",
    Missing: "missing",
};
const base = process.env.BASE || "http://localhost:4180/";
const phase = process.argv[2] || "after";
const folder = ".review/proportion";
mkdirSync(folder, { recursive: true });
const ways = process.argv.includes("--all") ? ["ultramarine", "green", "aubergine"] : ["ultramarine"];

// Runs in Chrome on the initial, unscrolled page after font loading and layout.
function inspect(name) {
    const phone = innerWidth < 600;
    const one = (s) => document.querySelector(s);
    const rows = [...document.querySelectorAll("main tbody tr")];
    const height = document.documentElement.scrollHeight;
    const visible = (r) =>
        r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.height > 0;
    const targets = { masthead: ".masthead", title: "h1" };
    const detail = { header: ".record-lead", facts: ".page > .facts", section: ".detail-heading" };
    const directory = { header: ".directory-title,.index-lead", rows: rows[Math.min(8, rows.length) - 1] };
    const checks = {
        Home: { headline: ".cover-total", globe: ".field-art", caption: ".figure-inner .plate-caption" },
        Organization: {
            headline: ".ring-intro p",
            orbit: ".orbit-art",
            zoom: ".orbit-controls",
            panel: ".orbit-panel",
        },
        Person: {
            breadcrumb: 'nav[aria-label="Breadcrumb"]',
            portrait: ".profile .avatar",
            role: ".profile p",
            facts: ".page > .facts",
            lines: ".line-card",
        },
        Engagement: { codes: ".engagement-lead p", team: ".team-plate svg", section: ".record-section h2" },
        People: { ...directory, filters: ".filters" },
        Departments: directory,
        Engagements: directory,
        Documents: directory,
        Systems: { ...directory, filters: ".filters" },
        Department: detail,
        System: detail,
        Workstream: detail,
        Statement: { fields: ".preamble", Scope: ".agreement article h2" },
        Search: { query: ".search-page", results: ".result-group h2" },
        Missing: { page: document.body },
    };
    Object.assign(targets, checks[name]);
    const omitMobile = new Set([
        "caption",
        "panel",
        "facts",
        "lines",
        "section",
        "filters",
        "rows",
        "Scope",
        "page",
        "results",
    ]);
    const missed = [];
    const positions = {};
    for (const [label, s] of Object.entries(targets)) {
        if (phone && omitMobile.has(label)) continue;
        const el = typeof s === "string" ? one(s) : s;
        const r = el?.getBoundingClientRect();
        if (!r || !visible(r)) missed.push(label);
        if (r) positions[label] = [r.top, r.bottom, parseFloat(getComputedStyle(el).fontSize)].map(Math.round);
    }
    const fonts = {},
        words = new Set(),
        small = new Set(),
        bands = [];
    const range = document.createRange();
    const ignore = ".visually-hidden,.skip-link,option,script,style,svg,dialog:not([open])";
    function record(el, text, style = getComputedStyle(el)) {
        const size = Number.parseFloat(style.fontSize).toFixed(1).replace(/\.0$/, "");
        fonts[size] = (fonts[size] || 0) + text.replace(/\s/g, "").length;
        if (+size < 13) small.add(text.trim().slice(0, 35));
    }
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
        const node = walk.currentNode,
            el = node.parentElement;
        if (
            !node.data.trim() ||
            el.closest(ignore) ||
            !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
            el.closest("thead")?.clientWidth === 1
        )
            continue;
        range.selectNodeContents(node);
        const rects = [...range.getClientRects()];
        if (!rects.length) continue;
        for (const r of rects) bands.push([r.top, r.bottom]);
        record(el, node.data);
        if (rects.length > 1)
            for (const m of node.data.matchAll(/[\p{L}\p{M}\d]+/gu)) {
                range.setStart(node, m.index);
                range.setEnd(node, m.index + m[0].length);
                const parts = [...range.getClientRects()];
                if (parts.length && parts.at(-1).top - parts[0].top > 3) words.add(m[0]);
            }
    }
    for (const el of document.querySelectorAll(
        "input,select,button,img,main svg,canvas,.line-segment,.distribution,.workforce-strip,.usage i",
    )) {
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        bands.push([r.top, r.bottom]);
        if (el.matches("input,select"))
            record(el, el.selectedOptions?.[0]?.textContent || el.value || el.placeholder || "");
    }
    for (const el of document.querySelectorAll("td[data-label],h1,h2")) {
        const style = getComputedStyle(el, "::before");
        if (style.content === "none" || style.display === "none") continue;
        record(el, el.dataset.label || "00", style);
    }
    const gaps = [];
    let end = 0;
    for (const [top, bottom] of bands.sort((a, b) => a[0] - b[0])) {
        if (top - end > innerHeight / 6) gaps.push(Math.round(end) + "–" + Math.round(top));
        end = Math.max(bottom, end);
    }
    const overflow = document.documentElement.scrollWidth - innerWidth;
    const max = Math.max(...Object.keys(fonts));
    const rowCount = rows.filter((row) => visible(row.getBoundingClientRect())).length;
    return {
        screens: +(height / innerHeight).toFixed(2),
        missed,
        positions,
        fonts,
        small: [...small],
        share: +((max * 100) / innerHeight).toFixed(1),
        words: [...words],
        gaps,
        overflow,
        rowCount,
    };
}

async function measure(browser, way) {
    const results = {};
    for (const phone of [false, true]) {
        const page = await browser.newPage({ reducedMotion: "reduce", isMobile: phone, hasTouch: phone });
        page.on("pageerror", (e) => {
            throw e;
        });
        page.on("request", (r) => {
            if (/^https?:/.test(r.url()) && !r.url().startsWith(base)) throw Error(r.url());
        });
        for (const [name, path] of Object.entries(routes)) {
            const screens = sizes.filter(([w]) => w < 600 === phone);
            for (const [index, [width, height]] of screens.entries()) {
                await page.setViewportSize({ width, height });
                if (!index) {
                    await page.goto(
                        base +
                            path +
                            (way === "ultramarine" ? "" : (path.includes("?") ? "&" : "?") + "colourway=" + way),
                    );
                    await page.waitForSelector("main h1");
                    if (name === "Organization") await page.waitForSelector(".orbit-controls");
                    if (name !== "Missing" && (await page.locator("h1").innerText()) === "Not found") throw Error(path);
                    await page.waitForFunction((w) => document.documentElement.dataset.colourway === w, way);
                }
                await page.evaluate(async () => {
                    await document.fonts.ready;
                    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                });
                const key = name + " " + width;
                results[key] = await page.evaluate(inspect, name);
                if (process.argv.includes("--shots")) {
                    const png = await page.screenshot({ path: folder + "/" + way + "-" + name + "-" + width + ".png" });
                    await sharp(png)
                        .resize(phone ? 195 : 360)
                        .png()
                        .toFile(folder + "/small-" + way + "-" + name + "-" + width + ".png");
                }
            }
        }
        await page.close();
    }
    writeFileSync(folder + "/" + phase + "-" + way + ".json", JSON.stringify(results, null, 2));
    return results;
}

function report(before, after) {
    const lines = [
        "# Register proportion check",
        "",
        "Chrome at 1×, reduced motion and the ultramarine default. Run npm run preview -- --port 4180 in Explorer. From design-studies run node proportion.mjs before against c6e0447, then node proportion.mjs after --all --shots against the revised preview. Keep .review/proportion between runs. The JSON there includes target positions, sub-13 px text samples and row counts. The optional flags also check all palettes and capture each viewport.",
        "",
        "Pages use EMP-000006, ENG-003, TECH, SYS-008, WS-003-INT, a Fairmont search and /missing. Desktop checks include the masthead, title and all requested elements. Section start means a complete heading, or the first person on the reporting lines. Rows means the first eight, or all seven on Engagements and Documents. Phone checks cover titles and key figures or drawings, plus the opening fields of the statement. Search checks the query and first desktop result heading.",
        "",
        "Fit lists every target outside the first screen. Length is in viewports. Peak is the largest text size divided by viewport height. Tiny lists text sizes under 13 px. Words identifies splits inside letters or digits using browser text ranges. Gaps are empty horizontal bands taller than one sixth of the screen, in document pixels. Drawings, controls and reporting connectors count as occupied space.",
        "",
    ];

    if (after) {
        lines.push(
            "## First-screen positions",
            "",
            "Each cell gives the top and bottom in CSS pixels from the top of the viewport. Directory entries count complete rows.",
            "",
            "Width | Target | Before | After",
            "---|---|---:|---:",
        );
        for (const [w] of sizes) {
            for (const [name, label] of [
                ["Home", "globe"],
                ["Organization", "orbit"],
                ["Person", "lines"],
                ["Engagement", "section"],
                ["Statement", "Scope"],
                ["People", "rows"],
                ["Systems", "rows"],
                ["Departments", "rows"],
                ["Documents", "rows"],
                ["Engagements", "rows"],
            ]) {
                const key = name + " " + w;
                if (!after[key].positions[label]) continue;
                const value = (r) => (label === "rows" ? r.rowCount : r.positions[label].slice(0, 2).join("–"));
                lines.push([w, name + " " + label, value(before[key]), value(after[key])].join(" | "));
            }
        }
        lines.push("");
    }
    function pair(a, b) {
        return [a, b].map((x) => x ?? "pending").join(" | ");
    }
    for (const [w, h] of sizes) {
        lines.push(
            "## " + w + " × " + h,
            "",
            "Page | Length before | After | Fit before | After | Peak before | After | Tiny before | After | Words before | After | Gaps before | After",
            "---|---:|---:|---|---|---:|---:|---|---|---|---|---|---",
        );
        const hist = [];
        for (const name of Object.keys(routes)) {
            const key = name + " " + w,
                a = before[key],
                b = after?.[key];
            const metric = (fn) => pair(fn(a), b && fn(b));
            const list = (xs) => xs.join(", ") || "—";
            lines.push(
                [
                    name,
                    metric((r) => r.screens),
                    metric((r) => r.missed.join(", ") || "fits"),
                    metric((r) => r.share + "%"),
                    metric((r) => list(Object.keys(r.fonts).filter((x) => +x < 13))),
                    metric((r) => list(r.words)),
                    metric((r) => list(r.gaps)),
                ].join(" | "),
            );
            hist.push(
                name +
                    " | " +
                    metric((r) =>
                        Object.keys(r.fonts)
                            .sort((a, b) => a - b)
                            .map((s) => s + " × " + r.fonts[s])
                            .join(", "),
                    ),
            );
        }
        lines.push(
            "",
            "<details><summary>Type inventory in CSS px × visible non-space characters</summary>",
            "",
            "Page | Before | After",
            "---|---|---",
            ...hist,
            "",
            "</details>",
            "",
        );
    }
    writeFileSync("proportion-report.md", lines.join("\n"));
}
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
    const [current, ...others] = await Promise.all(ways.map((way) => measure(browser, way)));
    for (const other of others)
        for (const key of Object.keys(current))
            if (JSON.stringify(current[key]) !== JSON.stringify(other[key])) {
                console.warn("Palette difference", key);
                process.exitCode = 1;
            }
    if (phase === "before") report(current);
    if (phase === "after") report(JSON.parse(readFileSync(folder + "/before-ultramarine.json", "utf8")), current);
    for (const [key, r] of Object.entries(current))
        if (r.missed.length || r.small.length || r.words.length || r.gaps.length || r.overflow) {
            console.log(key, r.missed, r.small, r.words, r.gaps, r.overflow);
            if (phase === "after") process.exitCode = 1;
        }
} finally {
    await browser.close();
}
