import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("typing a headline keeps the cursor in the headline", async ({ page }) => {
  await signIn(page, "Student");
  await page.getByRole("button", { name: "Pin a notice" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Pin a notice" });
  await dialog.getByLabel("Headline").click();
  // Real key presses, not fill(): the bug this guards against moved focus after each one.
  await page.keyboard.type("Chess club");
  await expect(dialog.getByLabel("Headline")).toHaveValue("Chess club");
  await expect(dialog.getByLabel("What's the notice?")).toHaveValue("");
});
