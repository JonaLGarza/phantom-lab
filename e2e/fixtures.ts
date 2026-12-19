import { test as base, expect } from "@playwright/test";

/** Blocks third-party requests (RPCs, market APIs) so tests are fast and deterministic. */
export const test = base.extend<{ consoleErrors: string[] }>({
  page: async ({ page }, provide) => {
    await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    await provide(page);
  },
  consoleErrors: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      // Aborted third-party requests are expected here; anything else is a real error.
      if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|fetch/i.test(m.text())) errors.push(m.text());
    });
    await provide(errors);
  },
});
export { expect };
