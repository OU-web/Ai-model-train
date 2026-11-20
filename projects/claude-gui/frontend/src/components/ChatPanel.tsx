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

  const dotTone = modelState === "thinking" ? "warn" : modelState === "streaming" ? "ok" : "info";

  return (
    <div className="ws-chat">
      <div className="ws-chat-head">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="ws-chat-mark">
            <Bot size={22} aria-hidden="true" />
            {/* Ambient dot for model state */}
            <span className={`ws-dot ${dotTone}`} aria-hidden="true" />
          </div>
          <div className="ws-chat-title">
            <h2>Jarvis</h2>
            <div className="ws-card-sub" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span>Local assistant · {model}</span>
              <span className="ws-pill info">Local model — no cloud</span>
            </div>
          </div>
        </div>
        <div className="ws-chat-actions">
          <select
            className="ws-select"
            aria-label="Jarvis model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {models.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
          <button className="ws-btn-ghost small" onClick={clear}>
            <X size={14} aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      <div className="ws-chat-scroll" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="ws-empty">
            <div className="ws-empty-icon">
              <Sparkles size={22} aria-hidden="true" />
            </div>
            <div className="ws-empty-hint">Ask Jarvis anything. Runs locally on your machine.</div>
            <div className="ws-empty-hint">No cloud, no fallback.</div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`ws-msg${m.role === "user" ? " user" : ""}`}>
            <div className="ws-msg-role">
              {m.role === "user" ? "You" : "Jarvis"}
            </div>
            <div className="ws-msg-body">
              {m.content}
              {i === messages.length - 1 && streaming && (
                <span style={{ color: "var(--accent)" }}>
                  {streaming}
                  <span className="ws-cursor" aria-hidden="true">▋</span>
                </span>
              )}
            </div>
            {(m.thinking || (i === messages.length - 1 && thinking)) && (
              <details
                className="ws-thinking"
                open={showThinking.has(i)}
                onToggle={() => setShowThinking((prev) => {
                  const next = new Set(prev);
                  if (next.has(i)) next.delete(i);
                  else next.add(i);
                  return next;
                })}
              >
                <summary>
                  <ChevronDown size={14} aria-hidden="true" style={{ transition: "transform 150ms var(--ease)", transform: showThinking.has(i) ? "rotate(180deg)" : "rotate(0deg)" }} />
                  Reasoning
                </summary>
                <pre className="ws-command-block">
                  {m.thinking || thinking}
                </pre>
              </details>
            )}
          </div>
        ))}
        {thinking && messages.length > 0 && !messages[messages.length - 1]?.thinking && (
          <details className="ws-thinking" open>
            <summary>
              <ChevronDown size={14} aria-hidden="true" style={{ transform: "rotate(180deg)" }} />
              Reasoning
            </summary>
            <pre className="ws-command-block">
              {thinking}
            </pre>
          </details>
        )}
      </div>

      {error && <div className="ws-banner danger" role="alert">{error}</div>}

      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div className="ws-chips">
          {attachments.map((a) => (
            <div key={a.file_id} className="ws-chip">
              {a.content_type.startsWith("image/") ? <Image size={14} aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
              <span title={a.filename}>{a.filename}</span>
              <span className="ws-mono">{(a.size / 1024).toFixed(1)} KB</span>
              <button onClick={() => removeAttachment(a.file_id)} aria-label={`Remove ${a.filename}`} title="Remove">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="ws-chat-input">
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileSelect}
          multiple
          style={{ display: "none" }}
          accept="image/*,application/pdf,text/*,application/*,.*"
        />
        <textarea
          className="ws-textarea"
          aria-label="Message Jarvis"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Message Jarvis…"
          rows={2}
          disabled={busy}
        />
        <div className="ws-chat-input-actions">
          <button
            className="ws-btn-ghost"
            title="Attach file"
            aria-label="Attach files"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            <Paperclip size={20} aria-hidden="true" />
          </button>
          <button
            className="ws-btn-ghost"
            title="Voice input (placeholder)"
            aria-label="Voice input"
            disabled={busy}
          >
            <Mic size={20} aria-hidden="true" />
          </button>
          <button
            className="ws-btn primary"
            onClick={send}
            aria-label={busy ? "Sending" : "Send message"}
            disabled={busy || (!input.trim() && attachments.length === 0)}
          >
            {busy ? (
              <Loader2 size={20} className="ws-spin" aria-hidden="true" />
            ) : (
              <Send size={20} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
