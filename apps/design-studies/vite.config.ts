import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { avatarsPlugin } from "../explorer/plugins/avatars.ts";
const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const snapshot = path("../../data/2026-12-31-r2");
export default defineConfig({
  base: "./",
  plugins: [react(), avatarsPlugin(snapshot + "/employees.csv")],
  resolve: { alias: { "@snapshot": snapshot, "@explorer": path("../explorer/src") } },
  server: { port: 5181, fs: { allow: [path("../..")] } },
  // Separate the published raw snapshot from the application.
  build: {
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: "snapshot", test: /2026-12-31-r2/ }] } } },
    chunkSizeWarningLimit: 900,
  },
  test: { environment: "node" },
});
