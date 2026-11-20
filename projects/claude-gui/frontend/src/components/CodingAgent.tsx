import React, { useState, useEffect, useRef } from "react";
import { api, type UploadedFile } from "../lib/api";
import {
  Play,
  Loader2,
  AlertTriangle,
  X,
  Check,
  ChevronDown,
  ChevronUp,
  Terminal,
  MessageSquare,
  Brain,
  Wrench,
  CheckCircle,
  XCircle,
  AlertCircle,
  Zap,
  Paperclip,
  Image,
  FileText,
} from "lucide-react";

interface Project {
  name: string;
  type: string;
  last_modified: string;
}

// Mirrors the backend limits in routes/agent.py and the plan: 10 files, 25 MB each.
const MAX_FILES = 10;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp)$/i;

export type Autonomy = "ask" | "auto" | "unrestricted";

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
  turn?: number;
}

interface ApprovalModalProps {
  approval: {
    tool_use_id: string;
    tool_name: string;
    command: string;
    description: string;
  };
  onApprove: (decision: "allow" | "deny") => void;
  autoApproveAll: boolean;
  onToggleAutoApproveAll: () => void;
}

function ApprovalModal({ approval, onApprove, autoApproveAll, onToggleAutoApproveAll }: ApprovalModalProps) {
  return (
    <div className="ws-backdrop" onClick={() => onApprove("deny")}>
      <div
        className="ws-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="approval-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-dialog-head">
          <AlertTriangle size={18} aria-hidden="true" />
          <h2 id="approval-title">Approval required: {approval.tool_name}</h2>
        </div>
        <div className="ws-dialog-body">
          <div>
            <span className="ws-label">Command</span>
            <pre className="ws-command-block" style={{ marginTop: 8 }}>{approval.command}</pre>
          </div>
          {approval.description && <p>{approval.description}</p>}
          <label className="ws-check">
            <input
              type="checkbox"
              checked={autoApproveAll}
              onChange={onToggleAutoApproveAll}
            />
            Approve all future permissions for this session
          </label>
        </div>
        <div className="ws-dialog-foot">
          <button className="ws-btn" onClick={() => onApprove("deny")}>
            <X size={16} aria-hidden="true" />
            Deny
          </button>
          <button className="ws-btn primary" onClick={() => onApprove("allow")} autoFocus>
            <Check size={16} aria-hidden="true" />
            Allow
          </button>
        </div>
      </div>
    </div>
  );
}

export function CodingAgent({
  initialProject,
  autonomy = "ask",
  confirmUnrestricted = false,
  onTaskChange,
}: {
  initialProject?: string;
  autonomy?: Autonomy;
  confirmUnrestricted?: boolean;
  onTaskChange?: (taskId: string | null) => void;
} = {}) {
  const [prompt, setPrompt] = useState("");
  const [project, setProject] = useState<string | undefined>(undefined);
  const [maxTurns, setMaxTurns] = useState(20);
  const [taskId, setTaskId] = useState<string | null>(null);
  useEffect(() => {
    onTaskChange?.(taskId);
  }, [taskId, onTaskChange]);
  const [taskStatus, setTaskStatus] = useState<string | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const [elapsed, setElapsed] = useState(0);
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
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  // Approve all future permissions without prompting (persisted per browser session)
  const [autoApproveAll, setAutoApproveAll] = useState(() => {
    try { return sessionStorage.getItem("ca_auto_approve") === "1"; } catch { return false; }
  });
  const streamRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const elapsedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [expandedEvents, setExpandedEvents] = useState<Set<number>>(new Set());
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Uploads go to projects/<project>/inputs/ first; the task then carries the saved paths.
  async function uploadFiles(incoming: File[]) {
    if (!project || incoming.length === 0 || busy || uploading) return;
    const room = MAX_FILES - attachments.length;
    if (room <= 0) {
      setError(`A task can take at most ${MAX_FILES} attachments.`);
      return;
    }
    const tooBig = incoming.filter((f) => f.size > MAX_FILE_BYTES);
    if (tooBig.length > 0) {
      setError(`Skipped ${tooBig.map((f) => f.name).join(", ")}: each file must be 25 MB or smaller.`);
    }
    const batch = incoming.filter((f) => f.size <= MAX_FILE_BYTES).slice(0, room);
    if (batch.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadFiles(project, autonomy, batch, confirmUnrestricted);
      setAttachments((prev) => [...prev, ...res.files]);
    } catch (err: any) {
      setError(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (e.target) e.target.value = "";
    await uploadFiles(files);
  }

  function onDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    setDragOver(false);
    void uploadFiles(Array.from(e.dataTransfer.files));
  }

  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const pasted = Array.from(e.clipboardData.files);
    if (pasted.length > 0) {
      e.preventDefault();
      void uploadFiles(pasted);
    }
  }

  function removeAttachment(path: string) {
    setAttachments((prev) => prev.filter((f) => f.path !== path));
  }

  // Load projects from backend using api client (with token)
  useEffect(() => {
    setProjectsLoading(true);
    api.getProjects()
      .then((data) => {
        const list = data?.projects || [];
        setProjects(list);
        if (list.length > 0) {
          if (initialProject) {
            const found = list.find((p: any) => p.name === initialProject);
            setProject(found ? found.name : list[0].name);
          } else if (!project) {
            setProject(list[0].name);
          }
        }
      })
      .catch((e: Error) => setProjectsError(e.message))
      .finally(() => setProjectsLoading(false));
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events, approval]);

  // Elapsed timer
  useEffect(() => {
    if (taskStatus === "running") {
      elapsedIntervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      if (elapsedIntervalRef.current) clearInterval(elapsedIntervalRef.current);
    }
    return () => {
      if (elapsedIntervalRef.current) clearInterval(elapsedIntervalRef.current);
    };
  }, [taskStatus]);

  async function submit() {
    const text = prompt.trim();
    if (!text || !project) return;
    if (busy || uploading) return;
    setError(null);
    setBusy(true);
    setTaskId(null);
    setTaskStatus(null);
    setEvents([]);
    setApproval(null);
    setTurnCount(0);
    setElapsed(0);
    try {
      const res = await api.submitTask({
        prompt: text,
        project,
        max_turns: maxTurns,
        autonomy,
        confirm_unrestricted: confirmUnrestricted,
        attachments: attachments.map((a) => a.path),
      });
      setTaskId(res.task_id);
      setTaskStatus(res.status);
      setPrompt("");
      setAttachments([]);
      startStreaming(res.task_id);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function startStreaming(id: string) {
    streamRef.current?.abort();
    const controller = new AbortController();
    streamRef.current = controller;

    api.streamTask(id, {
      onEvent: (ev: AgentEvent) => {
        setEvents((prev) => [...prev, ev]);
        if (ev.type === "task_completed" || ev.type === "task_failed") {
          setTaskStatus(ev.type === "task_completed" ? "completed" : "failed");
        } else if (ev.type === "approval_request") {
          // Auto-approve if enabled
          if (autoApproveAll) {
            api.approve({
              task_id: id,
              tool_use_id: ev.tool_use_id!,
              decision: "allow",
            }).catch(() => {});
          } else {
            setApproval({
              tool_use_id: ev.tool_use_id!,
              tool_name: ev.tool_name || "",
              command: ev.command || "",
              description: ev.description || "",
            });
          }
        }
        if (ev.turn) setTurnCount(ev.turn);
      },
      onError: (err: Error) => {
        setError(err.message);
      },
    });
  }

  async function approve(decision: "allow" | "deny") {
    if (!approval || !taskId) return;
    try {
      await api.approve({
        task_id: taskId,
        tool_use_id: approval.tool_use_id,
        decision,
      });
      setApproval(null);
    } catch (e: any) {
      setError(e.message);
    }
  }

  function toggleAutoApproveAll() {
    const next = !autoApproveAll;
    setAutoApproveAll(next);
    try { sessionStorage.setItem("ca_auto_approve", next ? "1" : "0"); } catch {}
  }

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  }

  const statusTone =
    taskStatus === "completed" ? "ok" : taskStatus === "failed" ? "err" : taskStatus === "running" ? "info" : "";
  // ws-dot is red by default, so the neutral state uses warn.
  const dotTone = statusTone === "err" ? "" : statusTone || "warn";

  return (
    <section className="ws-run-card">
      <header className="ws-page-head">
        <div>
          <h1>Coding Agent</h1>
          <p>Submit tasks · watch live events · approve commands</p>
        </div>
        {taskId && (
          <span className="ws-mono">Turn {turnCount} · {formatTime(elapsed)}</span>
        )}
      </header>

      {/* Task submission form */}
      <section
        className={`ws-composer${dragOver ? " drag" : ""}`}
        aria-label="New task"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div className="ws-composer-head">
          <h2>New task</h2>
        </div>
        <div className="ws-field">
          <label className="ws-label" htmlFor="ca-project">Project</label>
          {projectsLoading ? (
            <div className="ws-skeleton" />
          ) : projectsError ? (
            <div className="ws-banner danger" style={{ margin: 0 }}>
              <AlertCircle size={16} aria-hidden="true" />
              <span className="ws-mono">{projectsError}</span>
              <button className="ws-btn-ghost small" onClick={() => window.location.reload()}>Retry</button>
            </div>
          ) : projects.length === 0 ? (
            <select id="ca-project" className="ws-select" value={project} onChange={(e) => setProject(e.target.value)} disabled>
              <option value="" disabled>No projects found</option>
            </select>
          ) : (
            <select id="ca-project" className="ws-select" value={project} onChange={(e) => setProject(e.target.value)}>
              {projects.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} ({p.type}) — {p.last_modified}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="ws-field">
          <label className="ws-label" htmlFor="ca-task">Task</label>
          <textarea
            id="ca-task"
            className="ws-textarea"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onPaste={onPaste}
            placeholder="Describe what the agent should do…"
            rows={4}
            disabled={busy}
          />
        </div>
        {/* Attachments preview */}
        {attachments.length > 0 && (
          <div className="ws-chips">
            {attachments.map((a) => (
              <div key={a.path} className="ws-chip">
                {IMAGE_EXT.test(a.name) ? <Image size={14} aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
                <span title={a.name}>{a.name}</span>
                <span className="ws-mono">{(a.size / 1024).toFixed(1)} KB</span>
                <button onClick={() => removeAttachment(a.path)} aria-label={`Remove ${a.name}`} title="Remove">
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="ws-field-row">
          <div className="ws-field">
            <label className="ws-label" htmlFor="ca-turns">Max turns</label>
            <input
              id="ca-turns"
              className="ws-number"
              type="number"
              min={1}
              max={100}
              value={maxTurns}
              onChange={(e) =>
                setMaxTurns(parseInt(e.target.value, 10) || 20)
              }
              disabled={busy}
            />
          </div>
        </div>
        <div className="ws-composer-actions">
          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileSelect}
            multiple
            style={{ display: "none" }}
            accept="image/*,application/pdf,text/*,application/*,.*"
          />
          <button
            className="ws-btn-ghost small"
            title="Attach file"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy || uploading || !project || attachments.length >= MAX_FILES}
          >
            <Paperclip size={14} aria-hidden="true" />
            {uploading ? "Uploading…" : "Attach files"}
          </button>
          <button className="ws-btn primary" onClick={submit} disabled={busy || uploading || !prompt.trim() || !project}>
            {busy ? (
              <>
                <Loader2 size={16} className="ws-spin" aria-hidden="true" />
                Running…
              </>
            ) : (
              <>
                <Play size={16} aria-hidden="true" />
                Run task
              </>
            )}
          </button>
        </div>
      </section>

      {/* Approval modal */}
      {approval && (
        <ApprovalModal
          approval={approval}
          onApprove={approve}
          autoApproveAll={autoApproveAll}
          onToggleAutoApproveAll={toggleAutoApproveAll}
        />
      )}

      {error && <div className="ws-banner danger" role="alert" style={{ margin: 0 }}>{error}</div>}

      {/* Live event stream */}
      {events.length > 0 && (
        <section className="ws-panel-card ws-run-card" aria-label="Task run">
          <div className="ws-run-head">
            <h2>Task {taskId}</h2>
            <div className="ws-run-meta">
              <span className="ws-mono">Turn {turnCount} · {formatTime(elapsed)}</span>
              <span className={`ws-pill ${statusTone}`}>
                <span className={`ws-dot ${dotTone}`} aria-hidden="true" />
                {taskStatus || "running"}
              </span>
            </div>
          </div>
          <div className="ws-events" ref={scrollRef}>
            {events.map((ev, i) => (
              <EventRow
                key={i}
                ev={ev}
                index={i}
                expanded={expandedEvents.has(i)}
                onToggle={() => {
                  setExpandedEvents((prev) => {
                    const next = new Set(prev);
                    if (next.has(i)) next.delete(i);
                    else next.add(i);
                    return next;
                  });
                }}
              />
            ))}
          </div>
          {taskStatus === "failed" && events[events.length - 1]?.error && (
            <div className="ws-banner danger" style={{ margin: 0 }}>
              {events[events.length - 1].error}
            </div>
          )}
        </section>
      )}

      {!taskId && !busy && (
        <div className="ws-empty">
          <div className="ws-empty-icon">
            <Terminal size={22} aria-hidden="true" />
          </div>
          <div className="ws-empty-hint">
            Submit a task to see live events here. Events include assistant text, thinking, tool calls, results, and approval requests.
          </div>
        </div>
      )}
    </section>
  );
}

const _EVENT_ICONS: Record<string, React.ReactNode> = {
  task_started: <Play size={14} style={{ color: "var(--accent)" }} aria-hidden="true" />,
  assistant_text: <MessageSquare size={14} style={{ color: "var(--text-1)" }} aria-hidden="true" />,
  thinking: <Brain size={14} style={{ color: "var(--text-3)" }} aria-hidden="true" />,
  tool_use: <Wrench size={14} style={{ color: "var(--warn)" }} aria-hidden="true" />,
  tool_result: <CheckCircle size={14} style={{ color: "var(--ok)" }} aria-hidden="true" />,
  approval_request: <AlertCircle size={14} style={{ color: "var(--err)" }} aria-hidden="true" />,
  tool_denied: <XCircle size={14} style={{ color: "var(--err)" }} aria-hidden="true" />,
  task_completed: <CheckCircle size={14} style={{ color: "var(--ok)" }} aria-hidden="true" />,
  task_failed: <XCircle size={14} style={{ color: "var(--err)" }} aria-hidden="true" />,
  ping: <Zap size={14} style={{ color: "var(--text-3)" }} aria-hidden="true" />,
};

const _EVENT_COLORS: Record<string, string> = {
  task_started: "var(--accent)",
  assistant_text: "var(--text-1)",
  thinking: "var(--text-3)",
  tool_use: "var(--warn)",
  tool_result: "var(--ok)",
  approval_request: "var(--err)",
  tool_denied: "var(--err)",
  task_completed: "var(--ok)",
  task_failed: "var(--err)",
  ping: "var(--text-3)",
};

function EventRow({
  ev,
  index,
  expanded,
  onToggle,
}: {
  ev: AgentEvent;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const icon = _EVENT_ICONS[ev.type] || <Zap size={14} style={{ color: "var(--text-3)" }} aria-hidden="true" />;
  const color = _EVENT_COLORS[ev.type] || "var(--text-3)";

  const isToolEvent = ["tool_use", "tool_result", "approval_request", "tool_denied"].includes(ev.type);

  return (
    <div className="ws-event" style={{ borderLeftColor: color }}>
      <div className="ws-event-head">
        <span className="ws-event-icon">{icon}</span>
        <span className="ws-event-type" style={{ color }}>
          {ev.type.replace(/_/g, " ")}
        </span>
        {ev.turn ? <span className="ws-mono">turn {ev.turn}</span> : null}
        {isToolEvent && (
          <button
            className="ws-btn-ghost small ws-event-expand"
            onClick={onToggle}
            aria-label="Toggle details"
            aria-expanded={expanded}
            aria-controls={`event-detail-${index}`}
          >
            {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
        )}
      </div>
      {ev.content && <div className="ws-event-body">{ev.content}</div>}
      {isToolEvent && (
        <div id={`event-detail-${index}`}>
          {expanded && (
            <div className="ws-event-detail">
              {ev.tool_name && (
                <div>
                  <span className="ws-label">Tool</span>
                  <div className="ws-mono" style={{ color: "var(--accent)" }}>{ev.tool_name}</div>
                </div>
              )}
              {ev.command && (
                <div>
                  <span className="ws-label">Input</span>
                  <pre className="ws-command-block" style={{ marginTop: 4 }}>{ev.command}</pre>
                </div>
              )}
              {ev.output && (
                <div>
                  <span className="ws-label">Output</span>
                  <pre className="ws-command-block" style={{ marginTop: 4 }}>{ev.output}</pre>
                </div>
              )}
              {ev.error && (
                <div className="ws-banner danger" style={{ margin: 0 }}>{ev.error}</div>
              )}
              {ev.description && <div className="ws-muted">{ev.description}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
