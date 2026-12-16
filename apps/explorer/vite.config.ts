import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { avatarsPlugin } from "./plugins/avatars.ts";
import { blindBoundary } from "./plugins/blindBoundary.ts";
import { siteOrigin } from "./plugins/discovery.ts";
import { distributionNotices, licenseFile } from "./plugins/notices.ts";
import { prerenderPlugin } from "./plugins/prerender.ts";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const snapshot = fileURLToPath(new URL("../../data/2026-12-31-r2", import.meta.url));

const origin = siteOrigin(process.env.SITE_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL);

export default defineConfig({
  // Absolute asset paths: with clean URLs, a page such as /people/EMP-000006 must still load /assets/... from the root.
  base: "/",
  plugins: [
    react(),
    blindBoundary(repositoryRoot),
    avatarsPlugin(`${snapshot}/employees.csv`),
    prerenderPlugin("/src/prerender.tsx", origin),
    distributionNotices(),
  ],
  build: {
    license: { fileName: licenseFile },
    // The static renderer checks every page's combined script sizes.
    chunkSizeWarningLimit: 650,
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
