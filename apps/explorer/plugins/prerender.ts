import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createServer, type Plugin, type ResolvedConfig } from "vite";
import { pageAssets } from "./pageAssets.ts";
import { previewFiles } from "./preview.ts";
import { checkArrivalScript } from "./headers.ts";
import { discoveryFiles, pageHead } from "./discovery.ts";

const ROOT = '<div id="root"></div>';

/**
 * Writes every page with a fixed address as its own HTML file, rendered by the app itself (src/prerender.tsx): the
 * page reads before the script arrives, and without it, and link previews and search engines see its content and
 * title. The browser then adopts the HTML in place (main.tsx).
 *
 * Files follow the address: /people/EMP-000006 is people/EMP-000006.html, which Vercel serves at that address with
 * `cleanUrls` (vercel.json). Unmatched requests get a readable 404 document.
 *
 * Rendering runs through a Vite server in the same configuration, so the CSV data and the avatar folder resolve as
 * they do in the app.
 */
export function prerenderPlugin(entry: string, origin: string): Plugin {
  let config: ResolvedConfig;
  let assets: ReturnType<typeof pageAssets>;
  return {
    name: "prerender-pages",
    apply: (_, env) => env.command === "build" || env.isPreview === true,
    configResolved(resolved) {
      config = resolved;
    },
    configurePreviewServer(server) {
      server.middlewares.use(previewFiles(resolve(config.root, config.build.outDir)));
    },
    // Measure final code, after the bundler writes its dynamic preload helpers.
    writeBundle(_, bundle) {
      assets = pageAssets(bundle);
    },
    async closeBundle() {
      if (this.environment.name !== "client") return;
      const outDir = resolve(config.root, config.build.outDir);
      const shell = readFileSync(join(outDir, "index.html"), "utf8");
      checkArrivalScript(shell);
      if (!shell.includes(ROOT)) throw new Error(`index.html has no ${ROOT} to render pages into.`);

      const server = await createServer({
        configFile: config.configFile,
        root: config.root,
        logLevel: "warn",
        appType: "custom",
        server: { middlewareMode: true, hmr: false, ws: false },
        optimizeDeps: { noDiscovery: true, include: [] },
      });
      try {
        const app = (await server.ssrLoadModule(entry)) as typeof import("../src/prerender.tsx");
        const routes = app.routes();
        const indexed: string[] = [];
        // The library has a fixed document. A direct run also needs accounts.
        const home = assets("Overview", false);
        const run = assets("Simulations", true);
        this.info(`script bytes (raw/gzip) · Overview ${home.raw}/${home.gzip} · active run ${run.raw}/${run.gzip}`);
        for (const route of routes) {
          const { html, title } = app.render(route);
          const match = app.matchedPage(route);
          if (!match) throw new Error(`No view for ${route}.`);
          const files = assets(match.file, match.accounts);
          const preload = files.preloads
            .map((file) => `    <link rel="modulepreload" crossorigin href="${config.base}${file}" />\n`)
            .join("");
          const info = app.metadata(route);
          if (info.indexable) indexed.push(route);
          const page = pageHead(shell, origin, route, { title, ...info })
            .replace("  </head>", preload + "  </head>")
            .replace(ROOT, () => `<div id="root" data-route="${route}">${html}</div>`);
          const file = join(outDir, route === "/" ? "index.html" : `${route.slice(1)}.html`);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, page);
        }
        // This same document serves many addresses. No data-route, so a
        // working client can render the more specific missing record view.
        const missing = app.render("/404");
        const failure = pageHead(shell, origin, null, {
          title: missing.title,
          description: "There is no page at this address. Return to the Osorio overview or search the explorer.",
          indexable: false,
        }).replace(ROOT, () => `<div id="root">${missing.html}</div>`);
        writeFileSync(join(outDir, "404.html"), failure);
        const { robots, sitemap } = discoveryFiles(origin, indexed);
        writeFileSync(join(outDir, "robots.txt"), robots);
        if (sitemap) writeFileSync(join(outDir, "sitemap.xml"), sitemap);
        this.info(`rendered ${routes.length} pages and a 404`);
      } finally {
        await server.close();
      }
    },
  };
}
