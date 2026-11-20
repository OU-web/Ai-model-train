import type { SettingsStatus } from "../../lib/api";
import { accountLine } from "./settingsModel";
import { Field, Section, StatusLine, ariaFor, ghostButton, helpText, panelInput } from "./ui";

export function AccountsSection({ status, statusError, checking, gatewayUrl, onRecheck }: {
  status: SettingsStatus | null;
  statusError: string | null;
  checking: boolean;
  gatewayUrl: string;
  onRecheck: () => void;
}) {
  const rows = [
    { label: "Claude Pro", note: "Used by claude-pro in your terminal", probe: status?.pro },
    { label: "FreeLLMAPI", note: "Free models through the local gateway", probe: status?.free },
  ];
  return (
    <Section id="accounts" title="Accounts" sub="Who the agent and Jarvis run as. Keys are never stored here.">
      {statusError && <div role="alert" style={{ fontSize: 12.5, color: "#e5534b" }}>{statusError}</div>}
      {rows.map((r) => {
        const line = accountLine(r.probe);
        return (
          <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ minWidth: 0 }}>
              <div>{r.label}</div>
              <div style={helpText}>{r.note}</div>
            </div>
            <StatusLine tone={line.tone} text={line.text} />
          </div>
        );
      })}
      <Field id="gateway-url" label="Gateway URL" help="Read-only here. It is set in the gateway config.">
        <input id="gateway-url" style={panelInput} value={gatewayUrl} readOnly {...ariaFor("gateway-url", true)} />
      </Field>
      <div>
        <button type="button" style={ghostButton} onClick={onRecheck} disabled={checking}>
          {checking ? "Checking…" : "Check again"}
        </button>
      </div>
    </Section>
  );
}
