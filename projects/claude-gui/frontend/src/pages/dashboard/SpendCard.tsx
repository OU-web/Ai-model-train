import type { DashboardResponse } from "../../lib/api";
import { fmtInt, fmtUsd, partError } from "../../lib/format";
import { Card, DayBars, Note, okPart, sumDays } from "./shared";

export function SpendCard({ part }: { part: DashboardResponse["spend"] | undefined }) {
  const s = okPart(part);
  const err = partError(part);

  return (
    <Card title="Spend">
      {err ? (
        <Note>Could not read spend: {err}</Note>
      ) : !s ? null : (
        <>
          <div className="ws-stats">
            <div className="ws-stat">
              <span>Claude Pro plan</span>
              <strong>{s.pro_price_inr != null ? `₹${fmtInt(s.pro_price_inr)}` : "—"}</strong>
            </div>
            <div className="ws-stat">
              <span>Calling budget cap</span>
              <strong>{s.calling_budget_inr != null ? `₹${fmtInt(s.calling_budget_inr)}` : "—"}</strong>
            </div>
            <div className="ws-stat">
              <span>Agent output tokens</span>
              <strong>{fmtInt(sumDays(s.agent_output_tokens_per_day))}</strong>
            </div>
            <div className="ws-stat">
              <span>Claude Code, estimated API value (USD)</span>
              <strong>{fmtUsd(s.pro_sessions_est_api_value_usd)}</strong>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <DayBars days={s.agent_output_tokens_per_day} label="Agent output tokens per day" />
          </div>
          {s.calling_budget_inr != null && (
            <p className="ws-footnote">
              Calling budget cap: ₹{s.calling_budget_inr} (INR, set in Settings). Calls stop at the cap.
              A warning appears at the warning level set in Settings. The USD value is an estimate, not a bill.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
