import { useId } from "react";
import type { UsageDay, WindowView } from "../../lib/api";
import { clampPct, fmtInt, meterTone, partError } from "../../lib/format";

/** A dashboard part is its data, or {error: "<ExceptionType>"}. Returns the data or null. */
export function okPart<T>(p: T | { error: string } | undefined | null): T | null {
  if (p == null || partError(p)) return null;
  return p as T;
}

export function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function sumDays(days: UsageDay[]): number {
  return days.reduce((a, d) => a + (d.value || 0), 0);
}

export function Card({ title, wide, children }: { title: string; wide?: boolean; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className={`ws-card${wide ? " wide" : ""}`} aria-labelledby={id}>
      <div className="ws-card-head">
        <h2 id={id}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <p className="ws-note err" role="status">{children}</p>;
}

/** Meter with role="meter". Accent below 70%, warning from 70%, error from 90%. */
export function Meter({ label, pct, detail }: { label: string; pct: number; detail?: string }) {
  const v = clampPct(pct);
  const rounded = Math.round(v);
  const tone = meterTone(v);
  return (
    <div className={`ws-meter${tone === "ok" ? "" : ` ${tone}`}`}>
      <div className="ws-meter-top">
        <span>{label}</span>
        <b>{rounded}%</b>
      </div>
      <div
        className="ws-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        aria-valuetext={detail ? `${rounded}%, ${detail}` : `${rounded}%`}
      >
        <div className="ws-fill" style={{ width: `${v}%` }} />
      </div>
      {tone !== "ok" && <span className="ws-meter-tag">{tone === "err" ? "At limit" : "Near limit"}</span>}
      {detail && <span className="ws-help">{detail}</span>}
    </div>
  );
}

export function WindowMeter({ label, w }: { label: string; w: WindowView }) {
  if (w.state === "reset") {
    return (
      <div className="ws-meter">
        <div className="ws-meter-top">
          <span>{label}</span>
          <b>Reset</b>
        </div>
        <p className="ws-muted">Window reset: send a message in claude-pro to refresh</p>
      </div>
    );
  }
  if (w.state === "unknown" || w.used_pct == null) {
    return (
      <div className="ws-meter">
        <div className="ws-meter-top">
          <span>{label}</span>
          <b>—</b>
        </div>
        <p className="ws-muted">Unknown</p>
      </div>
    );
  }
  return (
    <Meter
      label={label}
      pct={w.used_pct}
      detail={w.reset_in_s != null ? `resets in ${fmtDuration(w.reset_in_s)}` : undefined}
    />
  );
}

/** Plain SVG bars, max 24px wide, 4px rounded tops. The last bar is today. */
export function DayBars({ days, label }: { days: UsageDay[]; label: string }) {
  if (days.length === 0) return <p className="ws-muted">No data for this range.</p>;
  const H = 76;
  const BASE = 70;
  const BAR_W = 24;
  const GAP = 8;
  const W = days.length * (BAR_W + GAP) - GAP;
  const max = Math.max(1, ...days.map((d) => d.value || 0));

  const barPath = (x: number, y: number, w: number, h: number) => {
    const r = Math.min(4, h, w / 2);
    return `M${x},${y + h} V${y + r} A${r},${r} 0 0 1 ${x + r},${y} H${x + w - r} A${r},${r} 0 0 1 ${x + w},${y + r} V${y + h} Z`;
  };

  return (
    <figure className="ws-spark">
      <div style={{ overflowX: "auto" }}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} style={{ maxWidth: "100%", height: H }}>
          {days.map((d, i) => {
            const v = d.value || 0;
            if (v <= 0) return null;
            const x = i * (BAR_W + GAP);
            const h = Math.max(2, (v / max) * (BASE - 4));
            const isToday = i === days.length - 1;
            return (
              <path key={d.day} className={`ws-spark-bar${isToday ? " today" : ""}`} d={barPath(x, BASE - h, BAR_W, h)}>
                <title>{`${d.day}: ${fmtInt(v)} tokens`}</title>
              </path>
            );
          })}
        </svg>
      </div>
      <figcaption>Total: {fmtInt(sumDays(days))} tokens</figcaption>
      <table className="ws-sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Tokens</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{fmtInt(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
