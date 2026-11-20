import React, { useEffect, useState } from "react";
import { api, type ChangedFile, type FilePreview, type ProjectChanges, type ProjectTree } from "../../lib/api";
import { errorText } from "../../lib/format";
import { UndoDialog } from "../../components/UndoDialog";

type Tab = "files" | "changes" | "preview";

interface Props {
  project: string | null;
  taskId: string | null;
  refreshKey: number;
  onChanged: () => void;
}

const MARK: Record<ChangedFile["status"], string> = { modified: "M", new: "N", deleted: "D" };

export function RightPanel({ project, taskId, refreshKey, onChanged }: Props) {
  const [tab, setTab] = useState<Tab>("files");
  const [tree, setTree] = useState<ProjectTree | null>(null);
  const [changes, setChanges] = useState<ProjectChanges | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<FilePreview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [undoOpen, setUndoOpen] = useState(false);

  useEffect(() => {
    if (!project) return;
    let live = true;
    Promise.all([api.projectTree(project), api.projectChanges(project)])
      .then(([t, c]) => { if (live) { setTree(t); setChanges(c); setErr(null); } })
      .catch((e) => { if (live) setErr(errorText(e)); });
    return () => { live = false; };
  }, [project, refreshKey]);

  useEffect(() => {
    if (!project || !selected) { setPreview(null); return; }
    let live = true;
    api.projectFile(project, selected)
      .then((p) => { if (live) setPreview(p); })
      .catch((e) => { if (live) setErr(errorText(e)); });
    return () => { live = false; };
  }, [project, selected]);

  const marks = new Map<string, ChangedFile["status"]>(
    (changes?.files ?? []).map((f): [string, ChangedFile["status"]] => [f.path, f.status]),
  );
  const changeCount = changes?.files.length ?? 0;

  return (
    <aside style={{ borderLeft: "1px solid rgba(255,255,255,.07)", background: "#10141b", display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div className="ws-seg" role="group" aria-label="Panel" style={{ margin: 12 }}>
        <button aria-pressed={tab === "files"} onClick={() => setTab("files")}>Files</button>
        <button aria-pressed={tab === "changes"} onClick={() => setTab("changes")}>Changes {changeCount}</button>
        <button aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>Preview</button>
      </div>
      {err && <div className="ws-note err" role="alert" style={{ margin: "0 12px 8px" }}>{err}</div>}

      <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 12px", fontSize: 13 }}>
        {!project && <p className="ws-muted">Pick a project in the sidebar.</p>}
        {project && tab === "files" && (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {(tree?.entries ?? []).map((e) => (
              <li key={e.path}>
                <button
                  disabled={e.type === "dir"}
                  onClick={() => { setSelected(e.path); setTab("preview"); }}
                  style={{ display: "flex", gap: 8, width: "100%", background: "none", border: 0, color: "inherit", textAlign: "left", padding: "4px 0", cursor: e.type === "dir" ? "default" : "pointer", font: "inherit" }}
                >
                  <span className="ws-mono" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.path}</span>
                  {marks.get(e.path) && <span style={{ color: "#c8a15a" }}>{MARK[marks.get(e.path)!]}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {project && tab === "changes" && (
          changeCount === 0
            ? <p className="ws-muted">No changes since the checkpoint.</p>
            : <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {changes!.files.map((f) => (
                  <li key={f.path} style={{ display: "flex", gap: 8, padding: "4px 0" }}>
                    <span className="ws-mono" style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.path}</span>
                    <span style={{ color: "#3fb27f" }}>+{f.added}</span>
                    <span style={{ color: "#e5534b" }}>−{f.removed}</span>
                  </li>
                ))}
              </ul>
        )}
        {project && tab === "preview" && (
          !selected ? <p className="ws-muted">Select a file in Files.</p>
          : !preview ? <p className="ws-muted">Loading…</p>
          : preview.binary ? <p className="ws-muted">Binary file, not shown.</p>
          : <>
              <div className="ws-mono ws-muted" style={{ marginBottom: 6 }}>{preview.path}</div>
              <pre className="ws-command-block" style={{ whiteSpace: "pre-wrap" }}>{preview.content ?? ""}</pre>
              {preview.truncated && <p className="ws-muted">Truncated.</p>}
            </>
        )}
      </div>

      <div className="ws-panel-card" style={{ margin: 12, display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="ws-muted" style={{ fontSize: 12 }}>Checkpoint</div>
          <div className="ws-mono">{changes?.checkpoint ? changes.checkpoint.slice(0, 8) : "None yet"}</div>
        </div>
        <button className="ws-btn small" disabled={!taskId} onClick={() => setUndoOpen(true)}>Undo</button>
      </div>
      {undoOpen && taskId && (
        <UndoDialog taskId={taskId} onClose={() => setUndoOpen(false)} onDone={onChanged} />
      )}
    </aside>
  );
}
