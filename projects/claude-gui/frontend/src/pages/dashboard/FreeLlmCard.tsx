import type { DashboardResponse } from "../../lib/api";
import { fmtInt, partError } from "../../lib/format";
import { Card, Note, okPart } from "./shared";

/** Reads one numeric field from the gateway analytics (typed unknown). Shows "—" when absent. */
function numField(obj: unknown, key: string): string {
  if (obj && typeof obj === "object") {
    const v = (obj as Record<string, unknown>)[key];
    if (typeof v === "number" && Number.isFinite(v)) return fmtInt(v);
  }
  return "—";
}

export function FreeLlmCard({ part }: { part: DashboardResponse["freellmapi"] | undefined }) {
  const g = okPart(part);
  const err = partError(part);

  return (
    <Card title="FreeLLMAPI gateway">
      {err ? (
        <Note>Could not check the gateway: {err}</Note>
      ) : !g ? null : (
        <>
          <div className="ws-stats">
            <div className="ws-stat">
              <span>Status</span>
              <strong>
                <span className={`ws-pill ${g.online ? "ok" : "err"}`}>
                  {g.online ? "Online" : "Offline"}
                </span>
              </strong>
            </div>
            <div className="ws-stat">
              <span>Latency</span>
              <strong>{g.latency_ms != null ? `${fmtInt(g.latency_ms)} ms` : "—"}</strong>
            </div>
          </div>
          <div className="ws-stats" style={{ marginTop: 12 }}>
            <div className="ws-stat">
              <span>Runs</span>
              <strong>{numField(g.analytics, "requests")}</strong>
            </div>
            <div className="ws-stat">
              <span>Tokens</span>
              <strong>{numField(g.analytics, "total_tokens")}</strong>
            </div>
          </div>
          {!g.online && <p className="ws-muted" style={{ marginTop: 12 }}>Gateway offline.</p>}
          <p className="ws-help">{g.url}</p>
        </>
      )}
    </Card>
  );
}
