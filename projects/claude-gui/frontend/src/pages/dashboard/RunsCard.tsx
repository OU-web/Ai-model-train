import { useCallback, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { AgentRunRow, DashboardResponse } from "../../lib/api";
import { fmtDateTime, fmtInt, partError } from "../../lib/format";
import { UndoDialog } from "../../components/UndoDialog";
import { Card, Note, okPart } from "./shared";

export function RunsCard({ part, onChanged }: { part: DashboardResponse["recent_runs"] | undefined; onChanged: () => void }) {
  const [undoRun, setUndoRun] = useState<AgentRunRow | null>(null);
  const closeUndo = useCallback(() => setUndoRun(null), []);
  const runs = okPart(part);
  const err = partError(part);

  return (
    <Card title="Recent agent runs" wide>
      {err ? (
        <Note>Could not read recent runs: {err}</Note>
      ) : !runs ? null : runs.length === 0 ? (
        <p className="ws-muted">No agent runs in this range.</p>
      ) : (
        <div className="ws-table-wrap">
          <table className="ws-table">
            <caption className="ws-sr-only">Recent agent runs</caption>
            <thead>
              <tr>
                <th scope="col">Started</th>
                <th scope="col">Task</th>
                <th scope="col">Project</th>
                <th scope="col">Mode</th>
                <th scope="col">Status</th>
                <th scope="col">Turns</th>
                <th scope="col">Output tokens</th>
                <th scope="col"><span className="ws-sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => {
                const label = r.title || r.task_id;
                return (
                  <tr key={r.task_id}>
                    <td>{fmtDateTime(r.started_at)}</td>
                    <td>{label}</td>
                    <td>{r.project ?? "—"}</td>
                    <td>{r.autonomy ?? "—"}</td>
                    <td>{r.status ?? "—"}</td>
                    <td>{fmtInt(r.num_turns)}</td>
                    <td>{fmtInt(r.output_tokens)}</td>
                    <td>
                      <button
                        className="ws-btn small"
                        aria-label={`Undo: ${label}`}
                        disabled={!r.checkpoint_sha}
                        title={r.checkpoint_sha ? undefined : "This run has no checkpoint"}
                        onClick={() => setUndoRun(r)}
                      >
                        <RotateCcw size={14} aria-hidden="true" /> Undo
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {undoRun && <UndoDialog taskId={undoRun.task_id} onClose={closeUndo} onDone={onChanged} />}
    </Card>
  );
}
