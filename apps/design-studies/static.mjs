import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
cpSync("screenshots", "dist/screenshots", { recursive: true });
const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
for (const name of Object.keys(dependencies).filter((name) => name.startsWith("@fontsource/"))) {
  cpSync("node_modules/" + name + "/LICENSE", "dist/licenses/" + name.split("/")[1] + ".txt");
}
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
try {
  const { render } = await server.ssrLoadModule("/src/render.tsx");
  const shell = readFileSync("dist/index.html", "utf8");
  for (const { path, title, html } of render()) {
    writeFileSync(
      "dist/" + path + ".html",
      shell
        .replace("<title>Osorio studies</title>", () => "<title>" + title.replaceAll("&", "&amp;") + "</title>")
        .replace('<div id="root"></div>', () => '<div id="root">' + html + "</div>"),
    );
  }
} finally {
  await server.close();
}
