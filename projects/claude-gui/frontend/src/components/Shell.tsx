import React from "react";
import { StoreProvider, useStatus } from "../lib/store";
import { Dashboard } from "./Dashboard";
import { Projects } from "./Projects";
import { CodingAgent } from "./CodingAgent";
import { ChatPanel } from "./ChatPanel";
import { Settings } from "./Settings";
import {
  LayoutDashboard,
  FolderKanban,
  Terminal,
  Bot,
  Settings as SettingsIcon,
} from "lucide-react";

type View = "dashboard" | "projects" | "agent" | "jarvis" | "settings";

interface NavTarget {
  view: View;
  project?: string;
}

const NAV: { id: View; label: string; icon: React.ReactNode }[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="nav-icon" /> },
  { id: "projects", label: "Projects", icon: <FolderKanban className="nav-icon" /> },
  { id: "agent", label: "Coding Agent", icon: <Terminal className="nav-icon" /> },
  { id: "jarvis", label: "Jarvis", icon: <Bot className="nav-icon" /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon className="nav-icon" /> },
];

function ShellInner() {
  const [view, setView] = React.useState<View>("dashboard");
  const [selectedProject, setSelectedProject] = React.useState<string | undefined>();
  const [status] = useStatus();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Bot className="nav-icon" style={{ width: 24, height: 24 }} />
          </div>
          <div className="brand-text">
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
              {n.icon}
              <span className="nav-label">{n.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="status-line">
            <span className={`status-dot ${status?.jarvis.available ? "ok" : "err"}`} />
            <span>{status?.jarvis.model || "no model"}</span>
          </div>
          <div className="status-line">
            <span className={`status-dot ${status?.coding_agent.available ? "ok" : "err"}`} />
            <span>agent {status?.coding_agent.available ? "ready" : "offline"}</span>
          </div>
        </div>
      </aside>
      <main className="content-wrapper">
        <div className="content">
          {view === "dashboard" && <Dashboard onNavigate={(v: View, project?: string) => { setView(v); if (project) setSelectedProject(project); }} />}
          {view === "projects" && <Projects onNavigate={(v: View, project?: string) => { setView(v); if (project) setSelectedProject(project); }} />}
          {view === "agent" && <CodingAgent initialProject={selectedProject} />}
          {view === "jarvis" && <ChatPanel />}
          {view === "settings" && <Settings />}
        </div>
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