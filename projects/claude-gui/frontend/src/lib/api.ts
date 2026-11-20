/** Thin HTTP client for the claude-gui backend.  Local-only. */
const BASE = "/api/v1";

// Every /api request must carry the startup token the backend publishes on the
// public /health endpoint.  We fetch it once and cache it; if the backend is
// down the health check fails and every call fails with a clear error.
let _tokenPromise: Promise<string | null> | null = null;

async function _fetchToken(): Promise<string | null> {
  try {
    // /session is the only place the token is issued; /health stays public
    // and returns status only.
    const resp = await fetch("/api/v1/session", { cache: "no-store" });
    if (!resp.ok) return null;
    const body = await resp.json();
    return typeof body.api_token === "string" ? body.api_token : null;
  } catch {
    return null;
  }
}

export function getToken(): Promise<string | null> {
  if (_tokenPromise === null) _tokenPromise = _fetchToken();
  return _tokenPromise;
}

/** Force a re-fetch of the token (useful after the backend restarts). */
export function refreshApiToken(): Promise<string | null> {
  _tokenPromise = _fetchToken();
  return _tokenPromise;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken();
  if (!token) throw new Error("Backend unavailable: could not retrieve API token");
  const isForm = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const { headers: extraHeaders, ...rest } = init ?? {};
  const resp = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: {
      // FormData sets its own multipart boundary, so no Content-Type there.
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      "X-API-TOKEN": token,
      ...((extraHeaders as Record<string, string>) || {}),
    },
  });
  if (!resp.ok) {
    let detail = resp.statusText;
    try {
      const body = await resp.json();
      detail = body?.detail || body?.error || JSON.stringify(body);
    } catch { /* ignore */ }
    throw new Error(detail);
  }
  if (resp.headers.get("content-type")?.includes("application/json")) {
    return resp.json() as Promise<T>;
  }
  return undefined as unknown as T;
}

export interface Health {
  status: string;
  service: string;
  jarvis: string;
}

export interface Status {
  backend: string;
  coding_agent: {
    provider: string;
    model: string | null;
    available: boolean;
    error: string | null;
    active_tasks: number;
  };
  jarvis: {
    available: boolean;
    model: string | null;
    error: string | null;
  };
  system: {
    cpu_percent: number | null;
    memory_total_mb: number | null;
    memory_used_mb: number | null;
    memory_percent: number | null;
    gpu_name: string | null;
    gpu_utilization_percent: number | null;
    gpu_memory_total_mb: number | null;
    gpu_memory_used_mb: number | null;
    gpu_memory_percent: number | null;
  };
}

export interface OllamaStatus {
  available: boolean;
  base_url: string;
  models: { name: string; size?: number; context_length?: number }[];
  error: string | null;
}

/** Mirrors backend/app/settings_store.py AppSettings. Keys are never stored here. */
export interface AppSettings {
  gateway_url: string;
  agent: {
    model: string;
    default_autonomy: "ask" | "auto" | "unrestricted";
    max_turns: number;
    daily_run_cap: number;
    checkpoint_skip_mb: number;
  };
  jarvis: {
    model: string;
    context_length: number;
    keep_alive_min: number;
    free_vram_for_resolve: boolean;
  };
  usage: {
    pro_price_inr: number | null;
    calling_budget_inr: number;
    warn_pct: number;
    history_days: number;
  };
}

export interface SettingsSaveRequest extends AppSettings {
  confirm_unrestricted: boolean;
}

export interface AccountProbe {
  profile: "pro" | "free" | null;
  status: string | null;
  authMethod: string | null;
  reason: "probe_failed" | "not_logged_in" | null;
  exit_code: number | null;
  blocked: boolean;
}

export interface SettingsStatus {
  pro: AccountProbe;
  free: AccountProbe;
  bridge: { installed: boolean; updated_at: number | null };
  ollama_models: string[];
  ollama_error: string | null;
}

/** A dashboard part is either its data or {error: "<ExceptionType>"}. */
export type Part<T> = T | { error: string };

export interface UsageDay { day: string; value: number }

/** Mirrors backend/app/usage/claude_status.py window_view. */
export interface WindowView {
  state: "ok" | "reset" | "unknown";
  used_pct: number | null;
  resets_at: number | null;
  reset_in_s: number | null;
  severity: string;
}

/** Mirrors claude_status.profile_view. */
export interface ProfileView {
  available: boolean;
  updated_at: number | null;
  stale: boolean;
  model: string | null;
  five_hour: WindowView;
  seven_day: WindowView;
}

/** Mirrors claude_status.sessions_view rows. */
export interface SessionRow {
  session_id: string;
  name: string;
  project: string;
  model: string;
  last_seen: number;
  duration_ms: number | null;
  lines_added: number | null;
  lines_removed: number | null;
  est_cost_usd: number | null;
}

export interface SessionsView {
  count: number;
  est_api_value_usd: number;
  lines_added: number;
  lines_removed: number;
  recent: SessionRow[];
}

/** Mirrors usage/system.py host metrics (SystemMetrics + host_extras). */
export interface PcView {
  cpu_percent: number | null;
  memory_total_mb: number | null;
  memory_used_mb: number | null;
  memory_percent: number | null;
  gpu_name: string | null;
  gpu_utilization_percent: number | null;
  gpu_memory_total_mb: number | null;
  gpu_memory_used_mb: number | null;
  gpu_memory_percent: number | null;
  ollama_vram_mb: number | null;
  gpu_temperature_c: number | null;
}

export interface DashboardResponse {
  range: "today" | "7d" | "30d";
  generated_at: number;
  claude_pro: Part<ProfileView>;
  pro_sessions: Part<SessionsView>;
  freellmapi: Part<{ url: string; online: boolean; latency_ms: number | null; analytics: unknown }>;
  jarvis: Part<{
    loaded_models: { name: string; size_vram_mb: number | null; expires_at: unknown }[];
    output_tokens_per_day: UsageDay[];
  }>;
  pc: Part<PcView>;
  spend: Part<{
    agent_output_tokens_per_day: UsageDay[];
    pro_sessions_est_api_value_usd: number | null;
    calling_budget_inr: number | null;
    pro_price_inr: number | null;
  }>;
  recent_runs: Part<AgentRunRow[]>;
}

export interface AgentRunRow {
  task_id: string;
  title: string | null;
  project: string | null;
  autonomy: string | null;
  started_at: number | null;
  ended_at: number | null;
  status: string | null;
  num_turns: number | null;
  output_tokens: number | null;
  denials: number | null;
  checkpoint_sha: string | null;
}

export interface UndoPreview {
  task_id: string;
  project: string;
  restore_files: string[];
  new_files: string[];
  can_move_new_files: boolean;
}

export interface UndoResult {
  status: "restored";
  task_id: string;
  checkpoint: string;
  new_files_moved: number;
}

export interface UploadedFile { name: string; path: string; size: number }

export interface CodingAgentTaskRequest {
  prompt: string;
  project?: string | null;
  max_turns: number;
  autonomy?: "ask" | "auto" | "unrestricted";
  confirm_unrestricted?: boolean;
  attachments?: string[];
}

export interface CodingAgentTaskResponse {
  task_id: string;
  status: "pending" | "running" | "completed" | "failed";
  output: string;
  error: string | null;
}

export interface Project {
  name: string;
  type: string;
  last_modified: string;
}

export interface TreeEntry { path: string; type: "file" | "dir"; size?: number }
export interface ProjectTree { project: string; entries: TreeEntry[]; truncated: boolean }
export interface ChangedFile { path: string; status: "modified" | "deleted" | "new"; added: number; removed: number }
export interface ProjectChanges { checkpoint: string | null; files: ChangedFile[] }
export interface FilePreview {
  path: string; size: number; binary: boolean; truncated: boolean; content: string | null;
}

export const api = {
  /** Fetch the workspace project list with token auth. */
  getProjects: () =>
    request<{ projects: Project[] }>("/projects"),
  projectTree: (name: string) =>
    request<ProjectTree>(`/projects/${encodeURIComponent(name)}/tree`),
  projectChanges: (name: string) =>
    request<ProjectChanges>(`/projects/${encodeURIComponent(name)}/changes`),
  projectFile: (name: string, path: string) =>
    request<FilePreview>(`/projects/${encodeURIComponent(name)}/file?path=${encodeURIComponent(path)}`),
  /** Stream coding agent events via SSE */
  streamTask: async (taskId: string, handlers: {
    onEvent: (ev: any) => void;
    onError: (err: Error) => void;
  }) => {
    const token = await getToken();
    if (!token) {
      handlers.onError(new Error("Backend unavailable: could not retrieve API token"));
      return;
    }
    const resp = await fetch(`${BASE}/coding-agent/stream/${taskId}`, {
      headers: {
        "X-API-TOKEN": token,
      },
    });
    if (!resp.ok || !resp.body) {
      const txt = await resp.text();
      handlers.onError(new Error(txt || `HTTP ${resp.status}`));
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue;
          if (!line.startsWith("data: ")) continue;
          try {
            const ev = JSON.parse(line.slice(6));
            handlers.onEvent(ev);
          } catch { /* ignore malformed */ }
        }
      }
    } catch (e) {
      handlers.onError(e as Error);
    }
  },
  health: () => request<Health>("/health"),
  status: () => request<Status>("/status"),
  system: () => request<Status["system"]>("/system"),
  ollamaStatus: () => request<OllamaStatus>("/ollama/status"),
  ollamaModels: () => request<{ models: OllamaStatus["models"]; default_model: string; default_context: number }>("/ollama/models"),
  /** Whole object in, whole object out. The backend never returns keys. */
  settings: () => request<AppSettings>("/settings"),
  saveSettings: (body: SettingsSaveRequest) =>
    request<AppSettings>("/settings", { method: "PUT", body: JSON.stringify(body) }),
  resetSettings: () => request<AppSettings>("/settings/reset", { method: "POST" }),
  settingsStatus: () => request<SettingsStatus>("/settings/status"),
  dashboard: (range: DashboardResponse["range"]) =>
    request<DashboardResponse>(`/dashboard?range=${encodeURIComponent(range)}`),
  launchClaudeCode: (project: string, account: "pro" | "free") =>
    request<{ status: string; project: string; account: string }>("/launch/claude-code", {
      method: "POST", body: JSON.stringify({ project, account }),
    }),
  jarvisUnload: (model: string) =>
    request<{ status: string; model: string }>("/jarvis/unload", { method: "POST", body: JSON.stringify({ model }) }),
  undoPreview: (taskId: string) =>
    request<UndoPreview>(`/coding-agent/undo/${encodeURIComponent(taskId)}/preview`),
  undo: (taskId: string, body: { confirm: true; remove_new_files: boolean }) =>
    request<UndoResult>(`/coding-agent/undo/${encodeURIComponent(taskId)}`, { method: "POST", body: JSON.stringify(body) }),
  /** Multipart upload into projects/<project>/inputs/. Returns the saved paths. */
  uploadFiles: (project: string, autonomy: string, files: File[], confirmUnrestricted: boolean) => {
    const form = new FormData();
    for (const f of files) form.append("files", f, f.name);
    const q = new URLSearchParams({
      project, autonomy, confirm_unrestricted: String(confirmUnrestricted),
    });
    return request<{ files: UploadedFile[] }>(`/coding-agent/upload?${q.toString()}`, { method: "POST", body: form });
  },
  submitTask: (body: CodingAgentTaskRequest) =>
    request<CodingAgentTaskResponse>("/coding-agent/task", { method: "POST", body: JSON.stringify(body) }),
  approve: (body: {task_id:string; tool_use_id:string; decision:"allow"|"deny"}) =>
    request<any>("/coding-agent/approve", { method: "POST", body: JSON.stringify(body) }),
  getTask: (id: string) => request<CodingAgentTaskResponse>(`/coding-agent/task/${id}`),
  /** Streams a Jarvis reply.  Calls onDelta for each text token, onThinking for
   *  reasoning tokens, and finally onSuccess with the new conversation state. */
  jarvisChat: async (opts: {
    message: string;
    model?: string | null;
    context_size?: number | null;
    stream?: boolean;
    onDelta: (text: string) => void;
    onThinking: (text: string) => void;
    onSuccess: (state: { conversation_id: string; history: { role: string; content: string }[] }) => void;
    onError: (err: Error) => void;
  }) => {
    const token = await getToken();
    if (!token) {
      opts.onError(new Error("Backend unavailable: could not retrieve API token"));
      return;
    }
    const resp = await fetch("/api/v1/jarvis/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-TOKEN": token,
      },
      body: JSON.stringify({
        message: opts.message,
        model: opts.model ?? undefined,
        context_size: opts.context_size ?? undefined,
        stream: opts.stream ?? true,
      }),
    });
    if (!resp.ok || !resp.body) {
      const text = await resp.text();
      opts.onError(new Error(text || `HTTP ${resp.status}`));
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const ev = JSON.parse(line);
            if (ev.type === "delta") opts.onDelta(ev.content || "");
            else if (ev.type === "thinking") opts.onThinking(ev.content || "");
            else if (ev.type === "state") opts.onSuccess(ev.state);
          } catch { /* ignore malformed lines */ }
        }
      }
    } catch (e) {
      opts.onError(e as Error);
    }
  },
  jarvisState: (id: string) =>
    request<{ conversation_id: string; history: { role: string; content: string }[]; model: string; context_size: number; provider: string }>(`/jarvis/state/${id}`),
  jarvisClear: (id: string) => request<{ ok: boolean; conversation_id: string }>(`/jarvis/clear/${id}`, { method: "POST" }),
  jarvisModels: () => request<{ models: OllamaStatus["models"]; default_model: string }>("/jarvis/models"),
};