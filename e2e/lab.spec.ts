import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

const SECTIONS = ["Solana mainnet", "Perp markets", "Multi-chain", "Send SOL on devnet"];

test("renders every section without errors", async ({ page, consoleErrors }) => {
  await page.goto("?lang=en");
  await expect(page.locator("h1")).toHaveText("Phantom Lab");
  for (const name of SECTIONS) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(consoleErrors).toEqual([]);
});

for (const lang of ["en", "es"]) {
  test(`has no axe violations (WCAG 2.2 AA, ${lang})`, async ({ page }) => {
    await page.goto(`?lang=${lang}`);
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}

test("does not scroll horizontally", async ({ page }) => {
  await page.goto("");
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("language toggle switches content, lang and title, and remembers the choice", async ({ page }) => {
  await page.goto("?lang=en");
  await page.getByRole("button", { name: "Español" }).click();
  await expect(page.locator("h1")).toHaveText("Laboratorio Phantom");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page).toHaveTitle(/wallet Phantom/);
  await page.goto("");
  await expect(page.locator("h1")).toHaveText("Laboratorio Phantom");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("h1")).toHaveText("Phantom Lab");
});

test("theme toggle switches between light and dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("?lang=en");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Use light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("skip link moves focus to the main content", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard flow");
  await page.goto("?lang=en");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("price chart is keyboard operable", async ({ page }) => {
  // Serve deterministic market data instead of the live API.
  await page.route("https://api.hyperliquid.xyz/info", async (route) => {
    const body = JSON.parse(route.request().postData() ?? "{}");
    const universe = ["BTC", "ETH", "SOL", "HYPE", "BNB"].map((name) => ({ name, szDecimals: 0, maxLeverage: 10 }));
    const json =
      body.type === "candleSnapshot"
        ? Array.from({ length: 96 }, (_, i) => ({ t: 1_700_000_000_000 + i * 900_000, c: String(100 + i) }))
        : [{ universe }, universe.map(() => ({ markPx: "195", prevDayPx: "190", funding: "0.0000125", openInterest: "10", dayNtlVlm: "1000" }))];
    await route.fulfill({ json });
  });
  await page.goto("?lang=en");
  const chart = page.getByRole("group", { name: /SOL mark price/ });
  await chart.focus();
  await page.keyboard.press("Home");
  await expect(page.locator('[aria-live="polite"]', { hasText: "$100.00" })).toHaveCount(1);
  await page.keyboard.press("End");
  await expect(page.locator('[aria-live="polite"]', { hasText: "$195.00" })).toHaveCount(1);
});
