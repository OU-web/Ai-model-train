import type { SectionCommon } from "./settingsModel";
import { numOrNull } from "./parse";
import { Field, Section, StatusLine, Toggle, ariaFor, panelInput } from "./ui";

export function JarvisSection({ draft, shown, setField, models, modelsError }: SectionCommon & {
  models: string[];
  modelsError: string | null;
}) {
  const j = draft.jarvis;
  const modelErr = shown("jarvis.model");
  const ctxErr = shown("jarvis.context_length");
  const keepErr = shown("jarvis.keep_alive_min");
  const modelsLine = modelsError
    ? { tone: "warn" as const, text: `Ollama is not reachable: ${modelsError}` }
    : { tone: "ok" as const, text: `${models.length} local model${models.length === 1 ? "" : "s"} found` };

  return (
    <Section id="jarvis" title="Jarvis" sub="The local voice assistant model and how it stays loaded.">
      <Field id="jarvis-model" label="Model" help="Pick a local Ollama model or type its name." error={modelErr}>
        <input
          id="jarvis-model"
          style={panelInput}
          list="jarvis-model-options"
          value={j.model}
          onChange={(e) => setField("jarvis", "model", e.target.value)}
          {...ariaFor("jarvis-model", true, modelErr)}
        />
        <datalist id="jarvis-model-options">
          {models.map((m) => <option key={m} value={m} />)}
        </datalist>
        <StatusLine tone={modelsLine.tone} text={modelsLine.text} />
      </Field>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Field id="jarvis-context" label="Context length" help="2048 to 32768 tokens." error={ctxErr}>
          <input
            id="jarvis-context"
            type="number"
            style={panelInput}
            value={j.context_length}
            onChange={(e) => setField("jarvis", "context_length", numOrNull(e.target.value))}
            {...ariaFor("jarvis-context", true, ctxErr)}
          />
        </Field>
        <Field id="jarvis-keep-alive" label="Keep model loaded (min)" help="0 to 120. 0 unloads right away." error={keepErr}>
          <input
            id="jarvis-keep-alive"
            type="number"
            style={panelInput}
            value={j.keep_alive_min}
            onChange={(e) => setField("jarvis", "keep_alive_min", numOrNull(e.target.value))}
            {...ariaFor("jarvis-keep-alive", true, keepErr)}
          />
        </Field>
      </div>

      <Toggle
        label="Free VRAM before resolving"
        note="Unloads other GPU models before a resolve step."
        checked={j.free_vram_for_resolve}
        onChange={(v) => setField("jarvis", "free_vram_for_resolve", v)}
      />
    </Section>
  );
}
