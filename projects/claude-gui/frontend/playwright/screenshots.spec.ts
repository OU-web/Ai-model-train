import { test, expect } from "@playwright/test";
import * as path from "path";
import * as fs from "fs";

const screensDir = path.join(__dirname, "..", "docs", "screens");

test.beforeAll(() => {
  if (!fs.existsSync(screensDir)) {
    fs.mkdirSync(screensDir, { recursive: true });
  }
});

test("screenshots at 1440, 2560, 390", async ({ page }) => {
  await page.goto("http://localhost:5173");
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);

  // 1440 desktop
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: path.join(screensDir, "dashboard-1440.png") });

  // 2560 desktop
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.screenshot({ path: path.join(screensDir, "dashboard-2560.png") });

  // 390 mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(screensDir, "dashboard-390.png") });

  // Coding Agent view at 1440
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".ws-nav a[href='#/agent']").click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(screensDir, "coding-agent-1440.png") });

  // Jarvis view at 1440
  await page.locator(".ws-nav a[href='#/jarvis']").click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screensDir, "jarvis-1440.png") });

  // Projects view at 1440
  await page.locator(".ws-nav a[href='#/dashboard']").click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screensDir, "projects-1440.png") });

  // Settings view at 1440
  await page.locator(".ws-nav a[href='#/settings']").click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(screensDir, "settings-1440.png") });

  // The old "Open in agent" button lived in the legacy Projects.tsx (not routed any more).
  // Navigation now goes through the shell nav, so the flow is: go to the agent route.
  await page.goto("http://localhost:5173");
  await page.waitForLoadState("networkidle");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".ws-nav a[href='#/agent']").click();
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL(/#\/agent$/);

  // Verify project select has at least one option (excluding placeholder)
  const optionCount = await page.locator("select").first().evaluate(els => {
    return Array.from(els.options).filter((opt: any) => opt.value.trim() !== "").length;
  });
  expect(optionCount).toBeGreaterThanOrEqual(1);

  // Verify we're actually on the Coding Agent tab
  const activeNav = await page.locator(`.ws-nav a[aria-current="page"]`).first().getAttribute("href");
  expect(activeNav).toContain("agent");

  // Verify files exist
  for (const f of [
    "dashboard-1440.png", "dashboard-2560.png", "dashboard-390.png",
    "coding-agent-1440.png", "jarvis-1440.png", "projects-1440.png", "settings-1440.png",
  ]) {
    expect(fs.existsSync(path.join(screensDir, f))).toBe(true);
  }
});