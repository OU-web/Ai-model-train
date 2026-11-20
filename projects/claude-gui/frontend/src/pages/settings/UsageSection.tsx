import type { SettingsStatus } from "../../lib/api";
import type { SectionCommon } from "./settingsModel";
import { numOrNull } from "./parse";
import { Field, Section, StatusLine, ariaFor, ghostButton, helpText, panelInput } from "./ui";

export function UsageSection({ draft, shown, setField, status, checking, onRecheck }: SectionCommon & {
  status: SettingsStatus | null;
  checking: boolean;
  onRecheck: () => void;
}) {
  const u = draft.usage;
  const priceErr = shown("usage.pro_price_inr");
  const budgetErr = shown("usage.calling_budget_inr");
  const warnErr = shown("usage.warn_pct");
  const histErr = shown("usage.history_days");
  const bridge = status?.bridge;
  const bridgeLine = bridge?.installed
    ? { tone: "ok" as const, text: bridge.updated_at ? `Installed. Last updated ${new Date(bridge.updated_at * 1000).toLocaleString()}` : "Installed" }
    : { tone: "warn" as const, text: "Not installed" };

  return (
    <Section id="usage" title="Usage and budget" sub="Used to estimate spend and warn before the budget runs out.">
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Field id="usage-price" label="Pro plan price (INR / month)" help="Leave empty if you do not pay for Pro." error={priceErr}>
          <input
            id="usage-price"
            type="number"
            style={panelInput}
            value={u.pro_price_inr ?? ""}
            onChange={(e) => setField("usage", "pro_price_inr", e.target.value.trim() === "" ? null : numOrNull(e.target.value))}
            {...ariaFor("usage-price", true, priceErr)}
          />
        </Field>
        <Field id="usage-budget" label="Calling budget (INR / month)" help="0 to 1000." error={budgetErr}>
          <input
            id="usage-budget"
            type="number"
            style={panelInput}
            value={u.calling_budget_inr}
            onChange={(e) => setField("usage", "calling_budget_inr", numOrNull(e.target.value))}
            {...ariaFor("usage-budget", true, budgetErr)}
          />
        </Field>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Field id="usage-warn" label="Warn at (% of budget)" help="50 to 100." error={warnErr}>
          <input
            id="usage-warn"
            type="number"
            style={panelInput}
            value={u.warn_pct}
            onChange={(e) => setField("usage", "warn_pct", numOrNull(e.target.value))}
            {...ariaFor("usage-warn", true, warnErr)}
          />
        </Field>
        <Field id="usage-history" label="Keep history (days)" help="7 to 365." error={histErr}>
          <input
            id="usage-history"
            type="number"
            style={panelInput}
            value={u.history_days}
            onChange={(e) => setField("usage", "history_days", numOrNull(e.target.value))}
            {...ariaFor("usage-history", true, histErr)}
          />
        </Field>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <div>Usage bridge</div>
          <div style={helpText}>Reads Claude usage from the local bridge install.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <StatusLine tone={bridgeLine.tone} text={bridgeLine.text} />
          <button type="button" style={ghostButton} onClick={onRecheck} disabled={checking}>
            {checking ? "Checking…" : "Check again"}
          </button>
        </div>
      </div>
    </Section>
  );
}
