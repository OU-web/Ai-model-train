import type { DashboardResponse } from "../../lib/api";
import { fmtInt, partError } from "../../lib/format";
import { Card, Meter, Note, okPart } from "./shared";

export function PcCard({ part }: { part: DashboardResponse["pc"] | undefined }) {
  const pc = okPart(part);
  const err = partError(part);

  return (
    <Card title="This PC">
      {err ? (
        <Note>Could not read system metrics: {err}</Note>
      ) : !pc ? null : (
        <>
          {pc.cpu_percent != null ? (
            <Meter label="CPU" pct={pc.cpu_percent} />
          ) : (
            <p className="ws-muted">CPU unavailable</p>
          )}
          <div style={{ height: 12 }} />
          {pc.memory_percent != null ? (
            <Meter
              label="RAM"
              pct={pc.memory_percent}
              detail={pc.memory_used_mb != null && pc.memory_total_mb != null
                ? `${(pc.memory_used_mb / 1024).toFixed(1)} of ${(pc.memory_total_mb / 1024).toFixed(1)} GB`
                : undefined}
            />
          ) : (
            <p className="ws-muted">RAM unavailable</p>
          )}
          <div style={{ height: 12 }} />
          {pc.gpu_memory_percent != null ? (
            <Meter label="GPU memory" pct={pc.gpu_memory_percent} detail={pc.gpu_name ?? undefined} />
          ) : (
            <p className="ws-muted">No GPU metrics. pynvml is not installed or no NVIDIA GPU was detected.</p>
          )}
          {pc.gpu_temperature_c != null && (
            <p className="ws-help">GPU temperature {fmtInt(pc.gpu_temperature_c)} °C</p>
          )}
          {pc.ollama_vram_mb != null && (
            <p className="ws-help">Ollama VRAM {fmtInt(pc.ollama_vram_mb)} MB</p>
          )}
        </>
      )}
    </Card>
  );
}
