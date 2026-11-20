// Playwright config for the claude-gui UI tests. Assumes the backend runs on
// 127.0.0.1:8000 and Vite on localhost:5173 (see README). Mocked specs do not
// need the backend; dom-check.spec.ts does.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "frontend/playwright",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
