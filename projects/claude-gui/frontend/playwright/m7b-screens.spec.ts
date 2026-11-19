import { test, expect, type Page } from "@playwright/test";
import * as path from "path";
import * as fs from "fs";
import { mockApi, TASK_ID } from "./mock-api";

const APP = "http://localhost:5173";
const outDir = path.join(__dirname, "..", "docs", "screens");

const sizes = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
];

test.beforeAll(() => {
  fs.mkdirSync(outDir, { recursive: true });
});

async function shot(page: Page, file: string) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, file), fullPage: false });
}

for (const s of sizes) {
  test.describe(`screens at ${s.name}`, () => {
    test.use({ viewport: { width: s.width, height: s.height } });

    test("dashboard", async ({ page }) => {
      await mockApi(page);
      await page.goto(`${APP}/#/dashboard`);
      await expect(page.locator(".ws-card-head").first()).toBeVisible();
      await shot(page, `dashboard-${s.name}.png`);
    });

    test("agent with a finished mocked run", async ({ page }) => {
      await mockApi(page);
      await page.goto(`${APP}/#/agent`);
      await page.locator("select").first().selectOption("demo");
      await page.locator("textarea").first().fill("Add a helper module");
      await page.getByRole("button", { name: "Run task" }).click();
      await expect(page.locator(".event-stream")).toContainText("Done.");
      await expect(page.getByRole("button", { name: `Undo: task ${TASK_ID}` })).toBeVisible();
      await shot(page, `agent-${s.name}.png`);
    });

    test("jarvis", async ({ page }) => {
      await mockApi(page);
      await page.goto(`${APP}/#/jarvis`);
      await page.waitForTimeout(300);
      await shot(page, `jarvis-${s.name}.png`);
    });

    test("settings scrolled with unsaved changes and the sticky save bar", async ({ page }) => {
      await mockApi(page);
      await page.goto(`${APP}/#/settings`);
      await page.locator("#turns").fill("30");
      await page.locator("#cap").fill("60");
      const bar = page.getByRole("region", { name: "Save changes" });
      await expect(bar).toContainText("2 unsaved changes");
      await page.locator("#sec-accounts").scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 400));
      await expect(bar).toBeInViewport();
      await shot(page, `settings-unsaved-${s.name}.png`);
    });
  });
}
