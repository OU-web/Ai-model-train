import React, { useCallback, useEffect, useId, useState } from "react";
import { StoreProvider, useStatus } from "../lib/store";
import { api, type DashboardResponse } from "../lib/api";
import { CodingAgent, type Autonomy } from "./CodingAgent";
import { CheckpointCard } from "./AgentPanel";
import { ChatPanel } from "./ChatPanel";
import { DashboardPage } from "../pages/DashboardPage";
import { Settings } from "./Settings";
import "../workspace.css";
import { Terminal, Bot, LayoutDashboard, Settings as SettingsIcon } from "lucide-react";

type Route = "agent" | "jarvis" | "dashboard" | "settings";

const ROUTES: { id: Route; label: string; title: string; icon: React.ReactNode }[] = [
  { id: "agent", label: "Agent", title: "Coding agent", icon: <Terminal size={18} aria-hidden="true" /> },
  { id: "jarvis", label: "Jarvis", title: "Jarvis chat", icon: <Bot size={18} aria-hidden="true" /> },
  { id: "dashboard", label: "Dashboard", title: "Dashboard", icon: <LayoutDashboard size={18} aria-hidden="true" /> },
  { id: "settings", label: "Settings", title: "Settings", icon: <SettingsIcon size={18} aria-hidden="true" /> },
];

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES.find((r) => r.id === h)?.id) ?? "agent";
}

function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(routeFromHash);
  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return route;
}

function UnrestrictedConfirm({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="ws-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="ws-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Turn on Unrestricted mode?</h2>
        <p>
          The coding agent will run Bash commands and edit files without asking. The deny-list blocks some
          dangerous commands, but it is a pattern filter, not a sandbox. Checkpoints let you undo changes
          to tracked files in the project.
        </p>
        <div className="ws-dialog-actions">
          <button className="ws-btn" onClick={onCancel} autoFocus>Keep previous mode</button>
          <button className="ws-btn danger" onClick={onConfirm}>Turn on Unrestricted</button>
        </div>
      </div>
    </div>
  );
}

function TopBar({
  route,
  autonomy,
  onRequestAutonomy,
}: {
  route: Route;
  autonomy: Autonomy;
  onRequestAutonomy: (next: Autonomy) => void;
}) {
  const current = ROUTES.find((r) => r.id === route)!;
  const modes: { id: Autonomy; label: string }[] = [
    { id: "ask", label: "Ask" },
    { id: "auto", label: "Auto" },
    { id: "unrestricted", label: "Unrestricted" },
  ];
  return (
    <header className="ws-top">
      <div className="ws-top-title" aria-live="polite">{current.title}</div>
      {route === "agent" && (
        <div className="ws-seg" role="group" aria-label="Autonomy">
          {modes.map((m) => (
            <button
              key={m.id}
              className={m.id === "unrestricted" ? "unrestricted" : undefined}
              aria-pressed={autonomy === m.id}
              onClick={() => onRequestAutonomy(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}

const FOOT_POLL_MS = 60_000;

/** Footer data: gateway reachability and the Claude Pro 5-hour window. Polls only while the tab is visible. */
function useFooterData(): DashboardResponse | null {
  const [data, setData] = useState<DashboardResponse | null>(null);
  useEffect(() => {
    let seq = 0;
    let timer: number | undefined;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      const mine = ++seq;
      api.dashboard("today")
        .then((d) => { if (mine === seq) setData(d); })
        .catch(() => { if (mine === seq) setData(null); });
    };
    const onVis = () => { if (document.visibilityState === "visible") load(); };
    load();
    timer = window.setInterval(load, FOOT_POLL_MS);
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

function ShellInner() {
  const route = useHashRoute();
  const [status] = useStatus();
  const [autonomy, setAutonomy] = useState<Autonomy>("ask");
  const [confirmUnrestricted, setConfirmUnrestricted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const footData = useFooterData();

  // Default autonomy comes from saved settings. Falls back to Ask if the backend is unreachable.
  useEffect(() => {
    api.settings()
      .then((s) => setAutonomy(s.agent.default_autonomy))
      .catch(() => setSettingsError("Could not load default autonomy; using Ask."));
  }, []);

  // Stable callback: CodingAgent's effect depends on it, so an inline arrow would re-fire every render.
  const onTaskChange = useCallback((id: string | null) => setTaskId(id), []);

  const requestAutonomy = (next: Autonomy) => {
    if (next === "unrestricted") {
      setConfirmOpen(true);
      return;
    }
    setConfirmUnrestricted(false);
    setAutonomy(next);
  };

  const confirmTurnOn = () => {
    setConfirmOpen(false);
    setConfirmUnrestricted(true);
    setAutonomy("unrestricted");
  };

  const agentFootDot = status?.coding_agent.available ? "ok" : "off";
  const ollamaDot = status?.jarvis.available ? "ok" : "off";

  return (
    <div className="ws-shell">
      <aside className="ws-side">
        <div className="ws-brand">
          <div className="ws-brand-mark" aria-hidden="true">C</div>
          <div>
            <div className="ws-brand-name">claude-gui</div>
            <div className="ws-brand-sub">local AI workspace</div>
          </div>
        </div>
        <nav className="ws-nav" aria-label="Main">
          {ROUTES.map((r) => (
            <a key={r.id} href={`#/${r.id}`} aria-current={route === r.id ? "page" : undefined}>
              {r.icon}
              <span>{r.label}</span>
            </a>
          ))}
        </nav>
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
            <span
              className={`ws-dot ${footData ? (footData.freellmapi && !("error" in footData.freellmapi) && footData.freellmapi.online ? "ok" : "off") : "off"}`}
              aria-hidden="true"
            />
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

      <div className="ws-main">
        <TopBar route={route} autonomy={autonomy} onRequestAutonomy={requestAutonomy} />

        {autonomy === "unrestricted" && route === "agent" && (
          <div className="ws-banner danger" role="status">
            <strong>Unrestricted mode is on.</strong>
            <span>The agent runs commands and edits files without asking.</span>
            <button className="ws-btn small" onClick={() => requestAutonomy("ask")}>Switch to Ask</button>
          </div>
        )}
        {settingsError && route === "agent" && <div className="ws-banner info" role="status">{settingsError}</div>}

        <main className="ws-content" id="main">
          {/* The agent stays mounted so a running stream survives a trip to another page. */}
          <div hidden={route !== "agent"} className="ws-agent">
            <CodingAgent
              autonomy={autonomy}
              confirmUnrestricted={confirmUnrestricted}
              onTaskChange={onTaskChange}
            />
            <CheckpointCard taskId={taskId} />
          </div>
          {route === "jarvis" && <ChatPanel />}
          {route === "dashboard" && <DashboardPage />}
          {route === "settings" && <Settings />}
        </main>
      </div>

      {confirmOpen && (
        <UnrestrictedConfirm onCancel={() => setConfirmOpen(false)} onConfirm={confirmTurnOn} />
      )}
    </div>
  );
}

export function Shell() {
  return (
    <StoreProvider>
      <ShellInner />
    </StoreProvider>
  );
}
