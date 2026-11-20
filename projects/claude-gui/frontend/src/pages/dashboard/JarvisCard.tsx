import { useState } from "react";
import { api, type DashboardResponse } from "../../lib/api";
import { errorText, fmtInt, partError } from "../../lib/format";
import { Card, DayBars, Note, okPart } from "./shared";

export function JarvisCard({
  part,
  onChanged,
}: {
  part: DashboardResponse["jarvis"] | undefined;
  onChanged: () => void;
}) {
  const [unloading, setUnloading] = useState<string | null>(null);
  const [unloadError, setUnloadError] = useState<string | null>(null);
  const j = okPart(part);
  const err = partError(part);

  async function freeVram(model: string) {
    setUnloading(model);
    setUnloadError(null);
    try {
      await api.jarvisUnload(model);
      onChanged();
    } catch (e) {
      setUnloadError(errorText(e));
    } finally {
      setUnloading(null);
    }
  }

  return (
    <Card title="Jarvis">
      {err ? (
        <Note>Ollama not running or unreachable: {err}</Note>
      ) : !j ? null : (
        <>
          {j.loaded_models.length === 0 ? (
            <p className="ws-muted">No model loaded.</p>
          ) : (
            <ul className="ws-list">
              {j.loaded_models.map((m) => (
                <li key={m.name} className="ws-head-actions" style={{ justifyContent: "space-between" }}>
                  <span>
                    <code>{m.name}</code>
                    {m.size_vram_mb != null && <span className="ws-muted"> · {fmtInt(m.size_vram_mb)} MB VRAM</span>}
                  </span>
                  <button
                    className="ws-btn small"
                    aria-label={`Free VRAM: ${m.name}`}
                    onClick={() => freeVram(m.name)}
                    disabled={unloading !== null}
                  >
                    {unloading === m.name ? "Freeing…" : "Free VRAM"}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {unloadError && <Note>{unloadError}</Note>}
          <div style={{ marginTop: 14 }}>
            <DayBars days={j.output_tokens_per_day} label="Jarvis output tokens per day" />
          </div>
        </>
      )}
    </Card>
  );
}
