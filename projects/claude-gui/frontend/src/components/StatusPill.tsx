import React from "react";
import { StatCard, Bar, StatusPill } from "./Stat";

export function Dashboard({ onNavigate }: { onNavigate: (v: any) => void }) {
  const { status } = useStatusLocal();
  const s = status;

  return (
    <div className="view dashboard">
      <header className="view-header">
        <div>
          <h1>Dashboard</h1>
          <div className="sub">Local AI workspace overview</div>
        </div>
      </header>

      <section className="grid grid-4">
        <StatCard
          label="Coding Agent"
          value={
            <StatusPill
              ok={!!s?.coding_agent.available}
              label={s?.coding_agent.available ? "ready" : "offline"}
            />
          }
        />
        <StatCard
          label="Jarvis"
          value={
            <StatusPill
              ok={!!s?.jarvis.available}
              label={s?.jarvis.available ? "online" : "offline"}
            />
          }
        />
        <StatCard
          label="Ollama"
          value={
            <StatusPill
              ok={!!s?.jarvis.available}
              label={s?.jarvis.model || "—"}
            />
          }
        />
        <StatCard
          label="Cloud handoff"
          value={<span className="muted">disabled</span>}
          sub="explicit opt-in only"
        />
      </section>

      <section className="grid grid-3">
        <div className="card">
          <div className="card-title">System</div>
          <div className="stat-row">
            <span>CPU</span>
            <Bar percent={s?.system.cpu_percent} />
            <span className="num">{s?.system.cpu_percent ?? "—"}%</span>
          </div>
          <div className="stat-row">
            <span>RAM</span>
            <Bar percent={s?.system.memory_percent} color="#4aa3ff" />
            <span className="num">
              {s?.system.memory_used_mb && s?.system.memory_total_mb
                ? `${Math.round(s.system.memory_used_mb)} / ${Math.round(s.system.memory_total_mb)} MB`
                : "—"}
            </span>
          </div>
          <div className="stat-row">
            <span>GPU</span>
            <Bar percent={s?.system.gpu_memory_percent} />
            <span className="num">
              {s?.system.gpu_name
                ? `${s.system.gpu_name} · ${s.system.gpu_memory_percent ?? "—"}%`
                : "—"}
            </span>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Active project</div>
          <div className="project-active">
            <div className="pa-name">claude-gui</div>
            <div className="pa-path">projects/claude-gui</div>
            <div className="pa-meta">
              <span className="tag">general</span>
              <span className="tag">v1.0</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title">Quick actions</div>
          <div className="quick-actions">
            <button className="btn" onClick={() => onNavigate("agent")}>
              Open Coding Agent
            </button>
            <button className="btn-ghost" onClick={() => onNavigate("jarvis")}>
              Open Jarvis
            </button>
            <button className="btn-ghost" onClick={() => onNavigate("projects")}>
              Browse Projects
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

// small helper to avoid circular import issues
function useStatusLocal() {
  // re-export from store
  const { useStatus } = require("../lib/store");
  return { status: useStatus()[0] };
}