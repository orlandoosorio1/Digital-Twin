import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { avatarsPlugin } from "./plugins/avatars.ts";
import { blindBoundary } from "./plugins/blindBoundary.ts";
import { prerenderPlugin } from "./plugins/prerender.ts";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const snapshot = fileURLToPath(new URL("../../data/2026-12-31-r2", import.meta.url));

/**
 * The site's public address, used for the link-preview image that LinkedIn and other sites show.
 * SITE_URL wins when set; on Vercel it defaults to the project's production domain (its custom domain once one is
 * added, otherwise its vercel.app address). Local builds have neither, so the preview image falls back to a
 * site-relative path, which is all a local build needs.
 */
function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return vercel ? `https://${vercel}` : "";
}

/** Fills %SITE_URL% in index.html, before Vite's own %ENV% replacement would flag it as an unknown variable. */
function siteUrlInHtml(): Plugin {
  return {
    name: "site-url-in-html",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replaceAll("%SITE_URL%", siteUrl()),
    },
  };
}

export default defineConfig({
  // Absolute asset paths: with clean URLs, a page such as /people/EMP-000006 must still load /assets/... from the root.
  base: "/",
  plugins: [
    react(),
    siteUrlInHtml(),
    blindBoundary(repositoryRoot),
    avatarsPlugin(`${snapshot}/employees.csv`),
    prerenderPlugin("/src/prerender.tsx"),
  ],
  build: {
    // The bundled release 2 CSVs contribute about 611 KB of raw text before compression.
    chunkSizeWarningLimit: 1200,
  },
  resolve: {
    alias: { "@snapshot": snapshot },
  },
  server: {
    // The published CSVs live outside the app folder; they are read in place rather than copied.
    fs: { allow: [repositoryRoot] },
  },
  test: {
    environment: "node",
    include: ["src/test/**/*.test.{ts,tsx}"],
  },
});
