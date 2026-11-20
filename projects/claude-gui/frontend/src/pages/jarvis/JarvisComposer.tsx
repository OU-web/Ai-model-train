import React, { useRef } from "react";
import { ArrowUp, Mic, Paperclip, X } from "lucide-react";

export interface JarvisAttachment {
  file_id: string;
  filename: string;
  content_type: string;
  size: number;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  uploading: boolean;
  attachments: JarvisAttachment[];
  onAttach: (files: File[]) => void;
  onRemove: (index: number) => void;
}

const border = "1px solid rgba(255,255,255,.07)";

/** Jarvis input: attach, text, disabled mic (M11), round send. Enter sends, Shift+Enter adds a line. */
export function JarvisComposer(p: Props) {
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
      <div style={{ maxWidth: 680, margin: "0 auto", background: "#171c25", border, borderRadius: 18, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {p.attachments.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {p.attachments.map((a, i) => (
              <span key={a.file_id} className="ws-chip" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                {a.filename}
                <button
                  aria-label={`Remove ${a.filename}`}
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
          aria-label="Message to Jarvis"
          rows={2}
          value={p.value}
          placeholder="Talk or type to Jarvis…"
          onChange={(e) => p.onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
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
          style={{ background: "transparent", border: 0, color: "#eceff4", resize: "none", outline: "none", font: "inherit" }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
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
          <span className="ws-muted" style={{ fontSize: 12, flex: 1 }}>{p.uploading ? "Uploading…" : "Local only"}</span>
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
