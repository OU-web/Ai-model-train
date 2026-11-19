import React, { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import {
  Bot,
  X,
  Send,
  Mic,
  Loader2,
  ChevronDown,
  Sparkles,
  Paperclip,
  Image,
  FileText,
} from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  thinking?: string;
}

interface UploadedFile {
  file_id: string;
  filename: string;
  content_type: string;
  size: number;
}

export function ChatPanel() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [model, setModel] = useState("qwen3:8b");
  const [models, setModels] = useState<{ name: string }[]>([]);
  const [thinking, setThinking] = useState<string | null>(null);
  const [streaming, setStreaming] = useState<string | null>(null);
  const [showThinking, setShowThinking] = useState<Set<number>>(new Set());
  const [attachments, setAttachments] = useState<UploadedFile[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [modelState, setModelState] = useState<"idle" | "thinking" | "streaming">("idle");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api
      .jarvisModels()
      .then((m) => {
        setModels(m.models);
        if (m.default_model) setModel(m.default_model);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streaming, thinking]);

  async function handleFileUpload(file: File): Promise<UploadedFile> {
    const token = await (async () => {
      const resp = await fetch("/api/v1/session", { cache: "no-store" });
      const body = await resp.json();
      return body.api_token;
    })();
    if (!token) throw new Error("No API token available");

    const formData = new FormData();
    formData.append("file", file);

    const resp = await fetch("/api/v1/jarvis/upload", {
      method: "POST",
      headers: {
        "X-API-TOKEN": token,
      },
      body: formData,
    });

    if (!resp.ok) {
      const err = await resp.text();
      throw new Error(err || `HTTP ${resp.status}`);
    }

    return resp.json();
  }

  async function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files)) {
      try {
        const uploaded = await handleFileUpload(file);
        setAttachments((prev) => [...prev, uploaded]);
      } catch (e: any) {
        setError(`Upload failed: ${e.message}`);
      }
    }
    // Reset input so same file can be selected again
    if (e.target) e.target.value = "";
  }

  function removeAttachment(fileId: string) {
    setAttachments((prev) => prev.filter((f) => f.file_id !== fileId));
  }

  async function send() {
    const text = input.trim();
    if (!text && attachments.length === 0) return;
    if (busy) return;

    setError(null);
    setBusy(true);
    setStreaming("");
    setThinking(null);
    setModelState("thinking");

    // Include attachment info in the message
    const attachmentText = attachments.length > 0
      ? "\n\n[Attached files: " + attachments.map((a) => a.filename).join(", ") + "]"
      : "";

    const fullMessage = text + attachmentText;
    const userMsg: Message = { role: "user", content: fullMessage };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setAttachments([]); // Clear attachments after sending
    const assistantMsg: Message = { role: "assistant", content: "" };
    setMessages((m) => [...m, assistantMsg]);

    try {
      await api.jarvisChat({
        message: fullMessage,
        model,
        onDelta: (t) => {
          setModelState("streaming");
          setStreaming((s) => (s || "") + t);
        },
        onThinking: (t) => {
          setThinking((s) => (s || "") + t);
        },
        onSuccess: (state) => {
          setConversationId(state.conversation_id);
          setMessages(
            state.history.map((h) => ({
              role: h.role as "user" | "assistant",
              content: h.content,
            }))
          );
          setStreaming(null);
          setThinking(null);
          setModelState("idle");
        },
        onError: (e) => {
          setError(e.message);
          setStreaming(null);
          setThinking(null);
          setModelState("idle");
        },
      });
    } catch (e: any) {
      setError(e.message);
      setModelState("idle");
    } finally {
      setBusy(false);
    }
  }

  async function clear() {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    try {
      await api.jarvisClear(conversationId);
    } catch {}
    setMessages([]);
    setThinking(null);
    setStreaming(null);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="chat" style={{ display: "flex", flexDirection: "column", height: "100%", maxWidth: 760, margin: "0 auto" }}>
      <div className="chat-header" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottom: "1px solid var(--line)", marginBottom: 16, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: "var(--r-m)",
            background: "var(--accent-soft)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent)",
            position: "relative",
          }}>
            <Bot className="nav-icon" style={{ width: 22, height: 22 }} />
            {/* Ambient ring for model state */}
            <span
              className={`status-dot ${modelState === "thinking" ? "warn" : modelState === "streaming" ? "ok" : "info"}`}
              style={{
                position: "absolute",
                bottom: -2,
                right: -2,
                width: 12,
                height: 12,
                boxShadow: "0 0 8px currentColor",
              }}
            />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>Jarvis</h2>
            <div className="sub" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span>Local assistant · {model}</span>
              <span className="pill info" style={{ background: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent)", fontSize: 10, padding: "2px 8px" }}>
                <span className="dot" style={{ background: "var(--accent)" }} />
                Local model — no cloud
              </span>
            </div>
          </div>
        </div>
        <div className="chat-actions" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            style={{
              background: "var(--bg-1)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r-m)",
              padding: "6px 10px",
              color: "var(--text-1)",
              fontSize: 12.5,
              fontFamily: "var(--font-ui)",
              width: 180,
              maxWidth: "100%",
            }}
          >
            {models.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
          <button className="btn-ghost btn-sm" onClick={clear}>
            <X className="nav-icon" style={{ width: 14, height: 14 }} />
            Clear
          </button>
        </div>
      </div>

      <div className="chat-scroll" ref={scrollRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
        {messages.length === 0 && (
          <div className="empty-state" style={{ flex: 1, minHeight: 200 }}>
            <div className="icon">
              <Sparkles className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
            </div>
            <div className="hint" style={{ maxWidth: 320 }}>Ask Jarvis anything. Runs locally on your machine.</div>
            <div className="hint" style={{ maxWidth: 320, fontSize: 11 }}>No cloud, no fallback.</div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`} style={{ display: "flex", flexDirection: "column", gap: 4, maxWidth: "100%", animation: "fadeUp 180ms var(--ease) both" }}>
            <div className="msg-role" style={{ fontSize: 11, color: "var(--text-3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              {m.role === "user" ? "You" : "Jarvis"}
            </div>
            <div className="msg-body" style={{
              background: m.role === "user" ? "var(--bg-3)" : "var(--bg-2)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r-l)",
              padding: "12px 16px",
              fontSize: 13.5,
              lineHeight: 1.6,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              maxWidth: m.role === "user" ? "85%" : "100%",
              alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              borderColor: m.role === "user" ? "var(--accent)" : "var(--line)",
            }}>
              {m.content}
              {i === messages.length - 1 && streaming && (
                <span className="streaming" style={{ color: "var(--accent)" }}>{streaming}<span style={{ animation: "blink 1s step-end infinite" }}>▋</span></span>
              )}
            </div>
            {(m.thinking || (i === messages.length - 1 && thinking)) && (
              <details
                className="thinking"
                open={showThinking.has(i)}
                onToggle={() => setShowThinking((prev) => {
                  const next = new Set(prev);
                  if (next.has(i)) next.delete(i);
                  else next.add(i);
                  return next;
                })}
                style={{ marginTop: 4, width: "100%" }}
              >
                <summary style={{ fontSize: 11, color: "var(--text-3)", cursor: "pointer", userSelect: "none", padding: "4px 0", display: "flex", alignItems: "center", gap: 6 }}>
                  <ChevronDown className="nav-icon" style={{ width: 14, height: 14, transition: "transform 150ms var(--ease)", transform: showThinking.has(i) ? "rotate(180deg)" : "rotate(0deg)" }} />
                  Reasoning
                </summary>
                <pre style={{
                  background: "var(--bg-1)",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--r-m)",
                  padding: "10px 12px",
                  fontSize: 11,
                  fontFamily: "var(--font-mono)",
                  color: "var(--text-2)",
                  whiteSpace: "pre-wrap",
                  marginTop: 8,
                  maxHeight: 200,
                  overflow: "auto",
                }}>
                  {m.thinking || thinking}
                </pre>
              </details>
            )}
          </div>
        ))}
        {thinking && messages.length > 0 && !messages[messages.length - 1]?.thinking && (
          <details className="thinking open" style={{ width: "100%" }}>
            <summary style={{ fontSize: 11, color: "var(--text-3)", cursor: "pointer", userSelect: "none", padding: "4px 0", display: "flex", alignItems: "center", gap: 6 }}>
              <ChevronDown className="nav-icon" style={{ width: 14, height: 14, transform: "rotate(180deg)" }} />
              Reasoning
            </summary>
            <pre style={{
              background: "var(--bg-1)",
              border: "1px solid var(--line)",
              borderRadius: "var(--r-m)",
              padding: "10px 12px",
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              color: "var(--text-2)",
              whiteSpace: "pre-wrap",
              marginTop: 8,
              maxHeight: 200,
              overflow: "auto",
            }}>
              {thinking}
            </pre>
          </details>
        )}
      </div>

      {error && <div className="banner err animate-fade-up" style={{ marginBottom: 12 }}>{error}</div>}

      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingBottom: 8 }}>
          {attachments.map((a) => (
            <div key={a.file_id} style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--bg-1)", border: "1px solid var(--line)", borderRadius: "var(--r-m)", padding: "6px 10px" }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, background: "var(--accent-soft)", borderRadius: "var(--r-s)", color: "var(--accent)" }}>
                {a.content_type.startsWith("image/") ? <Image className="nav-icon" style={{ width: 14, height: 14 }} /> : a.content_type.includes("pdf") ? <FileText className="nav-icon" style={{ width: 14, height: 14 }} /> : <FileText className="nav-icon" style={{ width: 14, height: 14 }} />}
              </span>
              <span style={{ fontSize: 12, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.filename}</span>
              <span style={{ fontSize: 11, color: "var(--text-3)" }}>{(a.size / 1024).toFixed(1)} KB</span>
              <button onClick={() => removeAttachment(a.file_id)} style={{ background: "none", border: "none", color: "var(--text-3)", cursor: "pointer", padding: 2 }} title="Remove">
                <X className="nav-icon" style={{ width: 14, height: 14 }} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="chat-input" style={{ display: "flex", gap: 8, paddingTop: 12, borderTop: "1px solid var(--line)", flexShrink: 0 }}>
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileSelect}
          multiple
          style={{ display: "none" }}
          accept="image/*,application/pdf,text/*,application/*,.*"
        />
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Message Jarvis…"
          rows={2}
          disabled={busy}
          style={{
            flex: 1,
            minWidth: 0,
            resize: "none",
            background: "var(--bg-1)",
            border: "1px solid var(--line)",
            borderRadius: "var(--r-m)",
            padding: "10px 14px",
            color: "var(--text-1)",
            fontFamily: "var(--font-ui)",
            fontSize: 13.5,
            lineHeight: 1.5,
            minHeight: 44,
            maxHeight: 140,
          }}
        />
        <div className="chat-input-actions" style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
          <button
            className="btn-ghost"
            title="Attach file"
            onClick={() => fileInputRef.current?.click()}
            style={{ padding: 10, borderRadius: "var(--r-m)", display: "flex", alignItems: "center", justifyContent: "center" }}
            disabled={busy}
          >
            <Paperclip className="nav-icon" style={{ width: 20, height: 20, color: "var(--text-3)" }} />
          </button>
          <button
            className="btn-ghost"
            title="Voice input (placeholder)"
            style={{ padding: 10, borderRadius: "var(--r-m)", display: "flex", alignItems: "center", justifyContent: "center" }}
            disabled={busy}
          >
            <Mic className="nav-icon" style={{ width: 20, height: 20, color: "var(--text-3)" }} />
          </button>
          <button className="btn" onClick={send} aria-label={busy ? "Sending" : "Send message"} disabled={busy || (!input.trim() && attachments.length === 0)} style={{ height: 44, padding: "0 20px" }}>
            {busy ? (
              <Loader2 className="nav-icon" style={{ width: 20, height: 20, animation: "spin 1s linear infinite" }} />
            ) : (
              <Send className="nav-icon" style={{ width: 20, height: 20 }} />
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes blink {
          50% { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .streaming span { animation: none; content: "|"; }
        }
      `}</style>
    </div>
  );
}