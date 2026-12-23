/*
 * Retakes the README pictures: `npx playwright test -c scripts/screenshots.config.ts`.
 * Same throwaway server and database as the browser tests.
 */
import { test, type Page } from "@playwright/test";
import { signIn, type Who } from "../tests/e2e/helpers";

const shot = async (page: Page, path: string, name: string) => {
  await page.goto(path);
  await page.waitForTimeout(3000); // let entrances, counters and the sign-in thread finish
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
};

const wide: [Who, "light" | "dark", string, string][] = [
  ["Student", "light", "/", "02-board"],
  ["Student", "light", "/attendance", "03-attendance-student"],
  ["Student", "light", "/results", "04-results-student"],
  ["Student", "light", "/team", "06-team-finder"],
  ["Faculty", "light", "/attendance", "07-register-faculty"],
  ["Academic office", "light", "/attendance", "08-attendance-office"],
  ["Student", "dark", "/events", "09-events-dark"],
  ["Student", "dark", "/lost-found", "10-lost-found-dark"],
];

test("sign-in", async ({ page }) => shot(page, "/login", "01-sign-in"));

for (const [who, theme, path, name] of wide) {
  test(name, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await signIn(page, who);
    await shot(page, path, name);
  });
}

test("checkout", async ({ page }) => {
  await signIn(page, "Student");
  await page.goto("/fees");
  await page.getByRole("article").filter({ hasText: "Tuition" }).getByRole("button", { name: "Pay now" }).click();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "docs/screenshots/05-checkout.png" });
});

test("phone", async ({ page }) => {
  await signIn(page, "Student");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "/", "11-phone-board");
  await shot(page, "/attendance", "12-phone-attendance");
  // For looking over, not for the README.
  for (const p of ["notifications", "account", "fees", "results", "lost-found", "more"]) {
    await page.goto(`/${p}`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `test-results/look/phone-${p}.png` });
  }
});

test("extra pages", async ({ page }) => {
  await signIn(page, "Academic office");
  await page.goto("/people");
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: /^Place in a section/ }).first().click();
  await page.screenshot({ path: "test-results/look/people.png" });
  await page.goto("/nope");
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/look/404.png" });
});
