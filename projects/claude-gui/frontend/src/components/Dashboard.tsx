import React, { useEffect, useState } from "react";
import { useStatus } from "../lib/store";
import { api, getToken } from "../lib/api";
import {
  Cpu,
  HardDrive,
  Monitor,
  Sparkles,
  Play,
  Bot as BotIcon,
  FolderKanban,
  Zap,
  Terminal,
} from "lucide-react";

interface SystemMetrics {
  cpu_percent: number | null;
  memory_total_mb: number | null;
  memory_used_mb: number | null;
  memory_percent: number | null;
  gpu_name: string | null;
  gpu_utilization_percent: number | null;
  gpu_memory_total_mb: number | null;
  gpu_memory_used_mb: number | null;
  gpu_memory_percent: number | null;
}

interface Project {
  name: string;
  type: string;
  last_modified: string;
}

export function Dashboard({ onNavigate }: { onNavigate: (v: any, project?: string) => void }) {
  const [status] = useStatus();
  const s = status;
  const [system, setSystem] = useState<SystemMetrics | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [time, setTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch system metrics
  useEffect(() => {
    api.system()
      .then(setSystem)
      .catch(() => {});
  }, []);

  // Fetch projects
  useEffect(() => {
    api.getProjects()
      .then((data) => {
        if (!data) return;
        setProjects(data.projects || []);
      })
      .catch(() => {});
  }, []);

  const statusText = s?.jarvis.available && s?.coding_agent.available
    ? "All systems nominal"
    : `Degraded: ${!s?.jarvis.available ? "Jarvis offline" : ""}${!s?.jarvis.available && !s?.coding_agent.available ? ", " : ""}${!s?.coding_agent.available ? "Agent offline" : ""}`;

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });

  const renderPill = (ok: boolean, label: string, detail?: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <span className={`pill ${ok ? "ok" : "err"}`}>
        <span className="dot" />
        <span>{label}</span>
      </span>
      {detail && <span className="pill-detail">{detail}</span>}
    </div>
  );

  return (
    <div className="view dashboard animate-fade-up">
      <header className="view-header">
        <div>
          <h1>Operations</h1>
          <div className="sub">Local AI workspace overview</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span className="mono" style={{ color: "var(--text-2)" }}>{formatTime(time)}</span>
          {statusText && (
            <span className={`pill ${s?.jarvis.available && s?.coding_agent.available ? "ok" : "warn"}`}>
              <span className="dot" />
              {statusText}
            </span>
          )}
          <span className="pill info" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent)" }}>
            <span className="dot" style={{ background: "var(--accent)" }} />
            Local only
          </span>
        </div>
      </header>

      {/* Row 1: Status tiles */}
      <section className="grid" role="region" aria-label="Service status">
        <article className="card grid-3 animate-fade-up stagger-1">
          <div className="card-title">Coding Agent</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Terminal className="nav-icon" style={{ color: "var(--accent)" }} />
            {renderPill(
              !!s?.coding_agent.available,
              s?.coding_agent.available ? "ready" : "offline",
              s?.coding_agent.provider
            )}
          </div>
        </article>
        <article className="card grid-3 animate-fade-up stagger-2">
          <div className="card-title">Jarvis</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <BotIcon className="nav-icon" style={{ color: "var(--accent)" }} />
            {renderPill(
              !!s?.jarvis.available,
              s?.jarvis.available ? "online" : "offline",
              s?.jarvis.model || undefined
            )}
          </div>
        </article>
        <article className="card grid-3 animate-fade-up stagger-3">
          <div className="card-title">Model (Ollama)</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Sparkles className="nav-icon" style={{ color: "var(--accent)" }} />
            {renderPill(
              !!s?.jarvis.available,
              s?.jarvis.model || "—",
              s?.jarvis.available ? "local" : "unreachable"
            )}
          </div>
        </article>
        <article className="card grid-3 animate-fade-up stagger-4">
          <div className="card-title">Gateway</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Zap className="nav-icon" style={{ color: "var(--info)" }} />
            {renderPill(
              s?.coding_agent.available,
              s?.coding_agent.available ? "connected" : "disconnected",
              "cloud handoff: disabled"
            )}
          </div>
        </article>
      </section>

      {/* Row 2: Recent activity + Resources */}
      <section className="grid" role="region" aria-label="Activity and resources">
        <article className="card grid-8 animate-fade-up stagger-5" style={{ minHeight: 300 }}>
          <div className="card-title">Recent activity</div>
          <div className="empty-state" style={{ flex: 1, minHeight: 200 }}>
            <div className="icon">
              <Terminal className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
            </div>
            <div className="hint">No agent runs this session</div>
            <button className="btn" onClick={() => onNavigate("agent")} style={{ marginTop: 8 }}>
              <Play className="nav-icon" style={{ width: 16, height: 16 }} />
              Start a run
            </button>
          </div>
        </article>

        <article className="card grid-4 animate-fade-up stagger-6" style={{ minHeight: 300 }}>
          <div className="card-title">Resources</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* CPU */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Cpu className="nav-icon" style={{ color: "var(--accent)" }} />
                  <span className="stat-label">CPU</span>
                </div>
                {system?.cpu_percent != null ? (
                  <span className="stat-value mono">{system.cpu_percent}%</span>
                ) : (
                  <span className="stat-unavailable">unavailable</span>
                )}
              </div>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${system?.cpu_percent ?? 0}%` }} />
              </div>
            </div>

            {/* RAM */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <HardDrive className="nav-icon" style={{ color: "var(--info)" }} />
                  <span className="stat-label">RAM</span>
                </div>
                {system?.memory_used_mb != null && system?.memory_total_mb != null ? (
                  <span className="stat-value mono">
                    {Math.round(system.memory_used_mb / 1024)} / {Math.round(system.memory_total_mb / 1024)} GB
                  </span>
                ) : (
                  <span className="stat-unavailable">unavailable</span>
                )}
              </div>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${system?.memory_percent ?? 0}%`, background: "var(--info)" }} />
              </div>
            </div>

            {/* VRAM / GPU */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Monitor className="nav-icon" style={{ color: "var(--warn)" }} />
                  <span className="stat-label">VRAM</span>
                </div>
                {system?.gpu_memory_used_mb != null && system?.gpu_memory_total_mb != null ? (
                  <span className="stat-value mono">
                    {Math.round(system.gpu_memory_used_mb / 1024)} / {Math.round(system.gpu_memory_total_mb / 1024)} GB
                  </span>
                ) : system?.gpu_name ? (
                  <span className="stat-unavailable">{system.gpu_name}</span>
                ) : (
                  <span className="stat-unavailable">unavailable</span>
                )}
              </div>
              <div className="bar">
                {system?.gpu_memory_percent != null ? (
                  <div className="bar-fill" style={{ width: `${system.gpu_memory_percent}%`, background: "var(--warn)" }} />
                ) : (
                  <div className="bar-fill err" style={{ width: "0%" }} />
                )}
              </div>
              {system?.gpu_memory_percent == null && (
                <div className="hint" style={{ marginTop: 6 }}>pynvml not installed or no NVIDIA GPU detected</div>
              )}
            </div>
          </div>
        </article>
      </section>

      {/* Row 3: Projects cards */}
      <section className="grid" role="region" aria-label="Projects">
        <div className="card grid-12 animate-fade-up" style={{ minHeight: 0 }}>
          <div className="card-title">Projects</div>
          <div className="project-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--grid-gap)" }}>
            {projects.map((p) => (
              <article key={p.name} className="card project-card" style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
                <div className="project-card-head" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div className="project-name" style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</div>
                  <span className="tag">{p.type}</span>
                </div>
                <div className="project-path" style={{ fontSize: 12, color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>
                  projects/{p.name}
                </div>
                <div className="project-meta" style={{ fontSize: 11, color: "var(--text-3)" }}>
                  modified: {p.last_modified}
                </div>
                <div className="project-actions" style={{ marginTop: "auto" }}>
                  <button className="btn" onClick={() => onNavigate("agent", p.name)}>
                    <FolderKanban className="nav-icon" style={{ width: 16, height: 16 }} />
                    Open in agent
                  </button>
                </div>
              </article>
            ))}
            {projects.length === 0 && (
              <div className="empty-state" style={{ gridColumn: "1 / -1", minHeight: 160 }}>
                <div className="icon">
                  <FolderKanban className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
                </div>
                <div className="hint">No projects found. Create one in <code style={{ color: "var(--accent)" }}>projects/</code></div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}