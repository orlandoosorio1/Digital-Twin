// Deliberately serve from a subfolder. A missing file gets a real 404.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
const prefix = "/review/osorio/";
createServer((req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const file = resolve("dist", path.slice(prefix.length) || "index.html");
  try {
    if (!path.startsWith(prefix) || !file.startsWith(resolve("dist") + sep) || !statSync(file).isFile())
      throw Error();
    res.writeHead(200, { "Content-Type": types[extname(file)] });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(5182, "127.0.0.1", () => console.log("http://127.0.0.1:5182" + prefix));
