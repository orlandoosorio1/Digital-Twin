const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const web = createRequire(path.resolve(__dirname, "../../apps/web/package.json"));
const { defineConfig } = web("@playwright/test");

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: "*.spec.cjs",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: "list",
  outputDir: path.join(os.tmpdir(), "enterprise-twin-browser-results"),
  use: {
    baseURL: process.env.RENEWAL_WEB_URL || "http://127.0.0.1:3000",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    browserName: "chromium",
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
});
