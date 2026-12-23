import { expect, type Page } from "@playwright/test";

export type Who = "Student" | "Faculty" | "Academic office";

/** Signs in with one of the demo buttons and waits for the board. */
export async function signIn(page: Page, who: Who) {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(`^${who}`) }).click();
  await expect(page.getByRole("heading", { level: 1, name: "The Board" })).toBeVisible();
}

export async function signOut(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await page.waitForURL(/\/login/);
}

export async function signOutAndIn(page: Page, who: Who) {
  await signOut(page);
  await signIn(page, who);
}
