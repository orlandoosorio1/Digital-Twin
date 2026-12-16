import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("every fixed file has escaped page-specific metadata and the right index policy", async ({ request }) => {
  const home = readFileSync("dist/index.html", "utf8");
  const origin = home.match(/rel="canonical" href="([^"]+)\/"/)?.[1] ?? "";
  const descriptions = new Set<string>();
  const indexed: string[] = [];
  let people = 0;
  for (const file of readdirSync("dist", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".html")) continue;
    const path = file === "index.html" ? "/" : "/" + file.slice(0, -5).replaceAll("\\", "/");
    const html = readFileSync("dist/" + file, "utf8").split("</head>")[0]!;
    const description = html.match(/name="description" content="([^"]+)"/)?.[1];
    expect(description, path).toBeTruthy();
    expect(html, path).toContain(`property="og:description" content="${description}"`);
    expect(html, path).toContain(`property="og:image" content="${origin}/og-image.png"`);
    expect(html, path).toMatch(/property="og:image"[^>]+>\s*<meta property="og:image:type"/);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    expect(title, path).toBeTruthy();
    const preview = html.match(/property="og:title" content="([^"]+)"/)?.[1];
    if (path === "/") expect(preview).toContain("digital twin");
    else expect(preview, path).toBe(title);
    expect(html.match(/property="og:title"/g), path).toHaveLength(1);
    const employee = path.startsWith("/people/");
    if (employee) people++;
    const omit = employee || path === "/search" || path === "/404";
    expect(html.includes('name="robots" content="noindex"'), path).toBe(omit);
    if (!omit) indexed.push(origin + path);
    if (path !== "/404") descriptions.add(description!);
    if (origin && path !== "/404") {
      expect(html, path).toContain(`rel="canonical" href="${origin}${path}"`);
      expect(html, path).toContain(`property="og:url" content="${origin}${path}"`);
    } else {
      expect(html, path).not.toMatch(/rel="canonical"|property="og:url"/);
    }
  }
  expect(people).toBe(1035);
  expect(descriptions.size).toBe(1135);
  expect(indexed).toHaveLength(99);

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).not.toContain("Disallow:");
  const sitemap = await request.get("/sitemap.xml");
  if (origin) {
    expect(await robots.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()["content-type"]).toMatch(/xml/);
    const urls = Array.from((await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
    expect(urls.sort()).toEqual(indexed.sort());
  } else {
    expect(await robots.text()).not.toContain("Sitemap:");
    expect(sitemap.status()).toBe(404);
  }
});
