import React, { useState } from "react";
import { api } from "../lib/api";
import { useStatus } from "../lib/store";

export function CodingAgent() {
  const [prompt, setPrompt] = useState("");
  const [project, setProject] = useState("claude-gui");
  const [maxTurns, setMaxTurns] = useState(1);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [task, setTask] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status] = useStatus();

  async function poll(id: string) {
    const t = await api.getTask(id);
    setTask(t);
    if (t.status === "pending" || t.status === "running") {
      setTimeout(() => poll(id), 800);
    }
  }

  async function submit() {
    const text = prompt.trim();
    if (!text || busy) return;
    setError(null);
    setBusy(true);
    setTask(null);
    try {
      const res = await api.submitTask({
        prompt: text,
        project: project || null,
        max_turns: maxTurns,
      });
      setTaskId(res.task_id);
      setPrompt("");
      poll(res.task_id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="view agent">
      <header className="view-header">
        <div>
          <h1>Coding Agent</h1>
          <div className="sub">
            Provider: claude-agent-sdk · model resolved by SDK · max_turns: {maxTurns}
          </div>
        </div>
        <div className="status-row">
          <span className={`dot ${status?.coding_agent.available ? "ok" : "err"}`} />
          <span>{status?.coding_agent.available ? "SDK ready" : "SDK offline"}</span>
        </div>
      </header>

      <div className="card">
        <div className="card-title">New task</div>
        <div className="field">
          <label>Project</label>
          <input
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="claude-gui"
          />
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
              max={20}
              value={maxTurns}
              onChange={(e) => setMaxTurns(parseInt(e.target.value, 10) || 1)}
            />
          </div>
          <div className="field actions">
            <button className="btn" onClick={submit} disabled={busy || !prompt.trim()}>
              {busy ? "Running…" : "Run task"}
            </button>
          </div>
        </div>
        <div className="hint">
          Tools are disabled by default (allowed_tools=[]).  Provider and model
          are not modified by this UI.
        </div>
      </div>

      {error && <div className="banner err">{error}</div>}

      {task && (
        <div className="card">
          <div className="card-title">
            Task {taskId} · <span className={`pill ${task.status === "completed" ? "ok" : task.status === "failed" ? "err" : ""}`}>{task.status}</span>
          </div>
          {task.status === "failed" && task.error && (
            <div className="banner err">{task.error}</div>
          )}
          {task.output && (
            <pre className="output">{task.output}</pre>
          )}
          {task.status === "pending" && <div className="muted">Queued…</div>}
          {task.status === "running" && <div className="muted pulse">Running…</div>}
          {task.status === "completed" && !task.output && (
            <div className="muted">Completed with no output.</div>
          )}
        </div>
      )}
    </div>
  );
}