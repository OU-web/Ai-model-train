import type { Autonomy, SectionCommon } from "./settingsModel";
import { numOrNull } from "./parse";
import { Field, Section, Toggle, ariaFor, helpText, panelInput } from "./ui";

const MODES: { id: Autonomy; label: string }[] = [
  { id: "ask", label: "Ask" },
  { id: "auto", label: "Auto" },
  { id: "unrestricted", label: "Unrestricted" },
];

export function AgentSection({ draft, shown, setField, setAutonomy }: SectionCommon & {
  setAutonomy: (v: Autonomy) => void;
}) {
  const a = draft.agent;
  const modelErr = shown("agent.model");
  const turnsErr = shown("agent.max_turns");
  const capErr = shown("agent.daily_run_cap");
  const skipErr = shown("agent.checkpoint_skip_mb");
  return (
    <Section id="agent" title="Coding agent" sub="Defaults for new runs. Autonomy can also change per session.">
      <Field id="agent-model" label="Model" help="Letters, digits, . _ : / - only." error={modelErr}>
        <input
          id="agent-model"
          style={panelInput}
          value={a.model}
          onChange={(e) => setField("agent", "model", e.target.value)}
          {...ariaFor("agent-model", true, modelErr)}
        />
      </Field>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span id="agent-autonomy-label" style={{ fontSize: 12.5, color: "#a3acba" }}>Default autonomy</span>
        <div role="group" aria-labelledby="agent-autonomy-label" className="ws-seg" style={{ alignSelf: "flex-start" }}>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={m.id === "unrestricted" ? "unrestricted" : undefined}
              aria-pressed={a.default_autonomy === m.id}
              onClick={() => setAutonomy(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div style={helpText}>Turning on Unrestricted asks for confirmation first.</div>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Field id="agent-max-turns" label="Max turns per run" help="1 to 200." error={turnsErr}>
          <input
            id="agent-max-turns"
            type="number"
            style={panelInput}
            value={a.max_turns}
            onChange={(e) => setField("agent", "max_turns", numOrNull(e.target.value))}
            {...ariaFor("agent-max-turns", true, turnsErr)}
          />
        </Field>
        <Field id="agent-daily-cap" label="Runs per day" help="1 to 1000." error={capErr}>
          <input
            id="agent-daily-cap"
            type="number"
            style={panelInput}
            value={a.daily_run_cap}
            onChange={(e) => setField("agent", "daily_run_cap", numOrNull(e.target.value))}
            {...ariaFor("agent-daily-cap", true, capErr)}
          />
        </Field>
        <Field id="agent-skip-mb" label="Skip checkpoint above (MB)" help="1 to 100. Larger files are not copied." error={skipErr}>
          <input
            id="agent-skip-mb"
            type="number"
            style={panelInput}
            value={a.checkpoint_skip_mb}
            onChange={(e) => setField("agent", "checkpoint_skip_mb", numOrNull(e.target.value))}
            {...ariaFor("agent-skip-mb", true, skipErr)}
          />
        </Field>
      </div>

      <Toggle
        label="Checkpoint before every run"
        note="Always on. Lets you undo changes to tracked files."
        checked
        disabled
      />
    </Section>
  );
}
