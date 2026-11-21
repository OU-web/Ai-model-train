import type { DashboardResponse } from "../../lib/api";
import { fmtDateTime, fmtInt, fmtUsd, partError } from "../../lib/format";
import { Card, Note, okPart } from "./shared";

export function SessionsCard({ part }: { part: DashboardResponse["pro_sessions"] | undefined }) {
  const s = okPart(part);
  const err = partError(part);

  return (
    <Card title="Claude Code sessions">
      {err ? (
        <Note>Could not read sessions: {err}</Note>
      ) : !s ? null : (
        <>
          <div className="ws-stats">
            <div className="ws-stat">
              <span>Sessions</span>
              <strong>{fmtInt(s.count)}</strong>
            </div>
            <div className="ws-stat">
              <span>Est. API value</span>
              <strong>{fmtUsd(s.est_api_value_usd)}</strong>
            </div>
            <div className="ws-stat">
              <span>Lines added</span>
              <strong>+{fmtInt(s.lines_added)}</strong>
            </div>
            <div className="ws-stat">
              <span>Lines removed</span>
              <strong>−{fmtInt(s.lines_removed)}</strong>
            </div>
          </div>
          {s.recent.length === 0 ? (
            <p className="ws-muted" style={{ marginTop: 12 }}>No Claude Code sessions in this range.</p>
          ) : (
            <ul className="ws-list" style={{ marginTop: 12 }}>
              {s.recent.slice(0, 5).map((row) => (
                <li key={row.session_id}>
                  {row.name || row.session_id} · {row.project} · {fmtDateTime(row.last_seen)}
                  {" · "}+{fmtInt(row.lines_added)} −{fmtInt(row.lines_removed)}
                  {" · "}{row.est_cost_usd != null ? `≈ ${fmtUsd(row.est_cost_usd)}` : "—"}
                </li>
              ))}
            </ul>
          )}
          <p className="ws-footnote">
            "≈" is Claude Code's estimate at API prices. You pay the flat Pro price.
          </p>
        </>
      )}
    </Card>
  );
}
