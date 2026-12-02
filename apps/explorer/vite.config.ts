import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const repositoryRoot = fileURLToPath(new URL("../..", import.meta.url));
const snapshot = fileURLToPath(new URL("../../data/2026-12-31-r2", import.meta.url));

export default defineConfig({
  // Relative asset paths let the same build run from any folder, including a GitHub Pages project site.
  base: "./",
  plugins: [react()],
  build: {
    // The release 2 CSVs are bundled into the app (about 600 KB of text, 190 KB gzipped with the code),
    // so the single chunk is larger than Vite's 500 KB default by design.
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
  },
});
