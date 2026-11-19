import React, { useEffect, useId, useRef, useState } from "react";
import { api, type UndoPreview } from "../lib/api";
import { errorText } from "../lib/format";

/** Shared Undo dialog. Used by the Agent right panel and the Dashboard runs table. */
export function UndoDialog({
  taskId,
  onClose,
  onDone,
}: {
  taskId: string;
  onClose: () => void;
  onDone?: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<UndoPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [removeNew, setRemoveNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api.undoPreview(taskId)
      .then((p) => { if (live) setPreview(p); })
      .catch((e) => { if (live) setLoadError(errorText(e)); });
    return () => { live = false; };
  }, [taskId]);

  // Escape closes; focus moves into the dialog on open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    dialogRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function confirm() {
    if (!preview) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.undo(taskId, { confirm: true, remove_new_files: removeNew && preview.can_move_new_files });
      const moved = res.new_files_moved ? ` ${res.new_files_moved} new file(s) moved to trash.` : "";
      setDoneMsg(`Restored to checkpoint ${res.checkpoint.slice(0, 8)}.${moved}`);
      onDone?.();
    } catch (e) {
      // Trash happens before restore, so a failure here may leave files in trash. Say so.
      setActionError(`${errorText(e)}. If new files were moved, they are still in data/trash for this task.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ws-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={dialogRef} className="ws-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Undo task changes</h2>
        {!preview && !loadError && <p className="ws-muted">Loading what would change…</p>}
        {loadError && <p className="ws-note err" role="alert">Could not load the undo preview: {loadError}</p>}
        {preview && !doneMsg && (
          <>
            <p>
              Files in <code>projects/{preview.project}</code> will be restored to the checkpoint taken before this task.
            </p>
            <h3 className="ws-muted">Restored ({preview.restore_files.length})</h3>
            {preview.restore_files.length === 0
              ? <p className="ws-muted">No tracked files change.</p>
              : <ul className="ws-list">{preview.restore_files.map((f) => <li key={f}>{f}</li>)}</ul>}
            <h3 className="ws-muted">New files created by the task ({preview.new_files.length})</h3>
            {preview.new_files.length === 0
              ? <p className="ws-muted">None.</p>
              : <ul className="ws-list">{preview.new_files.map((f) => <li key={f}>{f}</li>)}</ul>}
            <label className="ws-check">
              <input
                type="checkbox"
                checked={removeNew && preview.can_move_new_files}
                disabled={!preview.can_move_new_files || busy}
                onChange={(e) => setRemoveNew(e.target.checked)}
              />
              Also move new files to trash
            </label>
            {!preview.can_move_new_files && (
              <p className="ws-muted">New files are kept because this task has no checkpoint to compare against.</p>
            )}
          </>
        )}
        {doneMsg && <p role="status">{doneMsg}</p>}
        {actionError && <p className="ws-note err" role="alert">{actionError}</p>}
        <div className="ws-dialog-actions">
          {doneMsg ? (
            <button className="ws-btn primary" onClick={onClose}>Close</button>
          ) : (
            <>
              <button className="ws-btn" onClick={onClose} disabled={busy}>Cancel</button>
              <button className="ws-btn danger" onClick={confirm} disabled={!preview || busy}>
                {busy ? "Undoing…" : "Undo changes"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Right panel beside the coding agent: the current task and its Undo control. */
export function CheckpointCard({
  taskId,
  onUndoDone,
}: {
  taskId: string | null;
  onUndoDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const close = React.useCallback(() => setOpen(false), []);

  return (
    <section className="ws-panel-card" aria-labelledby="ws-checkpoint-title">
      <h2 id="ws-checkpoint-title">Checkpoint</h2>
      {taskId ? (
        <>
          <dl className="ws-kv">
            <dt>Task</dt>
            <dd>{taskId}</dd>
          </dl>
          <p className="ws-muted" style={{ margin: "10px 0" }}>
            Undo restores tracked files in this project to the state before the task ran.
          </p>
          <button className="ws-btn" onClick={() => setOpen(true)} aria-label={`Undo: task ${taskId}`}>
            Undo this task
          </button>
          {open && <UndoDialog taskId={taskId} onClose={close} onDone={onUndoDone} />}
        </>
      ) : (
        <p className="ws-muted">Run a task and its checkpoint appears here.</p>
      )}
    </section>
  );
}
