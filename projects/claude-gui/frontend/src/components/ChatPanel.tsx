import React, { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  thinking?: string;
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
  const scrollRef = useRef<HTMLDivElement>(null);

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

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setError(null);
    setBusy(true);
    setStreaming("");
    setThinking(null);

    const userMsg: Message = { role: "user", content: text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    const assistantMsg: Message = { role: "assistant", content: "" };
    setMessages((m) => [...m, assistantMsg]);

    try {
      await api.jarvisChat({
        message: text,
        model,
        onDelta: (t) => {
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
        },
        onError: (e) => {
          setError(e.message);
          setStreaming(null);
          setThinking(null);
        },
      });
    } catch (e: any) {
      setError(e.message);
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
    <div className="chat">
      <div className="chat-header">
        <div>
          <h2>Jarvis</h2>
          <div className="sub">Local assistant · {model}</div>
        </div>
        <div className="chat-actions">
          <select
            className="select-sm"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            {models.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
          <button className="btn-ghost" onClick={clear}>
            Clear
          </button>
        </div>
      </div>

      <div className="chat-scroll" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="chat-empty">
            <div className="chat-empty-mark">◈</div>
            <div>Ask Jarvis anything.  Runs locally on your machine.</div>
            <div className="chat-empty-hint">No cloud, no fallback.</div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <div className="msg-role">
              {m.role === "user" ? "You" : "Jarvis"}
            </div>
            <div className="msg-body">
              {m.content}
              {i === messages.length - 1 && streaming && (
                <span className="streaming">{streaming}</span>
              )}
            </div>
            {m.thinking && (
              <details className="thinking">
                <summary>Reasoning</summary>
                <pre>{m.thinking}</pre>
              </details>
            )}
          </div>
        ))}
        {thinking && messages.length > 0 && (
          <details className="thinking open">
            <summary>Reasoning</summary>
            <pre>{thinking}</pre>
          </details>
        )}
      </div>

      {error && <div className="banner err">{error}</div>}

      <div className="chat-input">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Message Jarvis…"
          rows={2}
          disabled={busy}
        />
        <div className="chat-input-actions">
          <button className="btn-ghost" title="Microphone (placeholder)">
            🎤
          </button>
          <button className="btn" onClick={send} disabled={busy || !input.trim()}>
            {busy ? "…" : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}