import React, { useEffect, useState } from "react";
import { api, getToken } from "../lib/api";
import { FolderKanban, ExternalLink } from "lucide-react";

interface Project {
  name: string;
  type: string;
  last_modified: string;
}

interface ProjectsProps {
  onNavigate?: (view: "dashboard" | "projects" | "agent" | "jarvis" | "settings", project?: string) => void;
}

export function Projects({ onNavigate }: ProjectsProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.getProjects()
      .then((data) => data && setProjects(data.projects || []))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="view projects animate-fade-up">
      <header className="view-header">
        <div>
          <h1>Projects</h1>
          <div className="sub">Workspace projects</div>
        </div>
      </header>

      {error && <div className="banner err" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="card" style={{ minHeight: 300 }}>
        <div className="card-title">Projects</div>
        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--grid-gap)" }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="card skeleton" style={{ height: 180 }} />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="empty-state" style={{ minHeight: 200 }}>
            <div className="icon">
              <FolderKanban className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
            </div>
            <div className="hint" style={{ maxWidth: 320 }}>No projects found. Create a folder in <code style={{ color: "var(--accent)" }}>projects/</code> to get started.</div>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "var(--grid-gap)" }}>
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
                <div className="project-actions" style={{ marginTop: "auto", display: "flex", gap: 8 }}>
                  <button className="btn" style={{ flex: 1 }} onClick={() => onNavigate?.("agent", p.name)}>
                    <FolderKanban className="nav-icon" style={{ width: 16, height: 16 }} />
                    Open in agent
                  </button>
                  <button className="btn-ghost btn-sm" title="Open folder" style={{ padding: "7px" }} onClick={() => {
                    // Try to open the folder via file:// protocol - this works in some browsers
                    const url = `file:///${window.location.host}/projects/${p.name}`;
                    window.open(url, "_blank");
                  }}>
                    <ExternalLink className="nav-icon" style={{ width: 16, height: 16 }} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}