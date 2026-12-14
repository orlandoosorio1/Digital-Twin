import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const paths = {
    home: "",
    people: "people",
    person: "people/EMP-000006",
    engagement: "engagements/ENG-003",
    statement: "documents/ENG-003",
    organization: "organization",
};
const other = [
    "departments",
    "departments/TECH",
    "engagements",
    "workstreams/WS-003-INT",
    "systems",
    "systems/SYS-008",
    "documents",
    "search?q=fairmont",
    "missing",
];
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
try {
    for (const study of process.argv.slice(2)) {
        const today = study === "today";
        const base = today ? "http://localhost:5173/" : process.env.BASE || "http://localhost:5181/";
        const pages = today
            ? { ...paths, ...Object.fromEntries(other.map((x, i) => ["extra" + i, x])) }
            : study === "index"
              ? { index: "" }
              : { ...paths, specimen: "" };
        const dir = "screenshots/" + study;
        mkdirSync(".review", { recursive: true });
        if (study !== "index") mkdirSync(dir, { recursive: true });
        for (const width of [1440, 390, 1920, 360]) {
            const page = await browser.newPage({
                viewport: { width, height: width > 600 ? 960 : 844 },
                deviceScaleFactor: 1,
                reducedMotion: "reduce",
                hasTouch: width < 600,
            });
            page.on("pageerror", (e) => console.error(e.message));
            page.on("response", (r) => {
                if (r.status() >= 400) console.error(r.status(), r.url());
            });
            page.on("request", (r) => {
                if (r.url().startsWith("http") && !r.url().startsWith(new URL(base).origin + "/"))
                    throw Error(r.url());
            });
            for (const [name, path] of Object.entries(pages)) {
                if (process.env.ONLY && name!==process.env.ONLY) continue;
                if (width !== 1440 && width !== 390 && name !== "home") continue;
                const url = base + (today ? path : (name === "index" ? name : study + "-" + name) + ".html");
                await page.goto(url, { waitUntil: "load" });
                await page.waitForSelector("h1", { timeout: 8000 });
                await page.evaluate(async () => {
                    await document.fonts.ready;
                    await Promise.all([...document.images].map((x) => x.decode()));
                });
                const stats = await page.evaluate(() => {
                    const wide = [...document.querySelectorAll("body *")]
                        .filter(
                            (e) =>
                                e.clientWidth &&
                                e.scrollWidth > e.clientWidth + 2 &&
                                !e.closest('.wide thead') && e.tagName !== "SELECT" &&
                                e instanceof HTMLElement,
                        )
                        .map((e) => [e.tagName, e.className, e.textContent.slice(0,30), e.scrollWidth - e.clientWidth]);
                    return [
                        document.querySelector("h1").innerText,
                        document.body.scrollHeight,
                        document.documentElement.scrollWidth - innerWidth,
                        ...wide.slice(0, 4),
                    ];
                });
                console.log(study, name, width, ...stats);
                const file = name + "-" + width + ".png";
                const target =
                    (name.startsWith("extra") || study === "index" || width === 1920 || width === 360
                        ? ".review/" + study + "-"
                        : dir + "/") + file;
                const png = await page.screenshot({ fullPage: true, path: target, scale: "css" });
                if (today || study === "index")
                    await sharp(png)
                        .extract({ left: 0, top: 0, width, height: Math.min(stats[1], width > 600 ? 960 : 844) })
                        .png()
                        .toFile(".review/top-" + study + "-" + file);
            }
            await page.close();
        }
    }
} finally {
    await browser.close();
}
