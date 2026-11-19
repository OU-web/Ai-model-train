import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  api,
  type AgentRunRow,
  type DashboardResponse,
  type PcView,
  type ProfileView,
  type Project,
  type SessionsView,
  type UsageDay,
  type WindowView,
} from "../lib/api";
import { UndoDialog } from "./AgentPanel";
import {
  clampPct,
  errorText,
  fmtDateTime,
  fmtInt,
  fmtTime,
  fmtUsd,
  meterTone,
  partError,
} from "../lib/format";
import { ExternalLink, RefreshCw, RotateCcw } from "lucide-react";

type Range = DashboardResponse["range"];

const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

const REFRESH_MS = 30_000;

/** A dashboard part is its data, or {error: "<ExceptionType>"}. Returns the data or null. */
function okPart<T>(p: T | { error: string }): T | null {
  return partError(p) ? null : (p as T);
}

function fmtDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function sumDays(days: UsageDay[]): number {
  return days.reduce((a, d) => a + (d.value || 0), 0);
}

function Card({ title, wide, children }: { title: string; wide?: boolean; children: React.ReactNode }) {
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

function Note({ children }: { children: React.ReactNode }) {
  return <p className="ws-note err" role="status">{children}</p>;
}

/** Meter with role="meter". Accent below 70%, warning from 70%, error from 90%. */
function Meter({ label, pct, detail }: { label: string; pct: number; detail?: string }) {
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

function WindowMeter({ label, w }: { label: string; w: WindowView }) {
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
function DayBars({ days, label }: { days: UsageDay[]; label: string }) {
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

export function Dashboard() {
  const [range, setRange] = useState<Range>("today");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [launchProject, setLaunchProject] = useState("");
  const [launchMsg, setLaunchMsg] = useState<string | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [unloading, setUnloading] = useState<string | null>(null);
  const [unloadError, setUnloadError] = useState<string | null>(null);
  const [undoRun, setUndoRun] = useState<AgentRunRow | null>(null);
  const closeUndo = useCallback(() => setUndoRun(null), []);

  // Each request gets a sequence number so a slow old response cannot overwrite a newer one.
  const loadSeq = useRef(0);
  const load = useCallback(async (r: Range) => {
    const seq = ++loadSeq.current;
    setRefreshing(true);
    try {
      const d = await api.dashboard(r);
      if (seq === loadSeq.current) {
        setData(d);
        setLoadError(null);
      }
    } catch (e) {
      if (seq === loadSeq.current) setLoadError(errorText(e));
    } finally {
      if (seq === loadSeq.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [range, load]);

  // Poll every 30 s only while the page is visible; refresh as soon as it becomes visible again.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") load(range);
    };
    const id = window.setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [range, load]);

  // Project list for the Claude Code launch selector.
  useEffect(() => {
    api.getProjects()
      .then((d) => {
        const list = d.projects || [];
        setProjects(list);
        setLaunchProject((cur) => cur || list[0]?.name || "");
      })
      .catch(() => {});
  }, []);

  async function launchPro() {
    if (!launchProject) return;
    setLaunchMsg(null);
    setLaunchError(null);
    try {
      await api.launchClaudeCode(launchProject, "pro");
      setLaunchMsg(`Opened Claude Code for ${launchProject}.`);
    } catch (e) {
      setLaunchError(errorText(e));
    }
  }

  async function freeVram(model: string) {
    setUnloading(model);
    setUnloadError(null);
    try {
      await api.jarvisUnload(model);
      await load(range);
    } catch (e) {
      setUnloadError(errorText(e));
    } finally {
      setUnloading(null);
    }
  }

  const pro: ProfileView | null = data ? okPart(data.claude_pro) : null;
  const proErr = data ? partError(data.claude_pro) : null;
  const sessions: SessionsView | null = data ? okPart(data.pro_sessions) : null;
  const sessionsErr = data ? partError(data.pro_sessions) : null;
  const gateway = data ? okPart(data.freellmapi) : null;
  const gatewayErr = data ? partError(data.freellmapi) : null;
  const jarvis = data ? okPart(data.jarvis) : null;
  const jarvisErr = data ? partError(data.jarvis) : null;
  const pc: PcView | null = data ? okPart(data.pc) : null;
  const pcErr = data ? partError(data.pc) : null;
  const spend = data ? okPart(data.spend) : null;
  const spendErr = data ? partError(data.spend) : null;
  const runs: AgentRunRow[] | null = data ? okPart(data.recent_runs) : null;
  const runsErr = data ? partError(data.recent_runs) : null;

  return (
    <div>
      <header className="ws-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Usage and system status for this workspace.</p>
        </div>
        <div className="ws-head-actions">
          <div className="ws-seg" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.id} aria-pressed={range === r.id} onClick={() => setRange(r.id)}>
                {r.label}
              </button>
            ))}
          </div>
          <button className="ws-icon-btn" aria-label="Refresh" title="Refresh" onClick={() => load(range)} disabled={refreshing}>
            <RefreshCw size={16} aria-hidden="true" />
          </button>
          <span className="ws-updated" aria-live="polite">
            {data ? `Updated ${fmtTime(data.generated_at)}` : ""}
          </span>
        </div>
      </header>

      {loadError && (
        <div className="ws-banner danger" role="alert">
          <span>Could not load the dashboard: {loadError}</span>
          <button className="ws-btn small" onClick={() => load(range)}>Retry</button>
        </div>
      )}

      {!data && !loadError && (
        <p className="ws-muted" role="status" aria-busy="true">Loading dashboard…</p>
      )}

      {data && (
        <div className="ws-grid">
          {/* Claude Pro */}
          <Card title="Claude Pro">
            {proErr ? (
              <Note>Could not read Claude Pro usage: {proErr}</Note>
            ) : !pro || !pro.available || pro.updated_at == null ? (
              <p className="ws-muted">No data yet: run claude-pro once.</p>
            ) : (
              <>
                {pro.stale && (
                  <p className="ws-note" role="status">
                    Last update is more than 6 hours old. Send a message in claude-pro to refresh.
                  </p>
                )}
                <WindowMeter label="5-hour window" w={pro.five_hour} />
                <div style={{ height: 12 }} />
                <WindowMeter label="7-day window" w={pro.seven_day} />
                <p className="ws-help">Last update {fmtDateTime(pro.updated_at)}{pro.model ? ` · ${pro.model}` : ""}</p>
              </>
            )}

            <div className="ws-row" style={{ marginTop: 14, gridTemplateColumns: "minmax(0, 1fr)", borderTop: 0, padding: 0 }}>
              <label className="ws-label" htmlFor="dash-launch-project">Project</label>
              <select
                id="dash-launch-project"
                className="ws-input"
                style={{ maxWidth: "100%" }}
                value={launchProject}
                onChange={(e) => setLaunchProject(e.target.value)}
                disabled={projects.length === 0}
              >
                {projects.length === 0 && <option value="">No projects</option>}
                {projects.map((p) => (
                  <option key={p.name} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="ws-head-actions" style={{ marginTop: 10 }}>
              <button className="ws-btn" onClick={launchPro} disabled={!launchProject}>
                <ExternalLink size={14} aria-hidden="true" /> Open Claude Code
              </button>
            </div>
            {launchMsg && <p className="ws-help" role="status">{launchMsg}</p>}
            {launchError && <Note>{launchError}</Note>}
          </Card>

          {/* Claude Code sessions */}
          <Card title="Claude Code sessions">
            {sessionsErr ? (
              <Note>Could not read sessions: {sessionsErr}</Note>
            ) : !sessions ? null : (
              <>
                <div className="ws-stats">
                  <div className="ws-stat">
                    <span>Sessions</span>
                    <strong>{fmtInt(sessions.count)}</strong>
                  </div>
                  <div className="ws-stat">
                    <span>Est. API value</span>
                    <strong>{fmtUsd(sessions.est_api_value_usd)}</strong>
                  </div>
                  <div className="ws-stat">
                    <span>Lines added</span>
                    <strong>+{fmtInt(sessions.lines_added)}</strong>
                  </div>
                  <div className="ws-stat">
                    <span>Lines removed</span>
                    <strong>−{fmtInt(sessions.lines_removed)}</strong>
                  </div>
                </div>
                {sessions.recent.length === 0 ? (
                  <p className="ws-muted" style={{ marginTop: 12 }}>No Claude Code sessions in this range.</p>
                ) : (
                  <ul className="ws-list" style={{ marginTop: 12 }}>
                    {sessions.recent.slice(0, 5).map((s) => (
                      <li key={s.session_id}>
                        {s.name || s.session_id} · {s.project} · {fmtDateTime(s.last_seen)}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </Card>

          {/* FreeLLMAPI gateway */}
          <Card title="FreeLLMAPI gateway">
            {gatewayErr ? (
              <Note>Could not check the gateway: {gatewayErr}</Note>
            ) : !gateway ? null : (
              <>
                <div className="ws-stats">
                  <div className="ws-stat">
                    <span>Status</span>
                    <strong>
                      <span className={`ws-pill ${gateway.online ? "ok" : "err"}`}>
                        {gateway.online ? "Online" : "Offline"}
                      </span>
                    </strong>
                  </div>
                  <div className="ws-stat">
                    <span>Latency</span>
                    <strong>{gateway.latency_ms != null ? `${fmtInt(gateway.latency_ms)} ms` : "—"}</strong>
                  </div>
                </div>
                {!gateway.online && <p className="ws-muted" style={{ marginTop: 12 }}>Gateway offline.</p>}
                <p className="ws-help">{gateway.url}</p>
              </>
            )}
          </Card>

          {/* Jarvis */}
          <Card title="Jarvis">
            {jarvisErr ? (
              <Note>Ollama not running or unreachable: {jarvisErr}</Note>
            ) : !jarvis ? null : (
              <>
                {jarvis.loaded_models.length === 0 ? (
                  <p className="ws-muted">No model loaded.</p>
                ) : (
                  <ul className="ws-list">
                    {jarvis.loaded_models.map((m) => (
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
                  <DayBars days={jarvis.output_tokens_per_day} label="Jarvis output tokens per day" />
                </div>
              </>
            )}
          </Card>

          {/* This PC */}
          <Card title="This PC">
            {pcErr ? (
              <Note>Could not read system metrics: {pcErr}</Note>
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
                  <Meter
                    label="GPU memory"
                    pct={pc.gpu_memory_percent}
                    detail={pc.gpu_name ?? undefined}
                  />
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

          {/* Spend */}
          <Card title="Spend">
            {spendErr ? (
              <Note>Could not read spend: {spendErr}</Note>
            ) : !spend ? null : (
              <>
                <div className="ws-stats">
                  <div className="ws-stat">
                    <span>Agent output tokens</span>
                    <strong>{fmtInt(sumDays(spend.agent_output_tokens_per_day))}</strong>
                  </div>
                  <div className="ws-stat">
                    <span>Claude Code, estimated API value (USD)</span>
                    <strong>{fmtUsd(spend.pro_sessions_est_api_value_usd)}</strong>
                  </div>
                </div>
                <div style={{ marginTop: 14 }}>
                  <DayBars days={spend.agent_output_tokens_per_day} label="Agent output tokens per day" />
                </div>
                {spend.calling_budget_inr != null && (
                  <p className="ws-footnote">
                    Calling budget cap: ₹{spend.calling_budget_inr} (INR, set in Settings). Calls stop at the cap.
                    A warning appears at the warning level set in Settings. The USD value is an estimate, not a bill.
                  </p>
                )}
              </>
            )}
          </Card>

          {/* Recent runs */}
          <Card title="Recent agent runs" wide>
            {runsErr ? (
              <Note>Could not read recent runs: {runsErr}</Note>
            ) : !runs ? null : runs.length === 0 ? (
              <p className="ws-muted">No agent runs in this range.</p>
            ) : (
              <div className="ws-table-wrap">
                <table className="ws-table">
                  <caption className="ws-sr-only">Recent agent runs</caption>
                  <thead>
                    <tr>
                      <th scope="col">Started</th>
                      <th scope="col">Task</th>
                      <th scope="col">Project</th>
                      <th scope="col">Mode</th>
                      <th scope="col">Status</th>
                      <th scope="col">Turns</th>
                      <th scope="col">Output tokens</th>
                      <th scope="col"><span className="ws-sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((r) => {
                      const label = r.title || r.task_id;
                      return (
                        <tr key={r.task_id}>
                          <td>{fmtDateTime(r.started_at)}</td>
                          <td>{label}</td>
                          <td>{r.project ?? "—"}</td>
                          <td>{r.autonomy ?? "—"}</td>
                          <td>{r.status ?? "—"}</td>
                          <td>{fmtInt(r.num_turns)}</td>
                          <td>{fmtInt(r.output_tokens)}</td>
                          <td>
                            <button
                              className="ws-btn small"
                              aria-label={`Undo: ${label}`}
                              disabled={!r.checkpoint_sha}
                              title={r.checkpoint_sha ? undefined : "This run has no checkpoint"}
                              onClick={() => setUndoRun(r)}
                            >
                              <RotateCcw size={14} aria-hidden="true" /> Undo
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {undoRun && (
        <UndoDialog taskId={undoRun.task_id} onClose={closeUndo} onDone={() => load(range)} />
      )}

      <p className="ws-footnote">Refreshes every 30 seconds while this page is open. Nothing here is sent anywhere.</p>
    </div>
  );
}
