import { test, expect, type Page } from "@playwright/test";
import { mockApi, baseDashboard, TASK_ID, PROJECT, INPUT_PATH, type Call } from "./mock-api";

const APP = "http://localhost:5173";

/** Runs one mocked task from the Coding Agent page so the checkpoint card shows its id. */
async function runMockedTask(page: Page) {
  await page.goto(`${APP}/#/agent`);
  const project = page.locator("select").first();
  await project.selectOption(PROJECT);
  await page.locator("textarea").first().fill("Add a helper module");
  await page.getByRole("button", { name: "Run task" }).click();
  await expect(page.locator(".event-stream")).toContainText("Done.");
}

function findCall(calls: Call[], method: string, path: string): Call | undefined {
  return calls.find((c) => c.method === method && c.path === path);
}

test.describe("Undo dialog", () => {
  test("checkbox sends remove_new_files on confirm", async ({ page }) => {
    const calls = await mockApi(page);
    await runMockedTask(page);

    await page.getByRole("button", { name: `Undo: task ${TASK_ID}` }).click();
    const dialog = page.getByRole("dialog", { name: "Undo task changes" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Undo changes" }).click();

    await expect.poll(() => findCall(calls, "POST", `/coding-agent/undo/${TASK_ID}`)).toBeTruthy();
    const sent = findCall(calls, "POST", `/coding-agent/undo/${TASK_ID}`)!;
    expect(sent.body).toMatchObject({ remove_new_files: true });
  });
});

test.describe("Settings", () => {
  test("422 from the save shows under the skip field", async ({ page }) => {
    // 50 passes the client-side range (1 to 100), so the PUT is sent and the mocked server rejects it.
    await mockApi(page);
    await page.route("**/api/v1/settings", (r) => {
      if (r.request().method() !== "PUT") return r.fallback();
      return r.fulfill({
        status: 422,
        contentType: "application/json",
        body: JSON.stringify({ detail: "agent.checkpoint_skip_mb: Server rejected this value" }),
      });
    });
    await page.goto(`${APP}/#/settings`);
    const skip = page.locator("#skip");
    await expect(skip).toBeVisible();
    await skip.fill("50");
    await page.getByRole("button", { name: "Save changes" }).click();

    const err = page.locator("#skip-err");
    await expect(err).toBeVisible();
    await expect(err).toContainText("Server rejected this value");
    await expect(page.getByText("Some values were rejected")).toBeVisible();
  });

  test("Unrestricted opens the confirm dialog and the PUT carries confirm_unrestricted", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto(`${APP}/#/settings`);
    const seg = page.getByRole("group", { name: "Default autonomy" });
    await seg.getByRole("button", { name: "Unrestricted" }).click();

    const dialog = page.getByRole("dialog", { name: "Make Unrestricted the default?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Make Unrestricted default" }).click();
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect.poll(() => findCall(calls, "PUT", "/settings")).toBeTruthy();
    const put = findCall(calls, "PUT", "/settings")!;
    expect(put.body.confirm_unrestricted).toBe(true);
    expect(put.body.agent.default_autonomy).toBe("unrestricted");
  });

  test("save bar count goes up and down, and Discard resets it", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/settings`);
    const bar = page.getByRole("region", { name: "Save changes" });
    await expect(bar).toContainText("No unsaved changes");

    await page.locator("#turns").fill("30");
    await expect(bar).toContainText("1 unsaved change");
    await page.locator("#cap").fill("60");
    await expect(bar).toContainText("2 unsaved changes");

    await bar.getByRole("button", { name: "Discard" }).click();
    await expect(bar).toContainText("No unsaved changes");
    await expect(page.locator("#turns")).toHaveValue("20");
  });

  test("Accounts never renders a key", async ({ page }) => {
    await mockApi(page);
    await page.goto(`${APP}/#/settings`);
    const section = page.locator("section", { has: page.locator("#sec-accounts") });
    await expect(section).toBeVisible();
    await expect(section.locator("input")).toHaveCount(0);
    const text = (await section.innerText()) ?? "";
    expect(text).not.toMatch(/sk-[A-Za-z0-9_-]{8,}/);
    expect(text).not.toMatch(/(api[_ -]?key|token|secret)\s*[:=]\s*\S+/i);
  });
});

test.describe("Dashboard states", () => {
  test("no bridge data shows the run-claude-pro hint", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.claude_pro = { ...d.claude_pro, available: false, updated_at: null, five_hour: null, seven_day: null };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.getByText("No data yet: run claude-pro once.")).toBeVisible();
  });

  test("stale Pro data shows the six-hour note", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.claude_pro = { ...d.claude_pro, stale: true };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.getByText("Last update is more than 6 hours old")).toBeVisible();
  });

  test("gateway offline shows the Offline pill", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.freellmapi = { ...d.freellmapi, online: false, latency_ms: null };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.locator(".ws-pill.err", { hasText: "Offline" })).toBeVisible();
    await expect(page.getByText("Gateway offline.")).toBeVisible();
  });

  test("Ollama down shows the Jarvis note", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.jarvis = { error: "ConnectionError" };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.getByText("Ollama not running or unreachable")).toBeVisible();
  });

  test("a part shaped {error} shows its own note and the page still renders", async ({ page }) => {
    await mockApi(page);
    await page.route("**/api/v1/dashboard**", (r) => {
      const d = baseDashboard();
      d.pc = { error: "OSError" };
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(d) });
    });
    await page.goto(`${APP}/#/dashboard`);
    await expect(page.getByText("Could not read system metrics")).toBeVisible();
    await expect(page.locator(".ws-card-head").first()).toBeVisible();
  });
});

test.describe("Attach flow", () => {
  test("one small file becomes a chip and its returned path is sent with the task", async ({ page }) => {
    const calls = await mockApi(page);
    await page.goto(`${APP}/#/agent`);
    await page.locator("select").first().selectOption(PROJECT);

    await page.locator("input[type=file]").setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("small note\n"),
    });
    const chip = page.locator("div", { hasText: /^notes\.txt/ }).last();
    await expect(chip).toContainText("notes.txt");
    await expect(chip).toContainText("2.0 KB");

    await page.locator("textarea").first().fill("Summarise the note");
    await page.getByRole("button", { name: "Run task" }).click();

    await expect.poll(() => findCall(calls, "POST", "/coding-agent/task")).toBeTruthy();
    const sent = findCall(calls, "POST", "/coding-agent/task")!;
    expect(sent.body.attachments).toEqual([INPUT_PATH]);
  });
});

test.describe("Run console and approval", () => {
  test("a mocked run fills the event stream and the status pill", async ({ page }) => {
    await mockApi(page);
    await runMockedTask(page);
    await expect(page.locator(".event-stream")).toContainText("Done.");
    const pill = page.locator("span.pill").first();
    await expect(pill).toBeVisible();
    await expect(pill).toContainText(/complete/i);
  });

  test("an approval request opens the modal and Allow posts the decision", async ({ page }) => {
    const calls = await mockApi(page);
    await page.route("**/api/v1/coding-agent/stream/**", (r) => {
      const body = [
        { type: "task_started", task_id: TASK_ID, turn: 0 },
        {
          type: "approval_request",
          task_id: TASK_ID,
          tool_use_id: "tu-1",
          tool_name: "Bash",
          command: "npm test",
          description: "Run the test suite",
          turn: 1,
        },
      ].map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
      r.fulfill({ status: 200, contentType: "text/event-stream", body });
    });

    await runMockedTask_noWait(page);
    // ApprovalModal is a plain .modal-overlay > .modal (no role="dialog").
    const modal = page.locator(".modal");
    await expect(modal).toContainText("Approval required: Bash");
    await expect(modal).toContainText("npm test");
    await modal.getByRole("button", { name: "Allow" }).click();

    await expect.poll(() => findCall(calls, "POST", "/coding-agent/approve")).toBeTruthy();
    const sent = findCall(calls, "POST", "/coding-agent/approve")!;
    expect(sent.body).toMatchObject({ task_id: TASK_ID, tool_use_id: "tu-1", decision: "allow" });
  });
});

/** Like runMockedTask but without waiting for the console text (used when the stream ends in an approval). */
async function runMockedTask_noWait(page: Page) {
  await page.goto(`${APP}/#/agent`);
  await page.locator("select").first().selectOption(PROJECT);
  await page.locator("textarea").first().fill("Run the tests");
  await page.getByRole("button", { name: "Run task" }).click();
}
