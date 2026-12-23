/** The office account resets the campus, so every run starts from the same seed. */
import { chromium, type FullConfig } from "@playwright/test";

export default async function setup(config: FullConfig) {
  const { baseURL } = config.projects[0].use;
  const browser = await chromium.launch({
    channel: process.env.PW_CHANNEL,
  });
  const page = await browser.newPage({ baseURL });
  await page.goto("/login");
  await page.getByRole("button", { name: /^Academic office/ }).click();
  await page.waitForURL(`${baseURL}/`);
  await page.getByRole("button", { name: "Reset demo data" }).click();
  await page.getByRole("button", { name: "Reset everything" }).click();
  await page.waitForURL(/reset=1/);
  await browser.close();
}
