import { ghostButton, primaryButton } from "./ui";

/** Sticky bar shown only while the draft differs from the saved settings. */
export function SaveBar({ dirty, saving, onDiscard, onSave }: {
  dirty: number;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  if (dirty === 0) return null;
  return (
    <div className="ws-savebar" role="region" aria-label="Unsaved changes">
      <span>{dirty} unsaved change{dirty === 1 ? "" : "s"}</span>
      <div style={{ display: "flex", gap: 10 }}>
        <button type="button" style={ghostButton} onClick={onDiscard} disabled={saving}>
          Discard
        </button>
        <button type="button" style={primaryButton} onClick={onSave} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
