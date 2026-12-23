import base from "../playwright.config";

export default {
  ...base,
  testDir: ".",
  testMatch: "screenshots.ts",
  outputDir: "../test-results/screenshots",
  globalSetup: "../tests/e2e/setup.ts",
  // The config lives a folder down; the server still starts from the project root.
  webServer: { ...base.webServer, cwd: ".." },
};
