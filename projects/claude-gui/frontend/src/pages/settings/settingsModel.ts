import type { AccountProbe, AppSettings } from "../../lib/api";

export type Draft = AppSettings;
export type Autonomy = Draft["agent"]["default_autonomy"];
export type Tone = "ok" | "warn" | "off";

/** Dotted field keys used for errors and for matching backend `loc` strings. */
export type FieldKey =
  | "agent.model" | "agent.default_autonomy" | "agent.max_turns" | "agent.daily_run_cap" | "agent.checkpoint_skip_mb"
  | "jarvis.model" | "jarvis.context_length" | "jarvis.keep_alive_min" | "jarvis.free_vram_for_resolve"
  | "usage.pro_price_inr" | "usage.calling_budget_inr" | "usage.warn_pct" | "usage.history_days"
  | "gateway_url";

export type Errors = Partial<Record<FieldKey, string>>;

export type SetField = <S extends keyof Draft>(section: S, key: string, value: unknown) => void;

export interface SectionCommon {
  draft: Draft;
  shown: (k: FieldKey) => string | undefined;
  setField: SetField;
}

export const FIELD_KEYS: FieldKey[] = [
  "agent.model", "agent.default_autonomy", "agent.max_turns", "agent.daily_run_cap", "agent.checkpoint_skip_mb",
  "jarvis.model", "jarvis.context_length", "jarvis.keep_alive_min", "jarvis.free_vram_for_resolve",
  "usage.pro_price_inr", "usage.calling_budget_inr", "usage.warn_pct", "usage.history_days",
  "gateway_url",
];

function getField(s: Draft, k: FieldKey): unknown {
  const [a, b] = k.split(".");
  if (!b) return (s as unknown as Record<string, unknown>)[a];
  return (s as unknown as Record<string, Record<string, unknown>>)[a][b];
}

export function changedCount(a: Draft, b: Draft): number {
  return FIELD_KEYS.filter((k) => getField(a, k) !== getField(b, k)).length;
}

const MODEL_AGENT = /^[A-Za-z0-9._:/-]{1,80}$/;
const MODEL_JARVIS = /^[A-Za-z0-9._:-]{1,80}$/;

function inRange(v: unknown, min: number, max: number): boolean {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

/** Client checks mirror the backend ranges. The backend stays the authority. */
export function validate(d: Draft): Errors {
  const e: Errors = {};
  if (!MODEL_AGENT.test(d.agent.model)) e["agent.model"] = "Use 1–80 letters, digits, . _ : / -";
  if (!inRange(d.agent.max_turns, 1, 200)) e["agent.max_turns"] = "Enter a whole number from 1 to 200";
  if (!inRange(d.agent.daily_run_cap, 1, 1000)) e["agent.daily_run_cap"] = "Enter a number from 1 to 1000";
  if (!inRange(d.agent.checkpoint_skip_mb, 1, 100)) e["agent.checkpoint_skip_mb"] = "Enter a number from 1 to 100";
  if (!MODEL_JARVIS.test(d.jarvis.model)) e["jarvis.model"] = "Use 1–80 letters, digits, . _ : -";
  if (!inRange(d.jarvis.context_length, 2048, 32768)) e["jarvis.context_length"] = "Enter a number from 2048 to 32768";
  if (!inRange(d.jarvis.keep_alive_min, 0, 120)) e["jarvis.keep_alive_min"] = "Enter a number from 0 to 120";
  if (d.usage.pro_price_inr !== null && !inRange(d.usage.pro_price_inr, 0, 100000))
    e["usage.pro_price_inr"] = "Enter a number from 0 to 100000, or leave empty";
  if (!inRange(d.usage.calling_budget_inr, 0, 1000)) e["usage.calling_budget_inr"] = "Enter a number from 0 to 1000";
  if (!inRange(d.usage.warn_pct, 50, 100)) e["usage.warn_pct"] = "Enter a number from 50 to 100";
  if (!inRange(d.usage.history_days, 7, 365)) e["usage.history_days"] = "Enter a number from 7 to 365";
  try {
    const u = new URL(d.gateway_url);
    if (u.protocol !== "http:" && u.protocol !== "https:") e.gateway_url = "Must be an http:// or https:// URL";
  } catch {
    e.gateway_url = "Must be a valid URL";
  }
  return e;
}

/** Backend 422 detail is "loc: msg; loc: msg". Map each loc to a field, else keep it as a banner line. */
export function parseServerErrors(message: string): { fields: Errors; rest: string[] } {
  const fields: Errors = {};
  const rest: string[] = [];
  for (const part of message.split("; ")) {
    const idx = part.indexOf(": ");
    const loc = idx >= 0 ? part.slice(0, idx).replace(/^body\./, "") : "";
    const msg = idx >= 0 ? part.slice(idx + 2) : part;
    const key = FIELD_KEYS.find((k) => k === loc);
    if (key) fields[key] = msg;
    else rest.push(part);
  }
  return { fields, rest };
}

export function accountLine(p: AccountProbe | undefined): { text: string; tone: Tone } {
  if (p?.reason === "not_logged_in") return { text: "Not logged in", tone: "off" };
  if (p?.reason === "probe_failed") return { text: "Probe failed (could not read claude auth status)", tone: "off" };
  if (!p || p.status !== "ok") return { text: "Unknown", tone: "off" };
  if (p.blocked) return { text: "Subscription login (blocked for the agent)", tone: "warn" };
  return { text: `Logged in${p.authMethod ? ` (${p.authMethod})` : ""}`, tone: "ok" };
}
