import { useEffect, useRef } from "react";
import { ghostButton, primaryButton } from "./ui";

/** Confirms switching the default autonomy to Unrestricted. Escape cancels. */
export function UnrestrictedDialog({ open, onCancel, onConfirm }: {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const keepRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="ws-backdrop" onClick={onCancel}>
      <div
        className="ws-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unrestricted-title"
        aria-describedby="unrestricted-body"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="unrestricted-title" style={{ margin: 0, fontSize: 16 }}>Turn on Unrestricted mode?</h2>
        <p id="unrestricted-body" style={{ color: "#a3acba", fontSize: 13.5, lineHeight: 1.5 }}>
          The coding agent will run Bash commands and edit files without asking. The deny-list blocks some
          dangerous commands, but it is a pattern filter, not a sandbox. Checkpoints let you undo changes to
          tracked files in the project.
        </p>
        <div className="ws-dialog-actions">
          <button ref={keepRef} type="button" style={primaryButton} autoFocus onClick={onCancel}>
            Keep previous mode
          </button>
          <button type="button" style={ghostButton} onClick={onConfirm}>
            Turn on Unrestricted
          </button>
        </div>
      </div>
    </div>
  );
}
