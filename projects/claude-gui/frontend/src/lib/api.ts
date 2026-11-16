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
  const resp = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "X-API-TOKEN": token,
      ...(init?.headers || {}),
    },
    ...init,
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

export interface Settings {
  ollama_url: string;
  local_model: string;
  context_size: number;
  idle_timeout_seconds: number;
  voice_enabled: boolean;
  cloud_handoff_enabled: boolean;
  jarvis_model: string;
  jarvis_context_size: number;
  jarvis_idle_timeout_seconds: number;
}

export interface CodingAgentTaskRequest {
  prompt: string;
  project?: string | null;
  max_turns: number;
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

export const api = {
  /** Fetch the workspace project list with token auth. */
  getProjects: () =>
    request<{ projects: Project[] }>("/projects"),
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
  settings: () => request<Settings>("/settings"),
  updateSettings: (body: Partial<Settings>) => request<Settings>("/settings", { method: "POST", body: JSON.stringify(body) }),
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