import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

test("a new student is placed in a section, then changes their password", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Full name").fill("Tara Joshi");
  await page.getByLabel("College email").fill("tara.joshi@campus.ac.in");
  await page.getByLabel("Password").fill("first-password");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByRole("heading", { level: 1, name: "The Board" })).toBeVisible();
  await page.goto("/account");
  await expect(page.getByText("Not assigned yet")).toBeVisible();
  await signOut(page);

  await signIn(page, "Academic office");
  await page.goto("/people");
  const waiting = page.getByRole("listitem").filter({ hasText: "Tara Joshi" });
  await waiting.getByRole("button", { name: /^Place in a section/ }).click();
  await expect(waiting.getByText("they signed up as CSE · 1st yr")).toBeVisible();
  await expect(waiting.getByLabel("Roll number")).toHaveValue("22B81A0513");
  await waiting.getByLabel("Roll number").fill("22B81A0501");
  await waiting.getByRole("button", { name: "Add to section" }).click();
  await expect(waiting.getByRole("alert")).toContainText("already taken");
  await waiting.getByLabel("Roll number").fill("22B81A0513");
  await waiting.getByRole("button", { name: "Add to section" }).click();
  await expect(page.getByRole("row", { name: /22B81A0513 Tara Joshi CSE-3A/ })).toBeVisible();
  await signOut(page);

  const enter = async (password: string) => {
    await page.goto("/login");
    await page.getByLabel("College email").fill("tara.joshi@campus.ac.in");
    await page.getByLabel("Password").fill(password);
    await page.locator('button[type="submit"]').filter({ hasText: /^Sign in/ }).click();
  };
  await enter("first-password");
  await expect(page.getByRole("heading", { level: 1, name: "The Board" })).toBeVisible();
  await page.goto("/account");
  await expect(page.getByText("22B81A0513")).toBeVisible();
  await page.getByLabel("Current password").fill("wrong-password");
  await page.getByLabel("New password").fill("second-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await page.getByLabel("Current password").fill("first-password");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
  await signOut(page);

  await enter("first-password");
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await enter("second-password");
  await expect(page.getByRole("heading", { level: 1, name: "The Board" })).toBeVisible();
});

test("pages are closed to the wrong people", async ({ page, request }) => {
  await page.goto("/fees");
  await expect(page).toHaveURL(/\/login/);
  expect((await request.get("/api/pulse", { maxRedirects: 0 })).ok()).toBe(false);

  await signIn(page, "Student");
  await page.goto("/people");
  await expect(page.getByRole("heading", { level: 1, name: "People" })).toHaveCount(0);
  await page.goto("/account");
  await expect(page.getByText("shared demo account")).toBeVisible();
  await expect(page.getByLabel("Current password")).toHaveCount(0);
});

test("an unknown address says so", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Nothing pinned here.")).toBeVisible();
});
