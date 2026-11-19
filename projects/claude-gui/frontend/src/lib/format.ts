/** Small formatting and error helpers shared by the workspace pages. */

export function errorText(e: unknown): string {
  return e instanceof Error && e.message ? e.message : "Request failed";
}

/** A dashboard part is either data or `{error: "<ExceptionType>"}`. Returns the error name or null. */
export function partError(part: unknown): string | null {
  if (part && typeof part === "object" && !Array.isArray(part)) {
    const err = (part as { error?: unknown }).error;
    if (typeof err === "string") return err;
  }
  return null;
}

export function fmtInt(n: number | null | undefined): string {
  return n == null || Number.isNaN(n) ? "—" : Math.round(n).toLocaleString("en-US");
}

export function fmtUsd(n: number | null | undefined): string {
  return n == null || Number.isNaN(n) ? "—" : `$${n.toFixed(2)}`;
}

/** Backend timestamps are Unix seconds. */
export function fmtTime(ts: number | null | undefined): string {
  if (ts == null) return "—";
  return new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function fmtDateTime(ts: number | null | undefined): string {
  if (ts == null) return "—";
  return new Date(ts * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Meter tone: accent below 70%, warning from 70%, error from 90%. */
export function meterTone(pct: number): "ok" | "warn" | "err" {
  return pct >= 90 ? "err" : pct >= 70 ? "warn" : "ok";
}

export function clampPct(n: number): number {
  return Math.min(100, Math.max(0, n));
}
