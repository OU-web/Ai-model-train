import React from "react";
import { StepsCard } from "./StepsCard";
import type { AgentEvent, Approval } from "./types";

export interface Sent { text: string; files: string[] }

interface Props {
  sent: Sent | null;
  events: AgentEvent[];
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
  const lastText = p.events.map((e) => e.type).lastIndexOf("assistant_text");
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 800, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ ...card, alignSelf: "flex-end", maxWidth: "80%", padding: "10px 14px", whiteSpace: "pre-wrap" }}>
          {p.sent.text}
          {p.sent.files.length > 0 && (
            <div className="ws-muted" style={{ marginTop: 6, fontSize: 12 }}>{p.sent.files.join(", ")}</div>
          )}
        </div>
        {p.elapsedSec != null && <div className="ws-muted" style={{ fontSize: 12 }}>Thought for {p.elapsedSec}s</div>}
        <StepsCard events={p.events} running={p.running} maxTurns={p.maxTurns} turn={p.turn} />
        {p.events.map((ev, i) => {
          if (ev.type === "assistant_text") {
            return (
              <p key={i} style={{ lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 }}>
                {ev.content}
                {p.running && i === lastText && <span aria-hidden="true">▍</span>}
              </p>
            );
          }
          if (ev.type === "tool_result" && ev.output) {
            return <pre key={i} className="ws-command-block">{ev.output}</pre>;
          }
          if (ev.type === "tool_denied") {
            return <div key={i} className="ws-muted" style={{ fontSize: 12 }}>Denied: {ev.tool_name || "tool"}</div>;
          }
          if (ev.type === "task_failed") {
            return <div key={i} className="ws-note err" role="alert">{ev.error || "Task failed."}</div>;
          }
          return null;
        })}
        {p.approval && <ApprovalCard a={p.approval} onDecide={p.onDecide} />}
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
