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
    <div className="modal-overlay" onClick={() => onApprove("deny")}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <AlertTriangle className="nav-icon" style={{ color: "var(--warn)" }} />
            Approval required: {approval.tool_name}
          </div>
        </div>
        <div className="modal-body">
          <div style={{ marginBottom: 12 }}>
            <span className="stat-label">Command</span>
            <pre className="command-block" style={{ marginTop: 8 }}>{approval.command}</pre>
          </div>
          {approval.description && (
            <div style={{ color: "var(--text-2)", fontSize: 13, lineHeight: 1.5 }}>
              {approval.description}
            </div>
          )}
          <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 16, cursor: "pointer", fontSize: 12.5, color: "var(--text-2)" }}>
            <input
              type="checkbox"
              checked={autoApproveAll}
              onChange={onToggleAutoApproveAll}
              style={{ width: 16, height: 16, accentColor: "var(--accent)" }}
            />
            Approve all future permissions for this session
          </label>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={() => onApprove("deny")}>
            <X className="nav-icon" />
            Deny
          </button>
          <button className="btn" onClick={() => onApprove("allow")} autoFocus>
            <Check className="nav-icon" />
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

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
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

  return (
    <div className="view agent">
      <header className="view-header">
        <div>
          <h1>Coding Agent</h1>
          <div className="sub">
            Submit tasks · watch live events · approve commands
          </div>
        </div>
        {taskId && (
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span className="mono" style={{ color: "var(--text-2)" }}>
              Turn {turnCount} · {formatTime(elapsed)}
            </span>
          </div>
        )}
      </header>

      {/* Task submission form */}
      <div
        className="card animate-fade-up"
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        style={dragOver ? { outline: "2px dashed var(--accent)", outlineOffset: 4 } : undefined}
      >
        <div className="card-title">New task</div>
        <div className="field">
          <label>Project</label>
          {projectsLoading ? (
            <div className="skeleton" style={{ height: 40 }} />
          ) : projectsError ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--bad)" }}>
              <AlertCircle className="nav-icon" />
              <span className="mono">{projectsError}</span>
              <button className="btn-ghost btn-sm" onClick={() => window.location.reload()}>Retry</button>
            </div>
          ) : projects.length === 0 ? (
            <select value={project} onChange={(e) => setProject(e.target.value)} disabled>
              <option value="" disabled>No projects found</option>
            </select>
          ) : (
            <select value={project} onChange={(e) => setProject(e.target.value)}>
              {projects.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} ({p.type}) — {p.last_modified}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="field">
          <label>Task</label>
          <textarea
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
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingBottom: 8 }}>
            {attachments.map((a) => (
              <div key={a.path} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-m)", padding: "6px 10px" }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, background: "var(--accent-soft)", borderRadius: "var(--r-s)", color: "var(--accent)" }}>
                  {IMAGE_EXT.test(a.name) ? <Image className="nav-icon" style={{ width: 14, height: 14 }} /> : <FileText className="nav-icon" style={{ width: 14, height: 14 }} />}
                </span>
                <span style={{ fontSize: 12, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.name}</span>
                <span style={{ fontSize: 11, color: "var(--text-3)" }}>{(a.size / 1024).toFixed(1)} KB</span>
                <button onClick={() => removeAttachment(a.path)} aria-label={`Remove ${a.name}`} style={{ background: "none", border: "none", color: "var(--text-3)", cursor: "pointer", padding: 2 }} title="Remove">
                  <X className="nav-icon" style={{ width: 14, height: 14 }} />
                </button>
              </div>
            ))}
          </div>
        )}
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
              disabled={busy}
            />
          </div>
          <div className="field actions" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button className="btn" onClick={submit} disabled={busy || uploading || !prompt.trim() || !project} style={{ flex: 1 }}>
              {busy ? (
                <>
                  <Loader2 className="nav-icon" style={{ animation: "spin 1s linear infinite" }} />
                  Running…
                </>
              ) : (
                <>
                  <Play className="nav-icon" />
                  Run task
                </>
              )}
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={onFileSelect}
              multiple
              style={{ display: "none" }}
              accept="image/*,application/pdf,text/*,application/*,.*"
            />
            <button
              className="btn-ghost btn-sm"
              title="Attach file"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy || uploading || !project || attachments.length >= MAX_FILES}
              style={{ alignSelf: "stretch" }}
            >
              <Paperclip className="nav-icon" style={{ width: 14, height: 14 }} />
              {uploading ? "Uploading…" : "Attach files"}
            </button>
          </div>
        </div>
      </div>

      {/* Approval modal */}
      {approval && (
        <ApprovalModal
          approval={approval}
          onApprove={approve}
          autoApproveAll={autoApproveAll}
          onToggleAutoApproveAll={toggleAutoApproveAll}
        />
      )}

      {error && <div className="banner err animate-fade-up">{error}</div>}

      {/* Live event stream */}
      {events.length > 0 && (
        <div className="card animate-fade-up" style={{ flex: 1, minHeight: 300 }}>
          <div className="card-title" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <span>Task {taskId}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span className="mono" style={{ color: "var(--text-2)" }}>
                Turn {turnCount} · {formatTime(elapsed)}
              </span>
              <span
                className={`pill ${
                  taskStatus === "completed"
                    ? "ok"
                    : taskStatus === "failed"
                    ? "err"
                    : taskStatus === "running"
                    ? "info"
                    : ""
                }`}
              >
                <span className="dot" />
                {taskStatus || "running"}
              </span>
            </div>
          </div>
          <div className="event-stream" ref={scrollRef} style={{ flex: 1 }}>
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
            <div className="banner err animate-fade-up" style={{ marginTop: 12 }}>
              {events[events.length - 1].error}
            </div>
          )}
        </div>
      )}

      {!taskId && !busy && (
        <div className="empty-state animate-fade-up" style={{ marginTop: 16 }}>
          <div className="icon">
            <Terminal className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
          </div>
          <div className="hint" style={{ maxWidth: 400 }}>
            Submit a task to see live events here. Events include assistant text, thinking, tool calls, results, and approval requests.
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const _EVENT_ICONS: Record<string, React.ReactNode> = {
  task_started: <Play className="nav-icon" style={{ color: "var(--accent)" }} />,
  assistant_text: <MessageSquare className="nav-icon" style={{ color: "var(--text-1)" }} />,
  thinking: <Brain className="nav-icon" style={{ color: "var(--text-3)" }} />,
  tool_use: <Wrench className="nav-icon" style={{ color: "var(--warn)" }} />,
  tool_result: <CheckCircle className="nav-icon" style={{ color: "var(--ok)" }} />,
  approval_request: <AlertCircle className="nav-icon" style={{ color: "var(--bad)" }} />,
  tool_denied: <XCircle className="nav-icon" style={{ color: "var(--bad)" }} />,
  task_completed: <CheckCircle className="nav-icon" style={{ color: "var(--ok)" }} />,
  task_failed: <XCircle className="nav-icon" style={{ color: "var(--bad)" }} />,
  ping: <Zap className="nav-icon" style={{ color: "var(--text-3)" }} />,
};

const _EVENT_COLORS: Record<string, string> = {
  task_started: "var(--accent)",
  assistant_text: "var(--text-1)",
  thinking: "var(--text-3)",
  tool_use: "var(--warn)",
  tool_result: "var(--ok)",
  approval_request: "var(--bad)",
  tool_denied: "var(--bad)",
  task_completed: "var(--ok)",
  task_failed: "var(--bad)",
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
  const icon = _EVENT_ICONS[ev.type] || <Zap className="nav-icon" style={{ color: "var(--text-3)" }} />;
  const color = _EVENT_COLORS[ev.type] || "var(--text-3)";

  const isToolEvent = ["tool_use", "tool_result", "approval_request", "tool_denied"].includes(ev.type);

  return (
    <div
      className="event-row animate-slide-in"
      style={{
        borderLeft: `3px solid ${color}`,
        paddingLeft: 12,
        marginBottom: 8,
      }}
    >
      <span className="event-icon" style={{ marginTop: 2 }}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span className="event-type" style={{ color }}>
            {ev.type.replace(/_/g, " ")}
          </span>
          {ev.turn && <span className="mono" style={{ color: "var(--text-3)" }}>turn {ev.turn}</span>}
          {isToolEvent && (
            <button
              className="btn-ghost btn-sm"
              style={{ padding: "2px 8px", fontSize: 11, height: 24 }}
              onClick={onToggle}
              aria-expanded={expanded}
              aria-controls={`event-detail-${index}`}
            >
              {expanded ? <ChevronUp className="nav-icon" style={{ width: 14, height: 14 }} /> : <ChevronDown className="nav-icon" style={{ width: 14, height: 14 }} />}
            </button>
          )}
        </div>
        {ev.content && (
          <div className="event-content" style={{ color: "var(--text-1)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {ev.content}
          </div>
        )}
        {isToolEvent && (
          <div id={`event-detail-${index}`} style={{ overflow: "hidden" }}>
            {expanded && (
              <div style={{ marginTop: 8, padding: 12, background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-m)" }}>
                {ev.tool_name && (
                  <div style={{ marginBottom: 8 }}>
                    <span className="stat-label">Tool</span>
                    <div className="mono" style={{ color: "var(--accent)" }}>{ev.tool_name}</div>
                  </div>
                )}
                {ev.command && (
                  <div style={{ marginBottom: 8 }}>
                    <span className="stat-label">Input</span>
                    <pre className="command-block" style={{ marginTop: 4, maxHeight: 300, overflow: "auto" }}>
                      {ev.command}
                    </pre>
                  </div>
                )}
                {ev.output && (
                  <div>
                    <span className="stat-label">Output</span>
                    <pre className="command-block" style={{ marginTop: 4, maxHeight: 300, overflow: "auto" }}>
                      {ev.output}
                    </pre>
                  </div>
                )}
                {ev.error && (
                  <div className="banner err" style={{ marginTop: 8 }}>
                    {ev.error}
                  </div>
                )}
                {ev.description && (
                  <div style={{ marginTop: 8, color: "var(--text-2)", fontSize: 12.5 }}>
                    {ev.description}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
