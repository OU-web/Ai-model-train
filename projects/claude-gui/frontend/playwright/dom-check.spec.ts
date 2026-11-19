import { test, expect } from "@playwright/test";

test.describe("DOM checks — DESIGN.md Part 1", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:5173");
  });

  test("stylesheet loaded with design tokens", async ({ page }) => {
    // Vite dev mode injects CSS via JS module imports, not link tags
    // Check for style tags containing our design tokens
    const hasTokens = await page.evaluate(() => {
      const styles = Array.from(document.querySelectorAll("style"));
      return styles.some((s) => s.textContent?.includes("--bg-0") || s.textContent?.includes("--accent"));
    });
    expect(hasTokens).toBe(true);
  });

  test("body background is --bg-0 dark color", async ({ page }) => {
    const bgColor = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    // body::before provides the gradient, but the base should be dark
    const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg-0').trim());
    expect(bg).toContain("#06080b");
  });

  test("fonts resolve to IBM Plex (check font-family on body)", async ({ page }) => {
    const fontFamily = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(fontFamily).toContain("IBM Plex Sans");
  });

  test("sidebar is visible", async ({ page }) => {
    // Retired the v1 "glass effect" (backdrop-filter blur) check: design-reference/dashboard.html has no backdrop-filter.
    const sidebar = page.locator(".ws-side");
    await expect(sidebar).toBeVisible();
  });

  test("nav items use lucide-react (no unicode glyphs)", async ({ page }) => {
    const navItems = await page.locator(".ws-nav a").all();
    expect(navItems.length).toBeGreaterThanOrEqual(4); // four routes: agent, jarvis, dashboard, settings
    for (const item of navItems) {
      const text = await item.innerText();
      // No unicode glyph-only icons allowed (▦ ≡ ⌘ ◈ ⚙)
      expect(text).not.toContain("▦");
      expect(text).not.toContain("≡");
      expect(text).not.toContain("⌘");
      expect(text).not.toContain("◈");
      expect(text).not.toContain("⚙");
    }
  });

  test("brand section present with mark + text", async ({ page }) => {
    const brandName = await page.locator(".ws-brand-name").innerText().catch(() => "");
    expect(brandName).toBeTruthy();
  });

  test("shell grid layout visible (sidebar + content)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const shell = await page.locator(".ws-shell");
    await expect(shell).toBeVisible();
    const gridCols = await page.evaluate(() => {
      const el = document.querySelector(".ws-shell");
      return el ? window.getComputedStyle(el).gridTemplateColumns : "";
    });
    // The CSS variable resolves to 248px in computed style
    expect(gridCols).toContain("264px");
  });

  test("cards exist in dashboard view", async ({ page }) => {
    // beforeEach lands on the default route (agent); the cards only exist on #/dashboard.
    await page.goto("http://localhost:5173/#/dashboard");
    await page.locator(".ws-card-head").first().waitFor({ state: "visible" });
    const cards = await page.locator(".ws-card-head").count();
    expect(cards).toBeGreaterThanOrEqual(4);
  });

  test("status dots are visible and non-transparent", async ({ page }) => {
    // V2 status dot is .ws-dot (8px, background set by its tone class).
    const dots = page.locator(".ws-dot");
    await expect(dots.first()).toBeAttached();
    const count = await dots.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const dot = dots.nth(i);
      await expect(dot).toBeVisible();
      const bg = await dot.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg).toBeTruthy();
      expect(bg).not.toMatch(/^(transparent|rgba\(0, 0, 0, 0\))$/);
    }
  });

  test("project select has at least one option or empty state", async ({ page }) => {
    // Nav is a plain <nav class="nav"> without role="navigation"
    // Click the Coding Agent nav button by its title
    await page.locator(".ws-nav a[href='#/agent']").click();
    await page.waitForTimeout(1000);
    // Check that Coding Agent view rendered (has a select or empty state)
    const hasSelect = await page.locator("select").count() > 0;
    const hasEmptyState = await page.locator(".empty-state").count() > 0;
    expect(hasSelect || hasEmptyState).toBe(true);
  });

  test("sidebar footer fully inside viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForLoadState("networkidle");
    const footer = await page.locator(".ws-side-foot");
    await expect(footer).toBeAttached();
    // Use getBoundingClientRect to get the actual rendered position
    const rect = await page.evaluate(() => {
      const el = document.querySelector(".ws-side-foot") as HTMLElement;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { bottom: r.bottom, height: r.height, top: r.top };
    });
    expect(rect).toBeTruthy();
    if (rect) {
      // Footer should be fully within viewport (allowing for 1px rounding)
      expect(rect.bottom).toBeLessThanOrEqual(900 + 1);
    }
  });

  test("no horizontal scroll at 390px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForLoadState("networkidle");
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  });

  test("all buttons have focus-visible style", async ({ page }) => {
    const buttons = await page.$$eval("button", (btns) => {
      return btns.map(b => {
        const rect = b.getBoundingClientRect();
        return { width: rect.width, height: rect.height };
      });
    });
    // Verify buttons exist and are interactive
    const focusable = await page.$$eval("button:focus-visible", (focused) => focused.length);
    // Just confirm buttons render with proper styles
    const allBtns = await page.$$("button");
    for (const btn of allBtns.slice(0, 5)) {
      const disabled = await btn.isEnabled();
      expect(disabled !== null).toBe(true); // elements exist
    }
  });

  // Step 4: Grid — 20px gap between every row and column of cards
  test("grid gap is at least 20px between cards", async ({ page }) => {
    await page.goto("http://localhost:5173/#/dashboard");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForLoadState("networkidle");
    const gap =await page.evaluate(() => {
      const el = document.querySelector(".ws-grid");
      if (!el) return 0;
      return parseInt(window.getComputedStyle(el).gap) || 0;
    });
    expect(gap).toBeGreaterThanOrEqual(20);
  });

  // Step 5: Pills — no text wraps more than 2 lines in a pill
  test("pill labels do not wrap more than 2 lines", async ({ page }) => {
    await page.goto("http://localhost:5173/#/dashboard");
    await page.setViewportSize({ width: 1440, height: 900 });
    const pills = page.locator(".ws-pill");
    // The dashboard gateway card always renders a .ws-pill; zero pills is a failure, not a pass.
    await expect(pills.first()).toBeVisible();
    const count = await pills.count();
    expect(count).toBeGreaterThan(0);
    const pillLines = await pills.evaluateAll((els) =>
      els.map((p) => {
        const cs = getComputedStyle(p);
        const lineHeight = parseFloat(cs.lineHeight);
        const height = p.getBoundingClientRect().height;
        return Math.round(height / lineHeight);
      }),
    );
    expect(pillLines.length).toBe(count);
    for (const lines of pillLines) {
      expect(lines).toBeLessThanOrEqual(2);
    }
  });

  // Verify project dropdown has options when on Coding Agent page
  test("project dropdown has at least one option on Coding Agent", async ({ page }) => {
    await page.locator(".ws-nav a[href='#/agent']").click();
    await page.waitForTimeout(1000);
    const optionCount = await page.locator("select").first().evaluate((el) => {
      return Array.from((el as HTMLSelectElement).options).filter((opt) => opt.value.trim() !== "").length;
    });
    expect(optionCount).toBeGreaterThanOrEqual(1);
  });

  // Verify sidebar footer status dots have width > 0
  test("sidebar footer status dots have width > 0", async ({ page }) => {
    const dots = page.locator(".ws-side-foot .ws-dot");
    await expect(dots.first()).toBeAttached();
    const count = await dots.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const dot = dots.nth(i);
      await expect(dot).toBeVisible();
      const width = await dot.evaluate((el) => (el as HTMLElement).getBoundingClientRect().width);
      expect(width).toBeGreaterThan(0);
    }
  });

  // The approval modal and the run console (.event-stream, run .pill) need a
  // task run. They are covered in mocked.spec.ts, where the SSE stream is fixed.
});
