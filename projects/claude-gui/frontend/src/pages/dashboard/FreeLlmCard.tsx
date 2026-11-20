import type { DashboardResponse } from "../../lib/api";
import { fmtInt, partError } from "../../lib/format";
import { Card, Note, okPart } from "./shared";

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
          {!g.online && <p className="ws-muted" style={{ marginTop: 12 }}>Gateway offline.</p>}
          <p className="ws-help">{g.url}</p>
        </>
      )}
    </Card>
  );
}
