import { defineConfig } from "@playwright/test";

/*
 * Runs against a production build with its own throwaway database, so tests never touch
 * ./data. Build first: `npm run build && npm run test:e2e`.
 */
// Two runs can go side by side with their own port, and so their own database:
//   E2E_PORT=3211 npx playwright test accessibility
const PORT = Number(process.env.E2E_PORT ?? 3210);

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: `test-results/e2e-${PORT}`,
  globalSetup: "./tests/e2e/setup.ts",
  // Every test shares one campus, so they run one at a time.
  workers: 1,
  // Generous, because a cold page on a busy laptop or a small CI machine is slow, not broken.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Playwright's own Chromium by default; PW_CHANNEL=chrome or msedge uses an installed browser.
    channel: process.env.PW_CHANNEL,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    env: { DATA_DIR: `.test-data/${PORT}`, DEMO_DAILY_RESET: "off" },
    // Never attach to whatever else is on the port: it might be using real data.
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
