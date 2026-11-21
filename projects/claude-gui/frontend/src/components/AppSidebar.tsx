import React, { useEffect, useState } from "react";
import { Terminal, Bot, LayoutDashboard, Settings as SettingsIcon, Plus } from "lucide-react";
import { useStatus } from "../lib/store";
import { api, type AgentRunRow, type DashboardResponse, type Project } from "../lib/api";

export type Route = "agent" | "jarvis" | "dashboard" | "settings";

export const ROUTES: { id: Route; label: string; title: string; icon: React.ReactNode }[] = [
  { id: "agent", label: "Agent", title: "Coding agent", icon: <Terminal size={18} aria-hidden="true" /> },
  { id: "jarvis", label: "Jarvis", title: "Jarvis chat", icon: <Bot size={18} aria-hidden="true" /> },
  { id: "dashboard", label: "Dashboard", title: "Dashboard", icon: <LayoutDashboard size={18} aria-hidden="true" /> },
  { id: "settings", label: "Settings", title: "Settings", icon: <SettingsIcon size={18} aria-hidden="true" /> },
];

export interface AgentSidebarState {
  project: string | null;
  activeTaskId: string | null;
  onSelectProject: (name: string) => void;
  onNewSession: () => void;
  onOpenRun: (run: AgentRunRow) => void;
}

const FOOT_POLL_MS = 60_000;

/** Footer and TODAY data from the dashboard. Polls only while the tab is visible. */
function useFooterData(): DashboardResponse | null {
  const [data, setData] = useState<DashboardResponse | null>(null);
  useEffect(() => {
    let seq = 0;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      const mine = ++seq;
      api.dashboard("today")
        .then((d) => { if (mine === seq) setData(d); })
        .catch(() => { if (mine === seq) setData(null); });
    };
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    load();
    const timer = window.setInterval(load, FOOT_POLL_MS);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return data;
}

function ProDots({ data }: { data: DashboardResponse | null }) {
  const pro = data?.claude_pro;
  const five = pro && !("error" in pro) ? pro.five_hour : null;
  if (!data) return <span>Claude Pro: checking…</span>;
  if (pro && "error" in pro) return <span>Claude Pro: unavailable</span>;
  if (!five || five.state === "unknown") return <span>Claude Pro: 5-hour limit unknown</span>;
  if (five.state === "reset") return <span>Claude Pro: window reset</span>;
  const pct = Math.round(five.used_pct ?? 0);
  const filled = Math.max(0, Math.min(10, Math.round(pct / 10)));
  return (
    <span className="ws-pro-dots">
      <span
        className="ws-dots"
        role="meter"
        aria-label="Claude Pro 5-hour limit used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${pct}% of 5-hour limit`}
      >
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`ws-pro-dot${i < filled ? " on" : ""}`} aria-hidden="true" />
        ))}
      </span>
      <span>{`Claude Pro · ${pct}% of 5-hour limit`}</span>
    </span>
  );
}

function runColor(status: string | null): string {
  if (status === "running") return "#3fb27f";
  if (status === "failed") return "#e5534b";
  return "#7a8596";
}

const sectionLabel: React.CSSProperties = {
  fontSize: 11, letterSpacing: ".08em", color: "#7a8596", margin: "14px 8px 6px",
};
const rowBtn: React.CSSProperties = {
  display: "flex", alignItems: "center", gap: 8, width: "100%", minWidth: 0,
  background: "none", border: 0, color: "inherit", textAlign: "left", padding: "6px 8px",
  borderRadius: 8, cursor: "pointer", font: "inherit", fontSize: 13,
};

/** The one sidebar, shared by every page. Agent lists appear on all pages so the sidebar stays identical. */
export function AppSidebar({ route, agent }: { route: Route; agent: AgentSidebarState }) {
  const [status] = useStatus();
  const footData = useFooterData();
  const [projects, setProjects] = useState<Project[]>([]);
  const { project, onSelectProject } = agent;

  useEffect(() => {
    api.getProjects().then((r) => setProjects(r.projects)).catch(() => setProjects([]));
  }, []);

  // Pick the first project once the list arrives, so the next session has a target.
  useEffect(() => {
    if (!project && projects.length > 0) onSelectProject(projects[0].name);
  }, [project, projects, onSelectProject]);

  const runs: AgentRunRow[] = footData && !("error" in footData.recent_runs) ? footData.recent_runs : [];
  const agentFootDot = status?.coding_agent.available ? "ok" : "off";
  const ollamaDot = status?.jarvis.available ? "ok" : "off";
  const gatewayOk = !!footData && !("error" in footData.freellmapi) && footData.freellmapi.online;

  return (
    <aside className="ws-side">
      <div className="ws-brand">
        <div className="ws-brand-mark" aria-hidden="true">C</div>
        <div>
          <div className="ws-brand-name">claude-gui</div>
          <div className="ws-brand-sub">local AI workspace</div>
        </div>
      </div>
      {/* Phone only (CSS hides it on desktop): the project list is hidden on phones, so this is the picker. */}
      <select
        className="ws-select ws-phone-project"
        aria-label="Project"
        value={project ?? ""}
        onChange={(e) => onSelectProject(e.target.value)}
        disabled={projects.length === 0}
      >
        {projects.length === 0 && <option value="">No projects</option>}
        {projects.map((p) => (
          <option key={p.name} value={p.name}>{p.name}</option>
        ))}
      </select>
      <button className="ws-btn" onClick={agent.onNewSession} style={{ margin: "0 12px 8px" }}>
        <Plus size={14} aria-hidden="true" /> New session
      </button>
      <nav className="ws-nav" aria-label="Main">
        {ROUTES.map((r) => (
          <a key={r.id} href={`#/${r.id}`} aria-current={route === r.id ? "page" : undefined}>
            {r.icon}
            <span>{r.label}</span>
          </a>
        ))}
      </nav>

      <div className="ws-side-list" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 4px" }}>
        <div style={sectionLabel}>TODAY</div>
        {runs.length === 0 && <div className="ws-muted" style={{ padding: "0 8px", fontSize: 12 }}>No runs today.</div>}
        {runs.map((r) => (
          <button
            key={r.task_id}
            style={{ ...rowBtn, background: agent.activeTaskId === r.task_id ? "#171c25" : "none" }}
            onClick={() => agent.onOpenRun(r)}
            aria-current={agent.activeTaskId === r.task_id ? "true" : undefined}
          >
            <span className="ws-dot" style={{ background: runColor(r.status), flex: "none" }} aria-hidden="true" />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {r.title || "Untitled run"}
            </span>
          </button>
        ))}

        <div style={sectionLabel}>PROJECTS</div>
        {projects.map((p) => (
          <button
            key={p.name}
            style={{ ...rowBtn, background: project === p.name ? "#171c25" : "none" }}
            onClick={() => onSelectProject(p.name)}
            aria-pressed={project === p.name}
          >
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
          </button>
        ))}
      </div>

      <div className="ws-side-foot">
        <div className="ws-status-line" title="Local Ollama model used by Jarvis">
          <span className={`ws-dot ${ollamaDot}`} aria-hidden="true" />
          <span>
            <span className="ws-sr-only">Jarvis model: </span>
            {status?.jarvis.model || (status ? "Ollama not running" : "Checking…")}
          </span>
        </div>
        <div className="ws-status-line" title="Coding agent backend">
          <span className={`ws-dot ${agentFootDot}`} aria-hidden="true" />
          <span>Agent {status ? (status.coding_agent.available ? "ready" : "offline") : "checking…"}</span>
        </div>
        <div className="ws-status-line" title="Local gateway the agent and Jarvis route through">
          <span className={`ws-dot ${gatewayOk ? "ok" : "off"}`} aria-hidden="true" />
          <span>
            <span className="ws-sr-only">Gateway: </span>
            {footData == null
              ? "Gateway checking…"
              : "error" in footData.freellmapi
                ? "Gateway unavailable"
                : footData.freellmapi.online
                  ? "FreeLLMAPI online"
                  : "FreeLLMAPI offline"}
          </span>
        </div>
        <div className="ws-status-line">
          <ProDots data={footData} />
        </div>
      </div>
    </aside>
  );
}
