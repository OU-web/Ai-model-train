import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useStatus } from "../lib/store";

interface Project {
  name: string;
  type: string;
  created?: string;
  board?: string;
}

export function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [status] = useStatus();

  useEffect(() => {
    fetch("/api/v1/projects")
      .then((r) => r.json())
      .then((data) => setProjects(data.projects || []))
      .catch(() => {});
  }, []);

  return (
    <div className="view projects">
      <header className="view-header">
        <div>
          <h1>Projects</h1>
          <div className="sub">Workspace projects</div>
        </div>
      </header>

      <div className="project-grid">
        {projects.map((p) => (
          <div key={p.name} className="card project-card">
            <div className="project-card-head">
              <div className="project-name">{p.name}</div>
              <span className="tag">{p.type}</span>
            </div>
            <div className="project-path">projects/{p.name}</div>
            {p.board && <div className="project-meta">board: {p.board}</div>}
            <div className="project-meta">
              created: {p.created || "—"}
            </div>
            <div className="project-actions">
              <button className="btn-ghost btn-sm">Open</button>
            </div>
          </div>
        ))}
        {projects.length === 0 && (
          <div className="empty">No projects found.</div>
        )}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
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
    </div>
  );
}