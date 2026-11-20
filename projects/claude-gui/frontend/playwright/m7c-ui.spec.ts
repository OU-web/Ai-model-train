// M7c UI checks: agent column widths, composer drop and paste, Dashboard states,
// and the read-only Integrations and Security sections. Runs against the Vite dev
// server; /api/v1 is mocked with mock-api.ts, so no backend is needed.
import { test, expect, type Page } from "@playwright/test";
import { mockApi, baseDashboard, PROJECT, type Call } from "./mock-api";

const APP = "http://localhost:5173";

function uploads(calls: Call[]) {
  return calls.filter((c) => c.method === "POST" && c.path === "/coding-agent/upload");
}

/** Dispatches a drop of one text file onto the New task composer. */
async function dropFile(page: Page, name: string) {
  await page.evaluate((fileName) => {
    const composer = document.querySelector('section[aria-label="New task"]');
    if (!composer) throw new Error("composer not found");
    const dt = new DataTransfer();
    dt.items.add(new File(["hello"], fileName, { type: "text/plain" }));
    composer.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, name);
}

/** Dispatches a paste of one file into the task textarea. */
async function pasteFile(page: Page, name: string) {
  await page.locator("#ca-task").evaluate((el, fileName) => {
    const dt = new DataTransfer();
    dt.items.add(new File(["hello"], fileName, { type: "text/plain" }));
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, name);
}

test.describe("Agent layout at 1440x900", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("sidebar is 264px and agent columns are flexible / 340px", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/agent`);
    await expect(page.locator(".ws-agent")).toBeVisible();

    const side = await page.locator(".ws-side").boundingBox();
    expect(side, "sidebar box").not.toBeNull();
    expect(side!.width).toBeGreaterThanOrEqual(262);
    expect(side!.width).toBeLessThanOrEqual(266);

    const cols = await page.locator(".ws-agent").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
    const parts = cols.split(" ").map((p) => parseFloat(p));
    expect(parts.length).toBe(2);
    expect(parts[1]).toBeGreaterThanOrEqual(338);
    expect(parts[1]).toBeLessThanOrEqual(342);

    const kids = page.locator(".ws-agent > *");
    const first = await kids.nth(0).boundingBox();
    const second = await kids.nth(1).boundingBox();
    expect(first && second).toBeTruthy();
    expect(first!.width).toBeGreaterThan(500); // flexible main column
    expect(second!.width).toBeGreaterThanOrEqual(338);
    expect(second!.width).toBeLessThanOrEqual(342);
  });
});

test.describe("Composer attachments", () => {
  test("dropping a file adds one chip after an upload", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto(`${APP}/#/agent`);
    await page.locator("#ca-project").selectOption(PROJECT);
    await dropFile(page, "notes.txt");
    await expect(page.locator(".ws-chip", { hasText: "notes.txt" })).toHaveCount(1);
    expect(uploads(calls).length).toBeGreaterThanOrEqual(1);
  });

  test("pasting a file adds one chip after an upload", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto(`${APP}/#/agent`);
    await page.locator("#ca-project").selectOption(PROJECT);
    await pasteFile(page, "notes.txt");
    await expect(page.locator(".ws-chip", { hasText: "notes.txt" })).toHaveCount(1);
    expect(uploads(calls).length).toBeGreaterThanOrEqual(1);
  });
});

test.describe("Dashboard states", () => {
  test("gateway pill shows Online when the gateway answers", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.locator(".ws-pill.ok", { hasText: "Online" }).first()).toBeVisible();
  });

  test("gateway pill shows Offline when the gateway is down", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.freellmapi = { ...d.freellmapi, online: false, latency_ms: null };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.locator(".ws-pill.err", { hasText: "Offline" }).first()).toBeVisible();
  });

  test("a failed load shows the error banner with Retry", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) =>
      r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ detail: "boom" }) }),
    );
    await page.goto(`${APP}/#/dashboard`);
    const banner = page.getByRole("alert").filter({ hasText: "Could not load the dashboard" });
    await expect(banner).toBeVisible();
    await expect(banner.getByRole("button", { name: "Retry" })).toBeVisible();
  });
});

test.describe("Settings read-only sections", () => {
  test("Integrations lists the planned rows", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/settings`);
    const section = page.locator("section:has(#sec-integrations)");
    await expect(section.locator("#sec-integrations")).toBeVisible();
    await expect(section.locator(".ws-disabled-row")).toHaveCount(3);
  });

  test("Security lists the enforced rules", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/settings`);
    const section = page.locator("section:has(#sec-security)");
    await expect(section.locator("#sec-security")).toBeVisible();
    await expect(section.locator("li")).toHaveCount(3);
  });
});
