import React, { useEffect, useRef, useState } from "react";
import { api, type UploadedFile } from "../../lib/api";
import { errorText } from "../../lib/format";
import type { Autonomy } from "../../components/CodingAgent";
import { Thread, type Sent } from "./Thread";
import { Composer } from "./Composer";
import { RightPanel } from "./RightPanel";
import type { AgentEvent, Approval, RunStatus } from "./types";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_TURNS = 20;
const AUTO_KEY = "ca_auto_approve";

/** nonce changes on every sidebar command. No taskId means "+ New session"; with taskId it reopens that run. */
export interface AgentCommand { nonce: number; taskId?: string; title?: string }

interface Props {
  project: string | null;
  command: AgentCommand;
  autonomy: Autonomy;
  confirmUnrestricted: boolean;
}

function readApproveAll(): boolean {
  try { return sessionStorage.getItem(AUTO_KEY) === "1"; } catch { return false; }
}

export function AgentPage({ project, command, autonomy, confirmUnrestricted }: Props) {
  const [prompt, setPrompt] = useState("");
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [liveText, setLiveText] = useState("");
  const [liveThinking, setLiveThinking] = useState("");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [approval, setApproval] = useState<Approval | null>(null);
  const [approveAll, setApproveAll] = useState(readApproveAll);
  const approveAllRef = useRef(approveAll);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function resetSession() {
    setSent(null); setEvents([]); setLiveText(""); setLiveThinking(""); setTaskId(null); setTitle(null); setStatus("idle");
    setApproval(null); setStartedAt(null); setEndedAt(null); setTurn(0); setError(null);
    setPrompt(""); setAttachments([]);
  }

  // Sidebar commands: "+ New session" clears the thread; a TODAY run reopens its output.
  useEffect(() => {
    if (command.nonce === 0) return;
    resetSession();
    if (!command.taskId) return;
    const id = command.taskId;
    setTaskId(id);
    setTitle(command.title ?? null);
    setSent({ text: command.title ?? "(earlier session)", files: [] });
    api.getTask(id)
      .then((r) => {
        setEvents(r.output ? [{ type: "assistant_text", content: r.output }] : []);
        if (r.error) setError(r.error);
        setStatus(r.status === "completed" ? "completed" : r.status === "failed" ? "failed" : "idle");
      })
      .catch((e) => setError(errorText(e)));
    // Only a new nonce is a new command.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command.nonce]);

  function handleEvent(id: string, ev: AgentEvent) {
    if (ev.type === "ping") return;
    // Live chunks go to a buffer, not the event list. The final block replaces the buffer, so nothing is shown twice.
    if (ev.type === "assistant_delta") { setLiveText((t) => t + (ev.text ?? "")); return; }
    if (ev.type === "thinking_delta") { setLiveThinking((t) => t + (ev.text ?? "")); return; }
    if (ev.type === "assistant_text") setLiveText("");
    if (ev.type === "thinking") setLiveThinking("");
    setEvents((prev) => [...prev, ev]);
    if (ev.turn) setTurn(ev.turn);
    if (ev.type === "task_completed" || ev.type === "task_failed") {
      setLiveText(""); setLiveThinking("");
      setStatus(ev.type === "task_completed" ? "completed" : "failed");
      setEndedAt(Date.now());
      setApproval(null);
      setRefreshKey((k) => k + 1);
    } else if (ev.type === "approval_request") {
      if (approveAllRef.current) {
        api.approve({ task_id: id, tool_use_id: ev.tool_use_id!, decision: "allow" }).catch(() => {});
      } else {
        setApproval({
          tool_use_id: ev.tool_use_id!,
          tool_name: ev.tool_name || "",
          command: ev.command || "",
          description: ev.description || "",
        });
      }
    }
  }

  async function send() {
    const text = prompt.trim();
    if (!text || !project || busy || uploading) return;
    setBusy(true);
    setError(null);
    setApproval(null);
    setSent({ text, files: attachments.map((a) => a.name) });
    const paths = attachments.map((a) => a.path);
    setPrompt("");
    setAttachments([]);
    setEvents([]);
    setLiveText(""); setLiveThinking("");
    setTurn(0);
    setStatus("running");
    setStartedAt(Date.now());
    setEndedAt(null);
    setTitle(text.split("\n")[0].slice(0, 80));
    try {
      const res = await api.submitTask({
        prompt: text,
        project,
        max_turns: MAX_TURNS,
        autonomy,
        confirm_unrestricted: autonomy === "unrestricted" && confirmUnrestricted,
        attachments: paths,
      });
      setTaskId(res.task_id);
      await api.streamTask(res.task_id, {
        onEvent: (ev: AgentEvent) => handleEvent(res.task_id, ev),
        onError: (err: Error) => setError(err.message),
      });
    } catch (e) {
      setError(errorText(e));
      setStatus("failed");
      setPrompt(text);
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision: "allow" | "deny") {
    if (!approval || !taskId) return;
    const a = approval;
    setApproval(null);
    try {
      await api.approve({ task_id: taskId, tool_use_id: a.tool_use_id, decision });
    } catch (e) {
      setError(errorText(e));
    }
  }

  function toggleApproveAll(on: boolean) {
    approveAllRef.current = on;
    setApproveAll(on);
    try { sessionStorage.setItem(AUTO_KEY, on ? "1" : "0"); } catch { /* storage blocked: keep in memory */ }
    if (on && approval) void decide("allow");
  }

  async function addFiles(picked: File[]) {
    if (!project) { setError("Pick a project first."); return; }
    const room = MAX_FILES - attachments.length;
    if (room <= 0) { setError(`At most ${MAX_FILES} files per message.`); return; }
    const big = picked.find((f) => f.size > MAX_FILE_BYTES);
    if (big) { setError(`${big.name} is over 25 MB.`); return; }
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadFiles(project, autonomy, picked.slice(0, room), autonomy === "unrestricted" && confirmUnrestricted);
      setAttachments((prev) => [...prev, ...res.files]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setUploading(false);
    }
  }

  const elapsedSec = startedAt && endedAt ? Math.round((endedAt - startedAt) / 1000) : null;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", height: "100%", minHeight: 0 }}>
      <section style={{ display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 }}>
        <header style={{ height: 60, flex: "none", display: "flex", alignItems: "center", padding: "0 20px", borderBottom: "1px solid rgba(255,255,255,.07)", fontSize: 14 }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {project ?? "No project"} / {title ?? "New session"}
          </span>
        </header>
        {error && <div className="ws-note err" role="alert" style={{ margin: "12px 20px 0" }}>{error}</div>}
        <Thread
          sent={sent}
          events={events}
          liveText={liveText}
          liveThinking={liveThinking}
          running={status === "running"}
          elapsedSec={elapsedSec}
          approval={approval}
          onDecide={decide}
          maxTurns={MAX_TURNS}
          turn={turn}
        />
        <Composer
          value={prompt}
          onChange={setPrompt}
          onSend={send}
          canSend={!!prompt.trim() && !!project && !busy && !uploading}
          uploading={uploading}
          attachments={attachments}
          onAttach={addFiles}
          onRemove={(i) => setAttachments((a) => a.filter((_, j) => j !== i))}
          modeLabel={autonomy}
          approveAll={approveAll}
          onToggleApproveAll={toggleApproveAll}
        />
      </section>
      <RightPanel project={project} taskId={taskId} refreshKey={refreshKey} onChanged={() => setRefreshKey((k) => k + 1)} />
    </div>
  );
}
