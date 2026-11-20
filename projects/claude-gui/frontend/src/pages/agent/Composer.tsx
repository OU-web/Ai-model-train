import React, { useRef } from "react";
import { ArrowUp, Mic, Paperclip, X } from "lucide-react";
import type { UploadedFile } from "../../lib/api";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  uploading: boolean;
  attachments: UploadedFile[];
  onAttach: (files: File[]) => void;
  onRemove: (index: number) => void;
  modeLabel: string;
  approveAll: boolean;
  onToggleApproveAll: (on: boolean) => void;
}

const border = "1px solid rgba(255,255,255,.07)";

export function Composer(p: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div
      style={{ padding: "0 20px 20px", flex: "none" }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length) p.onAttach(Array.from(e.dataTransfer.files));
      }}
    >
      <div style={{ maxWidth: 744, margin: "0 auto", background: "#171c25", border, borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {p.attachments.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {p.attachments.map((a, i) => (
              <span key={a.path} className="ws-chip" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                {a.name}
                <button
                  aria-label={`Remove ${a.name}`}
                  onClick={() => p.onRemove(i)}
                  style={{ background: "none", border: 0, color: "inherit", cursor: "pointer", padding: 0 }}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
        <textarea
          aria-label="Task for the coding agent"
          rows={3}
          value={p.value}
          onChange={(e) => p.onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              if (p.canSend) p.onSend();
            }
          }}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              p.onAttach(files);
            }
          }}
          placeholder="Describe a task. Ctrl+Enter sends."
          style={{ background: "transparent", border: 0, color: "#eceff4", resize: "none", outline: "none", font: "inherit" }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button className="ws-btn-ghost" aria-label="Attach files" onClick={() => fileRef.current?.click()} disabled={p.uploading}>
            <Paperclip size={16} />
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              p.onAttach(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <button className="ws-btn-ghost" aria-label="Voice input, not available yet" title="Voice input comes in M11" disabled>
            <Mic size={16} />
          </button>
          <span className="ws-muted" style={{ fontSize: 12 }}>
            {p.uploading ? "Uploading…" : `${p.modeLabel} · FreeLLMAPI`}
          </span>
          <label className="ws-check" style={{ marginLeft: "auto", fontSize: 12 }}>
            <input type="checkbox" checked={p.approveAll} onChange={(e) => p.onToggleApproveAll(e.target.checked)} />
            Approve all this session
          </label>
          <button
            className="ws-btn primary"
            aria-label="Send"
            onClick={() => p.onSend()}
            disabled={!p.canSend}
            style={{ borderRadius: "50%", width: 36, height: 36, padding: 0, display: "grid", placeItems: "center" }}
          >
            <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
