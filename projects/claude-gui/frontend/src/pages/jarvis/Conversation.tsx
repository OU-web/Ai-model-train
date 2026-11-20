import React, { useEffect, useRef } from "react";
import { ChevronDown, ChevronRight, FileText, Image as ImageIcon, Loader2 } from "lucide-react";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  files?: string[];
  thinking?: string;
}

interface Props {
  messages: ChatMessage[];
  busy: boolean;
  showThinking: Set<number>;
  onToggleThinking: (i: number) => void;
}

const bubble: React.CSSProperties = {
  background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: 14, padding: "10px 14px",
};

export function Conversation({ messages, busy, showThinking, onToggleThinking }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, busy]);

  if (messages.length === 0) {
    return <div style={{ flex: 1 }} />;
  }

  return (
    <div role="log" aria-live="polite" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 20px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto", display: "flex", flexDirection: "column", gap: 14, paddingBottom: 12 }}>
        {messages.map((m, i) => {
          const isUser = m.role === "user";
          const last = i === messages.length - 1;
          const waiting = busy && last && !isUser && m.content === "";
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: isUser ? "flex-end" : "flex-start", gap: 6 }}>
              {!isUser && m.thinking && (
                <div style={{ maxWidth: "100%" }}>
                  <button
                    className="ws-muted"
                    onClick={() => onToggleThinking(i)}
                    aria-expanded={showThinking.has(i)}
                    style={{ background: "none", border: 0, padding: 0, font: "inherit", fontSize: 12, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    {showThinking.has(i) ? <ChevronDown size={12} /> : <ChevronRight size={12} />} Thinking
                  </button>
                  {showThinking.has(i) && <pre className="ws-thinking" style={{ whiteSpace: "pre-wrap", margin: "6px 0 0", fontSize: 12 }}>{m.thinking}</pre>}
                </div>
              )}
              {m.files && m.files.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: isUser ? "flex-end" : "flex-start" }}>
                  {m.files.map((f) => (
                    <span key={f} className="ws-chip" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12 }}>
                      {/\.(png|jpe?g|gif|webp)$/i.test(f) ? <ImageIcon size={12} /> : <FileText size={12} />} {f}
                    </span>
                  ))}
                </div>
              )}
              <div
                className={isUser ? undefined : "ws-msg"}
                style={isUser ? { ...bubble, maxWidth: "85%", background: "#1d2430", whiteSpace: "pre-wrap" } : { maxWidth: "100%", whiteSpace: "pre-wrap", lineHeight: 1.6 }}
              >
                {waiting
                  ? <span className="ws-muted" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Loader2 size={14} className="ws-spin" aria-label="Thinking" /> Thinking…</span>
                  : <>{m.content}{busy && last && !isUser && m.content && <span className="ws-cursor" aria-hidden="true" />}</>}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
}
