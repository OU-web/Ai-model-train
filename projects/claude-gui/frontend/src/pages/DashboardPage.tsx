import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { RefreshCw } from "lucide-react";
import { api, type DashboardResponse } from "../lib/api";
import { errorText, fmtTime } from "../lib/format";
import { ClaudeProCard } from "./dashboard/ClaudeProCard";
import { SessionsCard } from "./dashboard/SessionsCard";
import { FreeLlmCard } from "./dashboard/FreeLlmCard";
import { JarvisCard } from "./dashboard/JarvisCard";
import { PcCard } from "./dashboard/PcCard";
import { RunsCard } from "./dashboard/RunsCard";
import { SpendCard } from "./dashboard/SpendCard";

type Range = DashboardResponse["range"];

const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];
const REFRESH_MS = 30_000;

// Row layout copied from dashboard.html: flex ratios with a minimum basis, so rows wrap on narrow screens.
const rowStyle: CSSProperties = { display: "flex", flexWrap: "wrap", gap: 20, alignItems: "stretch" };
const cell = (grow: number, basis: number): CSSProperties => ({ flex: `${grow} 1 ${basis}px`, minWidth: 0, display: "flex" });

export function DashboardPage() {
  const [range, setRange] = useState<Range>("today");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadSeq = useRef(0);

  const load = useCallback(async (r: Range) => {
    const seq = ++loadSeq.current;
    setRefreshing(true);
    try {
      const next = await api.dashboard(r);
      if (seq !== loadSeq.current) return;
      setData(next);
      setLoadError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setLoadError(errorText(e));
    } finally {
      if (seq === loadSeq.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [range, load]);

  // Refresh every 30 s, but only while the page is visible.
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

  const refetch = useCallback(() => load(range), [load, range]);

  return (
    <div className="ws-dashboard" style={{ padding: "24px 28px 32px", display: "flex", flexDirection: "column", gap: 20 }}>
      <header className="ws-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Claude Pro, FreeLLMAPI, local models and this PC.</p>
        </div>
        <div className="ws-head-actions">
          <div className="ws-seg" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button
                key={r.id}
                aria-pressed={range === r.id}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            className="ws-icon-btn"
            aria-label="Refresh"
            title="Refresh"
            disabled={refreshing}
            onClick={refetch}
          >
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
          <button className="ws-btn small" onClick={refetch}>Retry</button>
        </div>
      )}

      {!data && !loadError && (
        <p className="ws-muted" role="status" aria-busy="true">Loading dashboard…</p>
      )}

      {data && (
        <div className="ws-grid" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={rowStyle}>
            <div className="ws-dash-cell" style={cell(2, 520)}><ClaudeProCard part={data.claude_pro} /></div>
            <div className="ws-dash-cell" style={cell(1, 320)}><SessionsCard part={data.pro_sessions} /></div>
          </div>
          <div style={rowStyle}>
            <div className="ws-dash-cell" style={cell(1, 300)}><FreeLlmCard part={data.freellmapi} /></div>
            <div className="ws-dash-cell" style={cell(1, 300)}><JarvisCard part={data.jarvis} onChanged={refetch} /></div>
            <div className="ws-dash-cell" style={cell(1, 300)}><PcCard part={data.pc} /></div>
          </div>
          <div style={rowStyle}>
            <div className="ws-dash-cell" style={cell(3, 700)}><RunsCard part={data.recent_runs} onChanged={refetch} /></div>
            <div className="ws-dash-cell" style={cell(1, 300)}><SpendCard part={data.spend} /></div>
          </div>
        </div>
      )}

      <p className="ws-footnote">
        Refreshes every 30 seconds while this page is open. "≈" values are estimates at API prices; you pay the flat Claude Pro price.
      </p>
    </div>
  );
}
