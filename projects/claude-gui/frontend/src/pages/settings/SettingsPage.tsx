import { useSettings } from "./useSettings";
import { AccountsSection } from "./AccountsSection";
import { AgentSection } from "./AgentSection";
import { JarvisSection } from "./JarvisSection";
import { UsageSection } from "./UsageSection";
import { IntegrationsSection } from "./IntegrationsSection";
import { SecuritySection } from "./SecuritySection";
import { SaveBar } from "./SaveBar";
import { UnrestrictedDialog } from "./UnrestrictedDialog";
import { ghostButton } from "./ui";

const NAV = [
  { id: "accounts", label: "Accounts" },
  { id: "agent", label: "Coding agent" },
  { id: "jarvis", label: "Jarvis" },
  { id: "usage", label: "Usage and budget" },
  { id: "integrations", label: "Integrations" },
  { id: "security", label: "Security" },
];

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function SettingsPage() {
  const s = useSettings();
  const { draft, status } = s;

  if (draft === null) {
    return (
      <div style={{ padding: 24, color: s.loadError ? "#e5534b" : "#a3acba" }}>
        {s.loadError ? `Could not load settings: ${s.loadError}` : "Loading settings…"}
      </div>
    );
  }

  const common = { draft, shown: s.shown, setField: s.setField };

  return (
    <div className="ws-main" style={{ padding: "24px 24px 96px", display: "flex", flexDirection: "column", gap: 20 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>Settings</h1>
        <button
          type="button"
          style={ghostButton}
          onClick={() => void s.reset()}
          onBlur={() => s.setResetArmed(false)}
          disabled={s.resetting}
        >
          {s.resetting ? "Resetting…" : s.resetArmed ? "Confirm reset to defaults" : "Reset to defaults"}
        </button>
      </header>

      <nav aria-label="Settings sections" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {NAV.map((n) => (
          <button key={n.id} type="button" style={ghostButton} onClick={() => jumpTo(n.id)}>
            {n.label}
          </button>
        ))}
      </nav>

      {s.banner && (
        <div className={`ws-banner ${s.banner.tone}`} role={s.banner.tone === "danger" ? "alert" : "status"}>
          {s.banner.text}
        </div>
      )}

      <AccountsSection
        status={status}
        statusError={s.statusError}
        checking={s.checking}
        gatewayUrl={draft.gateway_url}
        onRecheck={() => void s.loadStatus()}
      />
      <AgentSection {...common} setAutonomy={s.setAutonomy} />
      <JarvisSection
        {...common}
        models={status?.ollama_models ?? []}
        modelsError={status?.ollama_error ?? null}
      />
      <UsageSection
        {...common}
        status={status}
        checking={s.checking}
        onRecheck={() => void s.loadStatus()}
      />
      <IntegrationsSection />
      <SecuritySection />

      <SaveBar dirty={s.dirty} saving={s.saving} onDiscard={s.discard} onSave={() => void s.save()} />
      <UnrestrictedDialog
        open={s.unrestrictedOpen}
        onCancel={() => s.setUnrestrictedOpen(false)}
        onConfirm={s.confirmUnrestricted}
      />
    </div>
  );
}
