import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { api, type DashboardResponse, type Project, type ProfileView } from "../../lib/api";
import { errorText, fmtDateTime, partError } from "../../lib/format";
import { Card, Note, WindowMeter, okPart } from "./shared";

export function ClaudeProCard({ part }: { part: DashboardResponse["claude_pro"] | undefined }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.getProjects()
      .then((d) => {
        const list = d.projects || [];
        setProjects(list);
        setProject((cur) => cur || list[0]?.name || "");
      })
      .catch(() => {});
  }, []);

  async function launch() {
    if (!project) return;
    setMsg(null);
    setErr(null);
    try {
      await api.launchClaudeCode(project, "pro");
      setMsg(`Opened Claude Code for ${project}.`);
    } catch (e) {
      setErr(errorText(e));
    }
  }

  const pro: ProfileView | null = okPart(part);
  const perr = partError(part);

  return (
    <Card title="Claude Pro" wide>
      {perr ? (
        <Note>Could not read Claude Pro usage: {perr}</Note>
      ) : !pro || !pro.available || pro.updated_at == null ? (
        <p className="ws-muted">No data yet: run claude-pro once.</p>
      ) : (
        <>
          {pro.stale && (
            <p className="ws-note" role="status">
              Last update is more than 6 hours old. Send a message in claude-pro to refresh.
            </p>
          )}
          <WindowMeter label="5-hour window" w={pro.five_hour} />
          <div style={{ height: 12 }} />
          <WindowMeter label="7-day window" w={pro.seven_day} />
          <p className="ws-help">
            Last update {fmtDateTime(pro.updated_at)}{pro.model ? ` · ${pro.model}` : ""}
          </p>
        </>
      )}

      <div className="ws-row" style={{ marginTop: 14, gridTemplateColumns: "minmax(0, 1fr)", borderTop: 0, padding: 0 }}>
        <label className="ws-label" htmlFor="dash-launch-project">Project</label>
        <select
          id="dash-launch-project"
          className="ws-input"
          style={{ maxWidth: "100%" }}
          value={project}
          onChange={(e) => setProject(e.target.value)}
          disabled={projects.length === 0}
        >
          {projects.length === 0 && <option value="">No projects</option>}
          {projects.map((p) => (
            <option key={p.name} value={p.name}>{p.name}</option>
          ))}
        </select>
      </div>
      <div className="ws-head-actions" style={{ marginTop: 10 }}>
        <button className="ws-btn" onClick={launch} disabled={!project}>
          <ExternalLink size={14} aria-hidden="true" /> Open Claude Code
        </button>
      </div>
      {msg && <p className="ws-help" role="status">{msg}</p>}
      {err && <Note>{err}</Note>}
    </Card>
  );
}
