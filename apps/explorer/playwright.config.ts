import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4191";

export default defineConfig({
  testDir: "./browser",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 2 : 4,
  reporter: "list",
  use: {
    baseURL,
    viewport: { width: 1440, height: 800 },
    locale: "en-US",
    reducedMotion: "reduce",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --strictPort --port 4191",
    url: baseURL,
  },
});
