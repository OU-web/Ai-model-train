import React, { useState, useEffect, useRef } from "react";
import { api } from "../lib/api";

interface Project {
  name: string;
  type: string;
}

interface AgentEvent {
  type:
    | "task_started"
    | "assistant_text"
    | "thinking"
    | "tool_use"
    | "tool_result"
    | "approval_request"
    | "tool_denied"
    | "task_completed"
    | "task_failed"
    | "ping";
  content?: string;
  tool_name?: string;
  command?: string;
  description?: string;
  output?: string;
  error?: string;
  task_id?: string;
  tool_use_id?: string;
}

export function CodingAgent() {
  const [prompt, setPrompt] = useState("");
  const [project, setProject] = useState("claude-gui");
  const [maxTurns, setMaxTurns] = useState(20);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [approval, setApproval] = useState<{
    tool_use_id: string;
    tool_name: string;
    command: string;
    description: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const streamRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load available projects from backend
    fetch("/api/v1/projects")
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events, approval]);

  async function submit() {
    const text = prompt.trim();
    if (!text || busy) return;
    setError(null);
    setBusy(true);
    setTaskId(null);
    setTaskStatus(null);
    setEvents([]);
    setApproval(null);
    try {
      const res = await api.submitTask({
        prompt: text,
        project,
        max_turns: maxTurns,
      });
      setTaskId(res.task_id);
      setTaskStatus(res.status);
      setPrompt("");
      startStreaming(res.task_id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function startStreaming(id: string) {
    // Cancel any existing stream
    streamRef.current?.abort();
    const controller = new AbortController();
    streamRef.current = controller;

    api.streamTask(id, {
      onEvent: (ev: AgentEvent) => {
        setEvents((prev) => [...prev, ev]);
        if (ev.type === "task_completed" || ev.type === "task_failed") {
          setTaskStatus(ev.type === "task_completed" ? "completed" : "failed");
        } else if (ev.type === "approval_request") {
          setApproval({
            tool_use_id: ev.tool_use_id!,
            tool_name: ev.tool_name || "",
            command: ev.command || "",
            description: ev.description || "",
          });
        }
      },
      onError: (err: Error) => {
        setError(err.message);
      },
    });
  }

  async function approve(decision: "allow" | "deny") {
    if (!approval) return;
    try {
      await api.approve({
        task_id: taskId!,
        tool_use_id: approval.tool_use_id,
        decision,
      });
      setApproval(null);
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="view agent">
      <header className="view-header">
        <div>
          <h1>Coding Agent</h1>
          <div className="sub">
            Submit tasks · watch live events · approve commands
          </div>
        </div>
        <div className="status-row">
          <span className={`dot ${"ok"}`} />
          <span>Ready</span>
        </div>
      </header>

      {/* Task submission form */}
      <div className="card">
        <div className="card-title">New task</div>
        <div className="field">
          <label>Project</label>
          <select
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Task</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe what the agent should do…"
            rows={4}
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label>Max turns</label>
            <input
              type="number"
              min={1}
              max={100}
              value={maxTurns}
              onChange={(e) =>
                setMaxTurns(parseInt(e.target.value, 10) || 20)
              }
            />
          </div>
          <div className="field actions">
            <button className="btn" onClick={submit} disabled={busy || !prompt.trim()}>
              {busy ? "Running…" : "Run task"}
            </button>
          </div>
        </div>
      </div>

      {/* Approval prompt */}
      {approval && (
        <div className="card card-approval">
          <div className="card-title">
            ⚠️ Approval required: <strong>{approval.tool_name}</strong>
          </div>
          <pre className="command-block">{approval.command}</pre>
          {approval.description && (
            <div className="muted">{approval.description}</div>
          )}
          <div className="field-row" style={{ marginTop: 12 }}>
            <button className="btn btn-danger" onClick={() => approve("deny")}>
              Deny
            </button>
            <button className="btn" onClick={() => approve("allow")}>
              Allow
            </button>
          </div>
        </div>
      )}

      {error && <div className="banner err">{error}</div>}

      {/* Live event stream */}
      {events.length > 0 && (
        <div className="card">
          <div className="card-title">
            Task {taskId} ·{" "}
            <span
              className={`pill ${
                taskStatus === "completed"
                  ? "ok"
                  : taskStatus === "failed"
                  ? "err"
                  : ""
              }`}
            >
              {taskStatus || "running"}
            </span>
          </div>
          <div className="event-stream" ref={scrollRef}>
            {events.map((ev, i) => (
              <EventRow key={i} ev={ev} />
            ))}
          </div>
          {taskStatus === "failed" && events[events.length - 1]?.error && (
            <div className="banner err">{events[events.length - 1].error}</div>
          )}
        </div>
      )}

      {!taskId && !busy && (
        <div className="hint" style={{ marginTop: 8 }}>
          Submit a task to see live events here. Events include: thinking,{" "}
          assistant_text, tool_use, tool_result, approval_request, etc.
        </div>
      )}
    </div>
  );
}

function EventRow({ ev }: { ev: AgentEvent }) {
  const iconMap: Record<string, string> = {
    task_started: "▶",
    assistant_text: "💬",
    thinking: "🧠",
    tool_use: "🔧",
    tool_result: "✅",
    approval_request: "⚠️",
    tool_denied: "🚫",
    task_completed: "✓",
    task_failed: "✗",
    ping: "•",
  };

  const colorMap: Record<string, string> = {
    task_started: "#4a9eff",
    assistant_text: "#fff",
    thinking: "#888",
    tool_use: "#ffb347",
    tool_result: "#7bed9f",
    approval_request: "#ff6b6b",
    tool_denied: "#ff4757",
    task_completed: "#2ed573",
    task_failed: "#ff4757",
    ping: "#555",
  };

  return (
    <div
      className="event-row"
      style={{ borderLeft: `3px solid ${colorMap[ev.type] || "#666"}`, paddingLeft: 8, marginBottom: 6 }}
    >
      <span className="event-icon">{iconMap[ev.type] || "•"}</span>
      <span className="event-type" style={{ color: colorMap[ev.type] || "#666" }}>
        {ev.type}
      </span>
      {ev.content && <span className="event-content">{ev.content}</span>}
      {ev.output && <pre className="event-output">{ev.output}</pre>}
    </div>
  );
}
