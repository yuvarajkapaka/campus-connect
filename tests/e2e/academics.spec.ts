import { expect, test } from "@playwright/test";
import { signIn, signOutAndIn } from "./helpers";

test("the student is short in exactly one subject", async ({ page }) => {
  await signIn(page, "Student");
  await page.goto("/attendance");
  await expect(page.getByText(/in a row/).first()).toBeVisible();
  await expect(page.locator("main")).toContainText("Theory of Computation");
});

test("paying a fee gives a receipt nobody else can open", async ({ page }) => {
  await signIn(page, "Student");
  await page.goto("/fees");
  const fine = page.getByRole("article").filter({ hasText: "Library fine" });
  await fine.getByRole("button", { name: "Pay now" }).click();
  const dialog = page.getByRole("dialog", { name: /^Pay Library fine/ });
  await dialog.getByRole("button", { name: "Pay ₹120" }).click();
  await dialog.getByRole("link", { name: "View receipt" }).click();
  await expect(page.getByText("One hundred twenty rupees only")).toBeVisible();
  const receipt = page.url();

  await signOutAndIn(page, "Faculty");
  await page.goto(receipt);
  await expect(page.getByText("One hundred twenty rupees only")).toHaveCount(0);
});

test("faculty can mark a register and find it saved", async ({ page }) => {
  await signIn(page, "Faculty");
  await page.goto("/attendance");
  const register = page.getByRole("region", { name: "Register" });
  // A period with no class in the timetable, so the test works on any weekday.
  await register.getByLabel("Period").selectOption("7");
  await expect(register.getByText("not marked yet")).toBeVisible();
  await register.getByRole("button", { name: /Vikram Singh.*Present/ }).click();
  await register.getByRole("button", { name: "Save register" }).click();
  await expect(register.getByRole("button", { name: "Update register" })).toBeVisible();
  await page.reload();
  await register.getByLabel("Period").selectOption("7");
  await expect(register.getByRole("button", { name: /Vikram Singh.*Absent/ })).toBeVisible();
});

test("publishing results shows the marksheet and tells the students", async ({ page }) => {
  await signIn(page, "Academic office");
  await page.goto("/results");
  await page.getByTitle(/Demo only/).click();
  const publish = page.getByRole("button", { name: /^Publish/ }).first();
  await expect(publish).toBeEnabled();
  await publish.click();
  const dialog = page.getByRole("dialog", { name: "Publish semester 5 results" });
  await dialog.getByRole("button", { name: /^(Yes, p|P)ublish/ }).click();
  await expect(dialog).toBeHidden();

  await signOutAndIn(page, "Student");
  await page.goto("/notifications");
  await page.getByRole("link", { name: /semester 5/i }).first().click();
  await expect(page.getByRole("button", { name: /Sem 5 · SGPA/ })).toBeVisible();
});
