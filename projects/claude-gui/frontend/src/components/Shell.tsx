import React from "react";
import { StoreProvider, useStatus } from "../lib/store";
import { Dashboard } from "../views/Dashboard";
import { Projects } from "../views/Projects";
import { CodingAgent } from "../views/CodingAgent";
import { Jarvis } from "../views/Jarvis";
import { Settings } from "../views/Settings";

type View = "dashboard" | "projects" | "agent" | "jarvis" | "settings";

const NAV: { id: View; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "projects", label: "Projects", icon: "≡" },
  { id: "agent", label: "Coding Agent", icon: "⌘" },
  { id: "jarvis", label: "Jarvis", icon: "◈" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

function ShellInner() {
  const [view, setView] = React.useState<View>("dashboard");
  const [status] = useStatus();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">◈</span>
          <div>
            <div className="brand-name">claude-gui</div>
            <div className="brand-sub">local AI workspace</div>
          </div>
        </div>
        <nav className="nav">
          {NAV.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${view === n.id ? "active" : ""}`}
              onClick={() => setView(n.id)}
              title={n.label}
            >
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-label">{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="status-line">
            <span className={`dot ${status?.jarvis.available ? "ok" : "err"}`} />
            <span>{status?.jarvis.model || "no model"}</span>
          </div>
          <div className="status-line">
            <span className={`dot ${status?.coding_agent.available ? "ok" : "err"}`} />
            <span>agent {status?.coding_agent.available ? "ready" : "offline"}</span>
          </div>
        </div>
      </aside>
      <main className="content">
        {view === "dashboard" && <Dashboard onNavigate={setView} />}
        {view === "projects" && <Projects />}
        {view === "agent" && <CodingAgent />}
        {view === "jarvis" && <Jarvis />}
        {view === "settings" && <Settings />}
      </main>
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