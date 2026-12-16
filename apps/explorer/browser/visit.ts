import { expect, test, type Page } from "@playwright/test";

/** Save the parser's main element before a module script can hydrate or replace it. */
export async function observe(page: Page, seen = true, baseURL = test.info().project.use.baseURL) {
  // Firefox can preload a script while page.url() is still about:blank.
  // Compare even the first request with the server we chose for this test.
  if (!baseURL) throw new Error("Missing browser test origin.");
  const origin = new URL(baseURL).origin;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()} ${error.message}`));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol !== "data:" && url.origin !== origin) {
      errors.push(`External request: ${url.href}`);
    }
  });
  await page.addInitScript((remember) => {
    // Treat even report-only violations during ordinary visits as browser
    // errors, including fonts and portraits loaded after navigation.
    document.addEventListener("securitypolicyviolation", (event) => {
      throw new Error(`Policy violation: ${event.effectiveDirective} ${event.blockedURI}`);
    });
    if (remember) localStorage.setItem("osorio.welcome.seen", "1");
    const observer = new MutationObserver(() => {
      const main = document.querySelector("#root[data-route] main");
      if (!main) return;
      Object.assign(window, { originalMain: main });
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  }, seen);
  return errors;
}

/** Hold a real transfer open so a test can inspect what remains usable. */
export async function pauseRequests(page: Page, pattern: RegExp) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const requests: string[] = [];
  await page.route(pattern, async (route) => {
    requests.push(route.request().url());
    await gate;
    await route.continue();
  });
  return { release, requests };
}

export async function visit(page: Page, path: string, adopted = true) {
  const response = await page.goto(path, { waitUntil: "domcontentloaded" });
  expect(response?.status(), path).toBe(200);
  await page.locator(".primary-nav[data-marked]").waitFor({ state: "attached" });
  const result = await page.evaluate(() => {
    const main = document.querySelector("main");
    const original = (window as Window & { originalMain?: Element }).originalMain;
    return { adopted: original === main, heading: main?.querySelector("h1")?.textContent };
  });
  expect(result.heading, path).toBeTruthy();
  expect(result.adopted, path).toBe(adopted);
}
