import React, { useEffect, useId, useState } from "react";
import { StoreProvider } from "../lib/store";
import { api, type AgentRunRow } from "../lib/api";
import type { Autonomy } from "./CodingAgent";
import { JarvisPage } from "../pages/jarvis/JarvisPage";
import { DashboardPage } from "../pages/DashboardPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { AgentPage, type AgentCommand } from "../pages/agent/AgentPage";
import { AppSidebar, ROUTES, type Route } from "./AppSidebar";
import "../workspace.css";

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

function ShellInner() {
  const route = useHashRoute();
  const [autonomy, setAutonomy] = useState<Autonomy>("ask");
  const [confirmUnrestricted, setConfirmUnrestricted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [project, setProject] = useState<string | null>(null);
  const [command, setCommand] = useState<AgentCommand>({ nonce: 0 });
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Default autonomy comes from saved settings. Falls back to Ask if the backend is unreachable.
  useEffect(() => {
    api.settings()
      .then((s) => setAutonomy(s.agent.default_autonomy))
      .catch(() => setSettingsError("Could not load default autonomy; using Ask."));
  }, []);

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

  const newSession = () => {
    setActiveTaskId(null);
    setCommand((c) => ({ nonce: c.nonce + 1 }));
  };

  const openRun = (run: AgentRunRow) => {
    setProject(run.project);
    setActiveTaskId(run.task_id);
    setCommand((c) => ({ nonce: c.nonce + 1, taskId: run.task_id, title: run.title ?? undefined }));
  };

  return (
    <div className="ws-shell">
      <AppSidebar
        route={route}
        agent={{ project, activeTaskId, onSelectProject: setProject, onNewSession: newSession, onOpenRun: openRun }}
      />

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
            <AgentPage
              project={project}
              command={command}
              autonomy={autonomy}
              confirmUnrestricted={confirmUnrestricted}
            />
          </div>
          {route === "jarvis" && <JarvisPage />}
          {route === "dashboard" && <DashboardPage />}
          {route === "settings" && <SettingsPage />}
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
