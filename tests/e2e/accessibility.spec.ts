import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn, type Who } from "./helpers";

/* The main pages, for each role, in both themes, against WCAG 2.1 A and AA. */
// Students have the most pages, so theirs are split in two to keep each test short.
const pages: [name: string, who: Who, paths: string[]][] = [
  ["Student campus", "Student", ["/", "/events", "/team", "/lost-found", "/chats", "/notifications"]],
  ["Student academics", "Student", ["/attendance", "/results", "/fees", "/account", "/more"]],
  ["Faculty", "Faculty", ["/attendance", "/results"]],
  ["Academic office", "Academic office", ["/attendance", "/results", "/fees", "/people"]],
];

async function check(page: Page, path: string) {
  await page.goto(path);
  await page.locator("h1").first().waitFor();
  // Items further down appear when scrolled to, and axe skips what it cannot see.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
  // Entrances fade in; contrast only means something once they have finished.
  await page.waitForTimeout(900);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${path} ${v.id}: ${n.target.join(" ")} ${n.failureSummary?.split("\n")[1]?.trim()}`));
}

for (const theme of ["light", "dark"] as const) {
  test(`sign-in pages, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    expect([...(await check(page, "/login")), ...(await check(page, "/signup"))]).toEqual([]);
  });
  for (const [name, who, paths] of pages) {
    test(`${name} pages, ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await signIn(page, who);
      const found: string[] = [];
      for (const path of paths) found.push(...(await check(page, path)));
      expect(found).toEqual([]);
    });
  }
}
