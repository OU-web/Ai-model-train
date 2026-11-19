import React, { useCallback, useEffect, useId, useMemo, useState } from "react";
import { api, type AccountProbe, type AppSettings, type SettingsStatus } from "../lib/api";
import { errorText } from "../lib/format";

type Draft = AppSettings;

/** Dotted field keys used for errors and for matching backend `loc` strings. */
type FieldKey =
  | "agent.model" | "agent.default_autonomy" | "agent.max_turns" | "agent.daily_run_cap" | "agent.checkpoint_skip_mb"
  | "jarvis.model" | "jarvis.context_length" | "jarvis.keep_alive_min" | "jarvis.free_vram_for_resolve"
  | "usage.pro_price_inr" | "usage.calling_budget_inr" | "usage.warn_pct" | "usage.history_days"
  | "gateway_url";

const FIELD_KEYS: FieldKey[] = [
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

function flatten(s: Draft): Record<FieldKey, unknown> {
  const out = {} as Record<FieldKey, unknown>;
  for (const k of FIELD_KEYS) out[k] = getField(s, k);
  return out;
}

function changedCount(a: Draft, b: Draft): number {
  const fa = flatten(a);
  const fb = flatten(b);
  return FIELD_KEYS.filter((k) => fa[k] !== fb[k]).length;
}

const MODEL_AGENT = /^[A-Za-z0-9._:/-]{1,80}$/;
const MODEL_JARVIS = /^[A-Za-z0-9._:-]{1,80}$/;

function inRange(v: unknown, min: number, max: number): boolean {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
}

/** Client checks mirror the backend ranges. The backend stays the authority. */
function validate(d: Draft): Partial<Record<FieldKey, string>> {
  const e: Partial<Record<FieldKey, string>> = {};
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
function parseServerErrors(message: string): { fields: Partial<Record<FieldKey, string>>; rest: string[] } {
  const fields: Partial<Record<FieldKey, string>> = {};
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

function accountLine(p: AccountProbe | undefined): { text: string; tone: "ok" | "warn" | "off" } {
  if (p?.reason === "not_logged_in") return { text: "Not logged in", tone: "off" };
  if (p?.reason === "probe_failed") return { text: "Probe failed (could not read claude auth status)", tone: "off" };
  if (!p || p.status !== "ok") return { text: "Unknown", tone: "off" };
  if (p.blocked) return { text: "Subscription login (blocked for the agent)", tone: "warn" };
  return { text: `Logged in${p.authMethod ? ` (${p.authMethod})` : ""}`, tone: "ok" };
}

function Field({
  id, label, help, error, children,
}: { id: string; label: string; help?: string; error?: string; children: React.ReactNode }) {
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  return (
    <div className="ws-row">
      <div>
        <label className="ws-label" htmlFor={id}>{label}</label>
        {help && <div id={helpId} className="ws-help">{help}</div>}
      </div>
      <div>
        {children}
        {error && <div id={errId} className="ws-field-error" role="alert">{error}</div>}
      </div>
    </div>
  );
}

function fieldProps(id: string, error: string | undefined, hasHelp: boolean) {
  const describedBy = [hasHelp ? `${id}-help` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return { id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };
}

function Switch({ id, label, checked, onChange, disabled }: {
  id: string; label: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean;
}) {
  return (
    <label className="ws-switch" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function UnrestrictedDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="ws-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="ws-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Make Unrestricted the default?</h2>
        <p>
          New coding-agent tasks will run Bash commands and edit files without asking. The deny-list is a
          pattern filter, not a sandbox. Checkpoints only cover tracked files in the project.
        </p>
        <div className="ws-dialog-actions">
          <button className="ws-btn" onClick={onCancel} autoFocus>Keep current default</button>
          <button className="ws-btn danger" onClick={onConfirm}>Make Unrestricted default</button>
        </div>
      </div>
    </div>
  );
}

export function Settings() {
  const [saved, setSaved] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ tone: "danger" | "info"; text: string } | null>(null);
  const [serverErrors, setServerErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  // Set once the user confirms Unrestricted, or if it was already the saved default.
  const [ackUnrestricted, setAckUnrestricted] = useState(false);
  const [unrestrictedOpen, setUnrestrictedOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadStatus = useCallback(async () => {
    setChecking(true);
    try {
      setStatus(await api.settingsStatus());
      setStatusError(null);
    } catch (e) {
      setStatusError(errorText(e));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    api.settings()
      .then((s) => {
        setSaved(s);
        setDraft(s);
        setAckUnrestricted(s.agent.default_autonomy === "unrestricted");
      })
      .catch((e) => setLoadError(errorText(e)));
    void loadStatus();
  }, [loadStatus]);

  const errors = useMemo(() => (draft ? { ...validate(draft), ...serverErrors } : {}), [draft, serverErrors]);
  const shownError = (k: FieldKey) => (showErrors ? errors[k] : undefined);

  if (loadError) {
    return <div className="ws-banner danger" role="alert">Could not load settings: {loadError}</div>;
  }
  if (!saved || !draft) {
    return <p className="ws-muted" role="status">Loading settings…</p>;
  }

  const dirty = changedCount(saved, draft);
  const setField = <S extends keyof Draft>(section: S, key: string, value: unknown) => {
    setDraft((d) => (d ? { ...d, [section]: { ...(d[section] as object), [key]: value } } : d));
    setServerErrors({});
    setBanner(null);
    setResetArmed(false);
  };
  const setUsage = (key: keyof Draft["usage"], value: unknown) => {
    setDraft((d) => (d ? { ...d, usage: { ...d.usage, [key]: value } } : d));
    setServerErrors({});
    setBanner(null);
  };
  const setAutonomy = (value: Draft["agent"]["default_autonomy"]) => {
    if (value === "unrestricted" && !ackUnrestricted) {
      setUnrestrictedOpen(true);
      return;
    }
    setField("agent", "default_autonomy", value);
  };

  const discard = () => {
    setDraft(saved);
    setServerErrors({});
    setShowErrors(false);
    setBanner(null);
  };

  async function save() {
    if (!draft) return;
    setShowErrors(true);
    const local = validate(draft);
    if (Object.keys(local).length > 0) {
      setBanner({ tone: "danger", text: "Fix the highlighted fields before saving." });
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const body = { ...draft, confirm_unrestricted: ackUnrestricted };
      const res = await api.saveSettings(body);
      setSaved(res);
      setDraft(res);
      setServerErrors({});
      setShowErrors(false);
      setBanner({ tone: "info", text: "Settings saved." });
    } catch (e) {
      const msg = errorText(e);
      const { fields, rest } = parseServerErrors(msg);
      setServerErrors(fields);
      setShowErrors(true);
      setBanner({
        tone: "danger",
        text: rest.length ? `Could not save: ${rest.join("; ")}` : Object.keys(fields).length ? "Some values were rejected. See the fields below." : `Could not save: ${msg}`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetting(true);
    try {
      const res = await api.resetSettings();
      setSaved(res);
      setDraft(res);
      setAckUnrestricted(false);
      setServerErrors({});
      setShowErrors(false);
      setBanner({ tone: "info", text: "Settings reset to defaults." });
    } catch (e) {
      setBanner({ tone: "danger", text: `Could not reset: ${errorText(e)}` });
    } finally {
      setResetting(false);
      setResetArmed(false);
    }
  }

  const a = draft.agent;
  const j = draft.jarvis;
  const u = draft.usage;
  const pro = accountLine(status?.pro);
  const free = accountLine(status?.free);
  const models = status?.ollama_models ?? [];

  return (
    <div className="ws-settings">
      <div className="ws-page-head">
        <h1>Settings</h1>
        <div className="ws-head-actions">
          <button className="ws-btn small" onClick={reset} disabled={resetting}>
            {resetArmed ? "Confirm reset to defaults" : "Reset to defaults"}
          </button>
          {resetArmed && <button className="ws-btn small" onClick={() => setResetArmed(false)}>Cancel</button>}
        </div>
      </div>

      {banner && (
        <div className={`ws-banner ${banner.tone}`} role={banner.tone === "danger" ? "alert" : "status"}>
          {banner.text}
        </div>
      )}

      <section className="ws-section" aria-labelledby="sec-accounts">
        <h2 id="sec-accounts">Accounts</h2>
        <p className="ws-muted">Read from the local Claude login. Keys and tokens are never shown here.</p>
        <div className="ws-row">
          <div className="ws-label">Claude Pro (claude-pro)</div>
          <div className="ws-status-line"><span className={`ws-dot ${pro.tone}`} aria-hidden="true" />{pro.text}</div>
        </div>
        <div className="ws-row">
          <div className="ws-label">Claude free (claude)</div>
          <div className="ws-status-line"><span className={`ws-dot ${free.tone}`} aria-hidden="true" />{free.text}</div>
        </div>
        <div className="ws-row">
          <div className="ws-label">Statusline bridge</div>
          <div>
            <div className="ws-status-line">
              <span className={`ws-dot ${status?.bridge.installed ? "ok" : "off"}`} aria-hidden="true" />
              {status ? (status.bridge.installed ? "Installed" : "Not installed") : "Checking…"}
              {status?.bridge.updated_at ? ` · updated ${new Date(status.bridge.updated_at * 1000).toLocaleString()}` : ""}
            </div>
            <button className="ws-btn small" onClick={loadStatus} disabled={checking} style={{ marginTop: 8 }}>
              {checking ? "Checking…" : "Check again"}
            </button>
            {statusError && <div className="ws-field-error" role="alert">{statusError}</div>}
          </div>
        </div>
      </section>

      <section className="ws-section" aria-labelledby="sec-agent">
        <h2 id="sec-agent">Coding agent</h2>
        <p>Runs go through the FreeLLMAPI gateway.</p>
        <Field id="model" label="Model" help="Model name sent to the gateway. 'auto' lets the gateway choose." error={shownError("agent.model")}>
          <input className="ws-input" type="text" {...fieldProps("model", shownError("agent.model"), true)}
            value={a.model} onChange={(e) => setField("agent", "model", e.target.value)} />
        </Field>
        <Field id="autonomy" label="Default autonomy" help="How new tasks ask before acting. Unrestricted asks for confirmation first.">
          <div className="ws-seg" role="group" aria-label="Default autonomy">
            {(["ask", "auto", "unrestricted"] as const).map((m) => (
              <button key={m} className={m === "unrestricted" ? "unrestricted" : undefined}
                aria-pressed={a.default_autonomy === m} onClick={() => setAutonomy(m)}>
                {m === "ask" ? "Ask" : m === "auto" ? "Auto" : "Unrestricted"}
              </button>
            ))}
          </div>
        </Field>
        <Field id="turns" label="Max turns per task" help="Stops a task after this many agent steps. 1 to 200." error={shownError("agent.max_turns")}>
          <input className="ws-input" type="number" min={1} max={200} {...fieldProps("turns", shownError("agent.max_turns"), true)}
            value={a.max_turns} onChange={(e) => setField("agent", "max_turns", Number(e.target.value))} />
        </Field>
        <Field id="cap" label="Daily run cap" help="Maximum coding-agent runs per day. 1 to 1000." error={shownError("agent.daily_run_cap")}>
          <input className="ws-input" type="number" min={1} max={1000} {...fieldProps("cap", shownError("agent.daily_run_cap"), true)}
            value={a.daily_run_cap} onChange={(e) => setField("agent", "daily_run_cap", Number(e.target.value))} />
        </Field>
        <Field id="skip" label="Skip checkpoints above (MB)" help="Projects with larger files skip the checkpoint. 1 to 100." error={shownError("agent.checkpoint_skip_mb")}>
          <input className="ws-input" type="number" min={1} max={100} {...fieldProps("skip", shownError("agent.checkpoint_skip_mb"), true)}
            value={a.checkpoint_skip_mb} onChange={(e) => setField("agent", "checkpoint_skip_mb", Number(e.target.value))} />
        </Field>
        <Field id="ckpt" label="Git checkpoints">
          <Switch id="ckpt" label="On (always, for projects in projects/)" checked disabled />
        </Field>
      </section>

      <section className="ws-section" aria-labelledby="sec-jarvis">
        <h2 id="sec-jarvis">Jarvis</h2>
        <Field id="jmodel" label="Model" help="Local Ollama model. Suggestions come from installed models." error={shownError("jarvis.model")}>
          <input className="ws-input" type="text" list="ollama-models" {...fieldProps("jmodel", shownError("jarvis.model"), true)}
            value={j.model} onChange={(e) => setField("jarvis", "model", e.target.value)} />
          <datalist id="ollama-models">
            {models.map((m) => <option key={m} value={m} />)}
          </datalist>
          {status?.ollama_error && <div className="ws-help">Ollama unreachable: {status.ollama_error}</div>}
        </Field>
        <Field id="ctx" label="Context length (tokens)" help="2048 to 32768." error={shownError("jarvis.context_length")}>
          <input className="ws-input" type="number" min={2048} max={32768} step={256} {...fieldProps("ctx", shownError("jarvis.context_length"), true)}
            value={j.context_length} onChange={(e) => setField("jarvis", "context_length", Number(e.target.value))} />
        </Field>
        <Field id="keep" label="Keep model loaded (minutes)" help="0 to 120. Zero unloads right after each reply." error={shownError("jarvis.keep_alive_min")}>
          <input className="ws-input" type="number" min={0} max={120} {...fieldProps("keep", shownError("jarvis.keep_alive_min"), true)}
            value={j.keep_alive_min} onChange={(e) => setField("jarvis", "keep_alive_min", Number(e.target.value))} />
        </Field>
        <Field id="vram" label="Free VRAM for resolve">
          <Switch id="vram" label="Unload Jarvis before a resolve run"
            checked={j.free_vram_for_resolve} onChange={(v) => setField("jarvis", "free_vram_for_resolve", v)} />
        </Field>
      </section>

      <section className="ws-section" aria-labelledby="sec-usage">
        <h2 id="sec-usage">Usage and budget</h2>
        <Field id="price" label="Claude Pro price (INR per month)" help="Used only for the value estimate. Leave empty if unknown." error={shownError("usage.pro_price_inr")}>
          <input className="ws-input" type="number" min={0} max={100000} {...fieldProps("price", shownError("usage.pro_price_inr"), true)}
            value={u.pro_price_inr ?? ""}
            onChange={(e) => setUsage("pro_price_inr", e.target.value === "" ? null : Number(e.target.value))} />
        </Field>
        <Field id="callcap" label="Calling budget (INR)" help="Calls stop at this cap. 0 to 1000." error={shownError("usage.calling_budget_inr")}>
          <input className="ws-input" type="number" min={0} max={1000} {...fieldProps("callcap", shownError("usage.calling_budget_inr"), true)}
            value={u.calling_budget_inr} onChange={(e) => setUsage("calling_budget_inr", Number(e.target.value))} />
        </Field>
        <Field id="warn" label="Warn at (% of budget)" help="50 to 100. The dashboard shows a warning from this level." error={shownError("usage.warn_pct")}>
          <input className="ws-input" type="number" min={50} max={100} {...fieldProps("warn", shownError("usage.warn_pct"), true)}
            value={u.warn_pct} onChange={(e) => setUsage("warn_pct", Number(e.target.value))} />
        </Field>
        <Field id="keepdays" label="Keep history (days)" help="7 to 365. Older usage rows are removed." error={shownError("usage.history_days")}>
          <input className="ws-input" type="number" min={7} max={365} {...fieldProps("keepdays", shownError("usage.history_days"), true)}
            value={u.history_days} onChange={(e) => setUsage("history_days", Number(e.target.value))} />
        </Field>
      </section>

      <section className="ws-section" aria-labelledby="sec-integrations">
        <h2 id="sec-integrations">Integrations</h2>
        <p className="ws-muted">Planned. These are not built yet.</p>
        <div className="ws-disabled-row"><span>Planned integration</span><span className="ws-muted">Milestone M9 · not built</span></div>
        <div className="ws-disabled-row"><span>Planned integration</span><span className="ws-muted">Milestone M11 · not built</span></div>
        <div className="ws-disabled-row"><span>Planned integration</span><span className="ws-muted">Milestone M17 · not built</span></div>
        <Field id="gateway" label="Gateway URL" help="Read only. Change it in the app config file.">
          <input className="ws-input" type="url" id="gateway" readOnly value={draft.gateway_url} />
          {shownError("gateway_url") && <div className="ws-field-error" role="alert">{shownError("gateway_url")}</div>}
        </Field>
      </section>

      <section className="ws-section" aria-labelledby="sec-security">
        <h2 id="sec-security">Security</h2>
        <p className="ws-muted">Read only. These rules are enforced by the backend.</p>
        <ul className="ws-list">
          <li>The API accepts only the expected Host and Origin headers.</li>
          <li>Every /api request needs the session token in X-API-TOKEN. The token is created per run and never saved.</li>
          <li>Browser access is limited to localhost:5173.</li>
        </ul>
      </section>

      <div className="ws-savebar" role="region" aria-label="Save changes">
        <span>{dirty === 0 ? "No unsaved changes" : `${dirty} unsaved ${dirty === 1 ? "change" : "changes"}`}</span>
        <div className="ws-head-actions">
          <button className="ws-btn" onClick={discard} disabled={dirty === 0 || saving}>Discard</button>
          <button className="ws-btn primary" onClick={save} disabled={dirty === 0 || saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {unrestrictedOpen && (
        <UnrestrictedDialog
          onCancel={() => setUnrestrictedOpen(false)}
          onConfirm={() => {
            setUnrestrictedOpen(false);
            setAckUnrestricted(true);
            setField("agent", "default_autonomy", "unrestricted");
          }}
        />
      )}
    </div>
  );
}
