import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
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
                .replace(
                    "<title>Osorio studies</title>",
                    () => "<title>" + title.replaceAll("&", "&amp;") + "</title>",
                )
                .replace('<div id="root"></div>', () => '<div id="root">' + html + "</div>"),
        );
    }
} finally {
    await server.close();
}
