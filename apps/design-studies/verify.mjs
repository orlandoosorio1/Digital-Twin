import { chromium } from "playwright-core";
import { readdirSync, existsSync, readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import sharp from "sharp";
const base = process.env.BASE || "http://127.0.0.1:5182/review/osorio/";
const browser = await chromium.launch({ channel: process.env.BROWSER || "chrome" });
const files = readdirSync("dist").filter((p) => p.endsWith(".html"));
const errors = [];
try {
  const page = await browser.newPage();
  page.on("request", (r) => {
    if (!r.url().startsWith(base) && r.url().startsWith("http")) errors.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  for (const file of files) {
    const html = readFileSync("dist/" + file, "utf8");
    assert.match(html, /<h1>[^<]+<\/h1>/);
    for (const [, link] of html.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
      if (!existsSync("dist/" + link) || link.startsWith("/")) errors.push([file, link]);
    }
    await page.goto(base + file);
    await page.evaluate(() => document.fonts.ready);
    if (file.startsWith("inventory")) continue;
    for (const width of [1440, 390, 360, 768, 1024, 1200, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const problems = await page.evaluate(async () => {
        await document.fonts.ready;
        const problems = [];
        if (document.documentElement.scrollWidth > innerWidth) problems.push("side scroll");
        for (const el of document.querySelectorAll("button,select,header a,nav a,.button")) {
          const box = el.getBoundingClientRect();
          if (box.height && box.height < 43.99) problems.push("small " + el.textContent);
        }
        for (const el of document.querySelectorAll(
          "h1,.node,.cellLabel,.key li,.mix,.title,.facts,.teamText,.figures dt,.controls,.mast .frame,.tree,.key,.team,.lineKey,.narrowLabels,.directoryHead",
        )) {
          if (el.scrollWidth > el.clientWidth + 2)
            problems.push("overflow " + el.className + " " + el.textContent.slice(0, 20));
        }
        const h = document.querySelector("h1");
        const words = [...h.innerText.matchAll(/\S+/g)];
        const lines = new Map();
        if (h.firstChild.nodeType === 3)
          for (const m of words) {
            const range = new Range();
            range.setStart(h.firstChild, m.index);
            range.setEnd(h.firstChild, m.index + m[0].length);
            const top = range.getBoundingClientRect().y;
            if (!lines.has(top)) lines.set(top, []);
            lines.get(top).push(m[0]);
          }
        if ([...lines.values()].some((line) => line[0] === "—")) problems.push("leading dash");
        const labels = [...document.querySelectorAll(".orbit text")].map((el) => el.getBoundingClientRect());
        if (
          labels.some((a, i) =>
            labels
              .slice(i + 1)
              .some(
                (b) =>
                  Math.max(a.left, b.left) < Math.min(a.right, b.right) &&
                  Math.max(a.top, b.top) < Math.min(a.bottom, b.bottom),
              ),
          )
        )
          problems.push("overlap");
        return problems;
      });
      if (problems.length) errors.push([file, width, problems]);
    }
    if (file.endsWith("-people.html")) {
      const count = () => page.locator(".directory tbody tr").count();
      assert.equal(await count(), 25);
      await page.getByRole("button", { name: "See more" }).click();
      assert.equal(await count(), 50);
      await page.locator("tbody tr:focus").waitFor();
      const select = page.locator("select");
      await select.nth(0).selectOption({ index: 1 });
      assert.equal(await count(), 15);
      await select.nth(1).selectOption({ index: 2 });
      assert.ok((await count()) < 15);
      await page.getByText("Clear filters").click();
      await select.nth(2).selectOption({ label: "Left this quarter" });
      assert.equal(await page.locator(".directoryHead p").textContent(), "35 people");
      await page.setViewportSize({ width: 390, height: 844 });
      const menu = page.getByRole("button", { name: "Menu" });
      await menu.click();
      assert.ok(await page.locator("header nav").isVisible());
      await page.keyboard.press("Escape");
      assert.equal(await menu.getAttribute("aria-expanded"), "false");
    }
    if (file === "index.html") {
      await page.getByText("390 px", { exact: true }).click();
      await page.getByText("Full length", { exact: true }).click();
      assert.equal(await page.locator('.full img[src$="-390.png"]').count(), 27);
    }
  }
  const shots = readdirSync("screenshots", { recursive: true }).filter((f) => f.endsWith(".png"));
  assert.equal(shots.length, 54);
  for (const file of shots) {
    const { width, height } = await sharp("screenshots/" + file).metadata();
    assert.ok(file.endsWith("-" + width + ".png") && height > 800);
  }
  console.log(files.length + " static pages, " + shots.length + " captures. Issues:", JSON.stringify(errors));
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
