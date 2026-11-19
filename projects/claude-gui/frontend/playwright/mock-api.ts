// Shared page.route mock for the /api/v1 backend. Used by mocked.spec.ts and screens.spec.ts.
// Base routes are registered first; a test that needs a specific response registers its own
// page.route after mockApi(), which takes precedence. Unmatched requests get a 404 with detail.
import type { Page, Route } from "@playwright/test";

export const TASK_ID = "t-mock-0001";
export const PROJECT = "demo";
export const INPUT_PATH = "projects/demo/inputs/notes.txt";

export interface Call {
  method: string;
  path: string;
  body: any;
  query: string;
}

const nowS = () => Date.now() / 1000;

const win = (used: number) => ({
  state: "ok" as const,
  used_pct: used,
  resets_at: nowS() + 3600,
  reset_in_s: 3600,
  severity: "ok",
});

export const baseSettings = {
  gateway_url: "http://127.0.0.1:3000",
  agent: {
    model: "sonnet",
    default_autonomy: "ask",
    max_turns: 20,
    daily_run_cap: 50,
    checkpoint_skip_mb: 20,
  },
  jarvis: {
    model: "qwen2.5",
    context_length: 8192,
    keep_alive_min: 5,
    free_vram_for_resolve: false,
  },
  usage: {
    pro_price_inr: null,
    calling_budget_inr: 500,
    warn_pct: 80,
    history_days: 30,
  },
};

export const baseSettingsStatus = {
  pro: { profile: "pro", status: "ok", authMethod: "claude.ai", reason: null, exit_code: 0, blocked: false },
  free: { profile: "free", status: "ok", authMethod: "api", reason: null, exit_code: 0, blocked: false },
  bridge: { installed: true, updated_at: nowS() - 600 },
  ollama_models: ["qwen2.5"],
  ollama_error: null,
};

export const baseStatus = {
  backend: "ok",
  coding_agent: { provider: "claude", model: "sonnet", available: true, error: null, active_tasks: 0 },
  jarvis: { available: true, model: "qwen2.5", error: null },
  system: {
    cpu_percent: 12,
    memory_total_mb: 32000,
    memory_used_mb: 12000,
    memory_percent: 37.5,
    gpu_name: "Mock GPU",
    gpu_utilization_percent: 5,
    gpu_memory_total_mb: 8000,
    gpu_memory_used_mb: 2000,
    gpu_memory_percent: 25,
  },
};

export const baseOllama = {
  available: true,
  base_url: "http://127.0.0.1:11434",
  models: [{ name: "qwen2.5" }],
  error: null,
};

export function baseDashboard(): Record<string, any> {
  return {
    range: "today",
    generated_at: nowS(),
    claude_pro: {
      available: true,
      updated_at: nowS() - 600,
      stale: false,
      model: "claude-sonnet",
      five_hour: win(42),
      seven_day: win(18),
    },
    pro_sessions: { count: 2, est_api_value_usd: 1.2, lines_added: 10, lines_removed: 3, recent: [] },
    freellmapi: { url: "http://127.0.0.1:3000", online: true, latency_ms: 12, analytics: null },
    jarvis: { loaded_models: [], output_tokens_per_day: [] },
    pc: {
      cpu_percent: 10,
      memory_total_mb: 32000,
      memory_used_mb: 12000,
      memory_percent: 37,
      gpu_name: "Mock GPU",
      gpu_utilization_percent: 5,
      gpu_memory_total_mb: 8000,
      gpu_memory_used_mb: 2000,
      gpu_memory_percent: 25,
      ollama_vram_mb: 0,
      gpu_temperature_c: 50,
    },
    spend: {
      agent_output_tokens_per_day: [],
      pro_sessions_est_api_value_usd: 1.2,
      calling_budget_inr: 500,
      pro_price_inr: null,
    },
    recent_runs: [],
  };
}

export const baseUndoPreview = {
  task_id: TASK_ID,
  project: PROJECT,
  restore_files: ["src/app.py"],
  new_files: ["src/new_module.py"],
  can_move_new_files: true,
};

/** Server-Sent Events body: one `data: <json>` line per event. */
export function sse(events: object[]): string {
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}

export const defaultEvents = [
  { type: "task_started", task_id: TASK_ID, turn: 0 },
  { type: "assistant_text", content: "Done.", turn: 1 },
  { type: "task_completed", task_id: TASK_ID, turn: 1 },
];

function safeJson(text: string | null): any {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Installs the base /api/v1 mock. Returns the list every request is recorded into. */
export async function mockApi(page: Page): Promise<Call[]> {
  const calls: Call[] = [];
  const json = (r: Route, body: unknown, status = 200) =>
    r.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });

  await page.route("**/api/v1/**", async (r) => {
    const req = r.request();
    const u = new URL(req.url());
    const path = u.pathname.replace(/^\/api\/v1/, "");
    const m = req.method();
    const body = safeJson(req.postData());
    calls.push({ method: m, path, body, query: u.search });

    if (m === "GET" && path === "/session") return json(r, { api_token: "test" });
    if (m === "GET" && path === "/status") return json(r, baseStatus);
    if (m === "GET" && path === "/system") return json(r, baseStatus.system);
    if (m === "GET" && path === "/ollama/status") return json(r, baseOllama);
    if (m === "GET" && path === "/ollama/models")
      return json(r, { models: baseOllama.models, default_model: "qwen2.5", default_context: 8192 });
    if (m === "GET" && path === "/jarvis/models")
      return json(r, { models: baseOllama.models, default_model: "qwen2.5" });
    if (m === "GET" && path.startsWith("/jarvis/state/"))
      return json(r, { conversation_id: "c1", history: [], model: "qwen2.5", context_size: 8192, provider: "ollama" });
    if (m === "GET" && path === "/settings") return json(r, baseSettings);
    if (m === "PUT" && path === "/settings") {
      const { confirm_unrestricted: _ignored, ...saved } = body ?? {};
      return json(r, saved);
    }
    if (m === "GET" && path === "/settings/status") return json(r, baseSettingsStatus);
    if (m === "GET" && path === "/dashboard") return json(r, baseDashboard());
    if (m === "GET" && path === "/projects")
      return json(r, { projects: [{ name: PROJECT, type: "web", last_modified: "2026-11-18T10:00:00" }] });
    if (m === "POST" && path === "/coding-agent/task")
      return json(r, { task_id: TASK_ID, status: "running", output: "", error: null });
    if (m === "GET" && path.startsWith("/coding-agent/stream/"))
      return r.fulfill({ status: 200, contentType: "text/event-stream", body: sse(defaultEvents) });
    if (m === "POST" && path === "/coding-agent/approve") return json(r, { ok: true });
    if (m === "GET" && /^\/coding-agent\/undo\/[^/]+\/preview$/.test(path)) return json(r, baseUndoPreview);
    if (m === "POST" && /^\/coding-agent\/undo\/[^/]+$/.test(path))
      return json(r, {
        status: "restored",
        task_id: TASK_ID,
        checkpoint: "abcdef12",
        new_files_moved: body?.remove_new_files ? 1 : 0,
      });
    if (m === "POST" && path === "/coding-agent/upload")
      return json(r, { files: [{ name: "notes.txt", path: INPUT_PATH, size: 2048 }] });

    return json(r, { detail: `not mocked: ${m} ${path}` }, 404);
  });

  return calls;
}
