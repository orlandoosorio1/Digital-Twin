import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { normalizePath, type Connect } from "vite";
import { applyHeaders } from "./headers.ts";

/** Serve only exact output names. A directory like /people has a sibling
 * people.html and must never fall through to Vite's index.html fallback. */
export function previewFiles(directory: string): Connect.NextHandleFunction {
  const files = new Set(readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => "/" + normalizePath(relative(directory, join(entry.parentPath, entry.name)))));
  const missing = readFileSync(join(directory, "404.html"));

  return (request, response, next) => {
    const url = request.url ?? "/";
    const [raw = "/"] = url.split("?", 1);
    const query = url.slice(raw.length);
    applyHeaders(response, raw);
    let path: string;
    try {
      path = decodeURIComponent(raw);
    } catch {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("Bad request");
      return;
    }
    if (!path.startsWith("/") || /[\\\u0000-\u001f]|\/\//.test(path) || /\/\.{1,2}(\/|$)/.test(path)) {
      response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("Bad request");
      return;
    }

    // Vercel cleans /section/index.html, .html and trailing slashes before
    // looking up a file, even when the final address will return a 404.
    const canonical = path.replace(/\/$/, "").replace(/\.html$/, "").replace(/\/index$/, "") || "/";
    if (canonical !== path) {
      response.writeHead(308, { Location: canonical.split("/").map(encodeURIComponent).join("/") + query }).end();
      return;
    }

    const page = path === "/" ? "/index.html" : path + ".html";
    if (files.has(page) && page !== "/404.html") {
      request.url = page + query;
      next();
    } else if (files.has(path)) {
      next();
    } else if (/^\/(assets|avatars)\//.test(path) || /\.[^/]+$/.test(path)) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    } else {
      response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(missing);
    }
  };
}
