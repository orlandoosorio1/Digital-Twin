import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createServer, type Plugin, type ResolvedConfig } from "vite";

const ROOT = '<div id="root"></div>';

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Writes every page with a fixed address as its own HTML file, rendered by the app itself (src/prerender.tsx): the
 * page reads before the script arrives, and without it, and link previews and search engines see its content and
 * title. The browser then adopts the HTML in place (main.tsx).
 *
 * Files follow the address: /people/EMP-000006 is people/EMP-000006.html, which Vercel serves at that address with
 * `cleanUrls` (vercel.json). The page shell the build made is kept as app.html, for addresses with no file: unknown
 * ones, which the app answers with Not found.
 *
 * Rendering runs through a Vite server in the same configuration, so the CSV data and the avatar folder resolve as
 * they do in the app.
 */
export function prerenderPlugin(entry: string): Plugin {
  let config: ResolvedConfig;
  let accessFile: string | undefined;
  return {
    name: "prerender-pages",
    apply: (_, env) => env.command === "build" || env.isPreview === true,
    configResolved(resolved) {
      config = resolved;
    },
    // `vite preview` serves people/EMP-000006.html at /people/EMP-000006 as Vercel does, but falls back to index.html,
    // the overview, for unknown addresses. Answer those with the shell instead, as vercel.json does.
    configurePreviewServer(server) {
      const outDir = resolve(config.root, config.build.outDir);
      server.middlewares.use((req, _res, next) => {
        const path = decodeURIComponent((req.url ?? "/").split("?")[0]!).replace(/\/+$/, "") || "/";
        const candidates = [path, `${path}.html`, join(path, "index.html")];
        if (!candidates.some((candidate) => existsSync(join(outDir, candidate)) && candidate !== "/")) {
          req.url = "/app.html";
        }
        next();
      });
    },
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        if (Object.keys(chunk.modules).some((id) => id.endsWith("/system_access.csv?raw"))) {
          if (chunk.isEntry) throw new Error("System access must be a separate chunk.");
          accessFile = chunk.fileName;
        }
      }
    },
    async closeBundle() {
      if (this.environment.name !== "client") return;
      const outDir = resolve(config.root, config.build.outDir);
      if (!accessFile) throw new Error("Missing system access chunk.");
      const shell = readFileSync(join(outDir, "index.html"), "utf8");
      if (!shell.includes(ROOT)) throw new Error(`index.html has no ${ROOT} to render pages into.`);
      writeFileSync(join(outDir, "app.html"), shell);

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
        for (const route of routes) {
          const { html, title } = app.render(route);
          const preload = app.needsAccounts(route)
            ? `    <link rel="modulepreload" crossorigin href="${config.base}${accessFile}" />\n`
            : "";
          const page = shell
            .replace("  </head>", preload + "  </head>")
            .replace(ROOT, `<div id="root" data-route="${route}">${html}</div>`)
            .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
          const file = join(outDir, route === "/" ? "index.html" : `${route.slice(1)}.html`);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, page);
        }
        this.info(`rendered ${routes.length} pages`);
      } finally {
        await server.close();
      }
    },
  };
}
