import React from "react";
import { Check, CornerDownRight, Loader2 } from "lucide-react";
import type { AgentEvent } from "./types";

interface Props {
  events: AgentEvent[];
  running: boolean;
  maxTurns: number;
  turn: number;
}

const card: React.CSSProperties = {
  background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: 12,
};

/** One row per tool call. A row is done once a result or denial follows it in the stream. */
export function StepsCard({ events, running, maxTurns, turn }: Props) {
  const steps = events.map((e, i) => ({ e, i })).filter((x) => x.e.type === "tool_use");
  if (steps.length === 0) return null;
  const finished = (i: number) =>
    events.slice(i + 1).some((e) => e.type === "tool_result" || e.type === "tool_denied");
  const current = Math.max(turn, steps.length);

  return (
    <section style={{ ...card, padding: 12, fontSize: 13 }} aria-label="Steps">
      <div className="ws-muted" style={{ fontSize: 11, letterSpacing: ".08em", marginBottom: 8 }}>
        {running ? `WORKING · STEP ${current} OF ${maxTurns}` : `STEPS · ${steps.length}`}
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6 }}>
        {steps.map(({ e, i }) => {
          const done = finished(i);
          return (
            <li key={i} style={{ display: "flex", gap: 8, alignItems: "baseline", minWidth: 0 }}>
              {done
                ? <Check size={14} aria-label="done" />
                : running
                  ? <Loader2 size={14} className="ws-spin" aria-label="running" />
                  : <CornerDownRight size={14} aria-label="not finished" />}
              <span>{e.tool_name || "tool"}</span>
              <span className="ws-mono ws-muted" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {e.command || e.description || ""}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
