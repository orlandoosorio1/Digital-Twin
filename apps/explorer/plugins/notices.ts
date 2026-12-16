import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

export const licenseFile = "third-party-licenses.txt";

/** Vite collects licenses from bundled modules. Also carry the project's
 * notice, the fonts' own credits and the terms for the generated artwork. */
export function distributionNotices(): Plugin {
  return {
    name: "distribution-notices",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const licenses = bundle[licenseFile];
        if (licenses?.type !== "asset") {
          throw new Error("Missing bundled dependency notices.");
        }
        const bundled = Buffer.from(licenses.source).toString("utf8");
        const root = this.environment.config.root;
        const installed = (name: string) =>
          readFileSync(join(root, "node_modules", name, "LICENSE"), "utf8").trim();
        const license = (name: string) => {
          const text = installed(name);
          return bundled.includes(text) ? "See the bundled notices below." : text;
        };
        const notices = [
          "# Osorio Explorer",
          readFileSync(join(root, "../../LICENSE"), "utf8").trim(),
          "## Fonts",
          "Archivo 2.001\nCopyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)",
          license("@fontsource-variable/archivo"),
          // The Fontsource license header differs from the WOFF2 name table.
          "Source Serif 4, version 4.004\n" +
            "© 2014 - 2021 Adobe Systems Incorporated (http://www.adobe.com/), with Reserved Font Name ‘Source’.\n" +
            "All Rights Reserved. Source is a trademark of Adobe in the United States and/or other countries.\n" +
            "https://github.com/adobe-fonts/source-serif/blob/4.004R/LICENSE.md",
          "Fontsource package notice",
          license("@fontsource-variable/source-serif-4"),
          "## Illustrated portraits",
          "Generated with DiceBear Avataaars by Pablo Stanley.\nhttps://www.dicebear.com/styles/avataaars/",
          installed("@dicebear/avataaars"),
          bundled,
        ];
        // A text/plain response without a charset otherwise loses names such as Körner.
        licenses.source = "\uFEFF" + notices.join("\n\n");
      },
    },
  };
}
