import { defineConfig, devices } from "@playwright/test";

/** End-to-end tests against the production build, served like GitHub Pages. Run `yarn build` first. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4174/phantom-lab/",
    trace: "retain-on-failure",
    // Optional: reuse an already-installed Chromium instead of Playwright's pinned download.
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "node scripts/serve-dist.mjs dist 4174",
    url: "http://localhost:4174/phantom-lab/",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
