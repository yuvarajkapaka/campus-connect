import { expect, test } from "@playwright/test";
import { signIn, signOutAndIn } from "./helpers";

test("a notice can be pinned, edited, replied to and taken down", async ({ page }) => {
  await signIn(page, "Student");
  await page.getByRole("button", { name: "Pin a notice" }).first().click();
  let dialog = page.getByRole("dialog", { name: "Pin a notice" });
  await dialog.getByLabel("Headline").fill("Chess board going spare");
  await dialog.getByLabel("What's the notice?").fill("Two rooks missing. Free to a good home.");
  await dialog.getByRole("button", { name: "Pin it" }).click();
  await expect(dialog).toBeHidden();

  const slip = (title: string) => page.getByRole("article").filter({ hasText: title });
  await slip("Chess board going spare").getByRole("button", { name: "Edit" }).click();
  dialog = page.getByRole("dialog", { name: "Edit notice" });
  await expect(dialog.getByLabel("Headline")).toHaveValue("Chess board going spare");
  await dialog.getByLabel("Headline").fill("Chess board, now complete");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  await expect(slip("Chess board, now complete")).toContainText("edited");

  // Someone else replies, and the author hears about it.
  await signOutAndIn(page, "Faculty");
  const theirs = slip("Chess board, now complete");
  await expect(theirs.getByRole("button", { name: "Edit" })).toHaveCount(0);
  await expect(theirs.getByRole("button", { name: /Take down/ })).toHaveCount(0);
  await theirs.getByRole("button", { name: /repl(y|ies)$/ }).click();
  await theirs.getByLabel("Write a reply").fill("The staff room will take it.");
  await theirs.getByRole("button", { name: "Send reply" }).click();
  await expect(theirs.getByText("The staff room will take it.")).toBeVisible();

  await signOutAndIn(page, "Student");
  await page.getByRole("link", { name: /^Notifications, \d+ unread$/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Notifications" })).toBeVisible();
  await page.getByRole("link", { name: /Lakshmi Narayanan replied to/ }).click();

  // The link opens the notice with its replies showing.
  await expect(page).toHaveURL(/\?notice=/);
  await expect(slip("Chess board, now complete").getByText("The staff room will take it.")).toBeVisible();

  await slip("Chess board, now complete").getByRole("button", { name: "Take down: notice by Ananya Reddy" }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await expect(slip("Chess board, now complete")).toHaveCount(0);
});

test("reading notifications clears the count", async ({ page }) => {
  await signIn(page, "Student");
  await page.goto("/notifications");
  await expect(page.getByRole("link", { name: "Notifications", exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("paragraph").filter({ hasText: "all caught up" })).toBeVisible();
});

test("a lost item can carry a photo", async ({ page, browser, baseURL }) => {
  await signIn(page, "Student");
  await page.goto("/lost-found");
  await page.getByRole("button", { name: /Report/ }).first().click();
  const dialog = page.getByRole("dialog", { name: "Report an item" });
  await dialog.getByLabel("Describe it").fill("Marigold umbrella");
  await dialog.getByLabel(/^(Last seen|Found) near$/).fill("Canteen steps");
  const photo = await page.screenshot({ clip: { x: 0, y: 0, width: 900, height: 700 } });
  await dialog.locator('input[type="file"]').setInputFiles({ name: "umbrella.png", mimeType: "image/png", buffer: photo });
  await expect(dialog.getByRole("button", { name: /Remove/ })).toBeVisible();
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden();

  const img = page.getByRole("listitem").filter({ hasText: "Marigold umbrella" }).locator("img");
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(700);

  // Photos are for people on campus, not for anyone holding the address.
  const src = (await img.getAttribute("src"))!;
  expect((await page.request.get(src)).headers()["content-type"]).toBe("image/jpeg");
  const stranger = await browser.newContext({ baseURL });
  expect((await stranger.request.get(src, { maxRedirects: 0 })).ok()).toBe(false);
  await stranger.close();
});
