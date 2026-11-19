// Visual + DOM check for the M7b frontend.
// Usage (dev server on 5173 and backend on 8000 must be running):
//   node scripts/visual-check.mjs
// Writes PNGs to frontend/docs/screens/ and prints a JSON report.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const { chromium } = require("@playwright/test");

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const outDir = path.join(root, "frontend", "docs", "screens");
fs.mkdirSync(outDir, { recursive: true });

const BASE = process.env.APP_URL || "http://localhost:5173";
const PAGES = ["agent", "jarvis", "dashboard", "settings"];
const WIDTHS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const browser = await chromium.launch();
const report = [];

for (const vp of WIDTHS) {
  for (const page of PAGES) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const tab = await ctx.newPage();
    const consoleErrors = [];
    tab.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
    tab.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message}`));

    await tab.goto(`${BASE}/#/${page}`, { waitUntil: "networkidle" });
    await tab.waitForTimeout(800);

    const metrics = await tab.evaluate(() => {
      const doc = document.documentElement;
      const overflowX = doc.scrollWidth - doc.clientWidth;
      // Icon-only buttons: no visible text and no aria-label / title.
      const unlabeled = [...document.querySelectorAll("button")]
        .filter((b) => !b.textContent?.trim() && !b.getAttribute("aria-label") && !b.getAttribute("title"))
        .map((b) => b.outerHTML.slice(0, 120));
      const fontsOk = {
        sans: document.fonts.check('16px "IBM Plex Sans"'),
        mono: document.fonts.check('16px "IBM Plex Mono"'),
      };
      return { overflowX, unlabeled, fontsOk };
    });

    const file = path.join(outDir, `${page}-${vp.name}.png`);
    await tab.screenshot({ path: file, fullPage: true });

    report.push({
      page,
      width: vp.width,
      horizontalOverflowPx: metrics.overflowX,
      unlabeledIconButtons: metrics.unlabeled.length,
      unlabeledSamples: metrics.unlabeled.slice(0, 3),
      fonts: metrics.fontsOk,
      consoleErrors,
      screenshot: path.relative(root, file),
    });
    await ctx.close();
  }
}

await browser.close();
console.log(JSON.stringify(report, null, 2));
