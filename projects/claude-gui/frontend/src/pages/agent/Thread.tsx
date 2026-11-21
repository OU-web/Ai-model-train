import React, { useState } from "react";
import { StepsCard } from "./StepsCard";
import type { AgentEvent, Approval } from "./types";

export interface Sent { text: string; files: string[] }

interface Props {
  sent: Sent | null;
  events: AgentEvent[];
  /** Text and thinking still streaming for the current turn; replaced by the final blocks. */
  liveText: string;
  liveThinking: string;
  running: boolean;
  elapsedSec: number | null;
  approval: Approval | null;
  onDecide: (d: "allow" | "deny") => void;
  maxTurns: number;
  turn: number;
}

const card: React.CSSProperties = {
  background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: 12,
};

export function Thread(p: Props) {
  if (!p.sent) {
    return (
      <div className="ws-empty" style={{ flex: 1, display: "grid", placeItems: "center", color: "#7a8596" }}>
        Pick a project, then describe a task below. Ctrl+Enter sends.
      </div>
    );
  }
  const toolUses = new Map<string, AgentEvent>();
  for (const ev of p.events) {
    if (ev.type === "tool_use" && ev.tool_use_id) toolUses.set(ev.tool_use_id, ev);
  }
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 800, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="ws-msg" style={{ ...card, alignSelf: "flex-end", maxWidth: "80%", padding: "10px 14px", whiteSpace: "pre-wrap" }}>
          {p.sent.text}
          {p.sent.files.length > 0 && (
            <div className="ws-muted" style={{ marginTop: 6, fontSize: 12 }}>{p.sent.files.join(", ")}</div>
          )}
        </div>
        {p.elapsedSec != null && <div className="ws-muted" style={{ fontSize: 12 }}>Thought for {p.elapsedSec}s</div>}
        <StepsCard events={p.events} running={p.running} maxTurns={p.maxTurns} turn={p.turn} />
        {p.events.map((ev, i) => {
          if (ev.type === "thinking") {
            return <Collapsible key={i} title="Thinking" meta="" body={ev.content ?? ""} />;
          }
          if (ev.type === "assistant_text") {
            return (
              <p key={i} className="ws-msg" style={{ lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>
                {ev.content}
              </p>
            );
          }
          if (ev.type === "tool_result" && ev.output) {
            const use = ev.tool_use_id ? toolUses.get(ev.tool_use_id) : undefined;
            return (
              <Collapsible
                key={i}
                title={use?.tool_name || "Output"}
                meta={use?.command || use?.description || ""}
                body={ev.output}
              />
            );
          }
          if (ev.type === "tool_denied") {
            return <div key={i} className="ws-muted" style={{ fontSize: 12 }}>Denied: {ev.tool_name || "tool"}</div>;
          }
          if (ev.type === "task_failed") {
            return <div key={i} className="ws-note err" role="alert">{ev.error || "Task failed."}</div>;
          }
          return null;
        })}
        {p.liveThinking && <Collapsible title="Thinking" meta="streaming…" body={p.liveThinking} defaultOpen />}
        {p.liveText && (
          <p className="ws-msg" style={{ lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>
            {p.liveText}
            {p.running && <span className="ws-cursor" aria-hidden="true">▍</span>}
          </p>
        )}
        {p.approval && <ApprovalCard a={p.approval} onDecide={p.onDecide} />}
      </div>
    </div>
  );
}

/** Claude Code style block: a header row that toggles a body. The body animates open and scrolls inside itself. */
function Collapsible({ title, meta, body, defaultOpen = false }: {
  title: string;
  meta: string;
  body: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const lines = body ? body.split("\n").length : 0;
  const summary = meta || `${lines} line${lines === 1 ? "" : "s"}`;
  return (
    <div className="ws-msg" style={{ ...card, overflow: "hidden", minWidth: 0 }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
          background: "none", border: 0, color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer",
        }}
      >
        <span className={`ws-chev${open ? " open" : ""}`} aria-hidden="true">▸</span>
        <span style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap" }}>{title}</span>
        <span
          className="ws-muted"
          style={{
            flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            fontFamily: "ui-monospace, monospace", fontSize: 12,
          }}
        >
          {summary}
        </span>
      </button>
      <div className="ws-collapse" data-open={open ? "true" : "false"}>
        <div>
          <pre
            className="ws-command-block"
            style={{ margin: 0, borderRadius: 0, border: 0, borderTop: "1px solid rgba(255,255,255,.07)" }}
          >
            {body}
          </pre>
        </div>
      </div>
    </div>
  );
}

function ApprovalCard({ a, onDecide }: { a: Approval; onDecide: (d: "allow" | "deny") => void }) {
  return (
    <div role="group" aria-label="Approval needed" style={{ ...card, padding: 14, borderColor: "#c8a15a" }}>
      <div style={{ fontSize: 13, marginBottom: 6 }}>
        <strong>Allow {a.tool_name || "tool"}?</strong> {a.description}
      </div>
      {a.command && <pre className="ws-command-block">{a.command}</pre>}
      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button className="ws-btn" onClick={() => onDecide("deny")}>Deny</button>
        <button className="ws-btn primary" onClick={() => onDecide("allow")} autoFocus>Allow</button>
      </div>
    </div>
  );
}
