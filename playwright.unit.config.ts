import { defineConfig } from "@playwright/test";

/* Plain functions and the in-memory database: no browser, no server. */
export default defineConfig({
  testDir: "tests/unit",
  outputDir: "test-results/unit",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
});
