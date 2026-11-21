import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { errorText } from "../../lib/format";
import { Orb, type OrbState } from "./Orb";
import { Conversation, type ChatMessage } from "./Conversation";
import { Chips } from "./Chips";
import { JarvisComposer, type JarvisAttachment } from "./JarvisComposer";
import { VaultPanel } from "./VaultPanel";

const DEFAULT_MODEL = "qwen3:8b";

interface ModelOption { name: string }

/** Uploads one file to the Jarvis endpoint, using the session token as ChatPanel did. */
async function uploadJarvisFile(file: File): Promise<JarvisAttachment> {
  const s = await fetch("/api/v1/session", { cache: "no-store" }).then((r) => r.json());
  const form = new FormData();
  form.append("file", file);
  const r = await fetch("/api/v1/jarvis/upload", {
    method: "POST",
    headers: { "X-API-TOKEN": s.api_token },
    body: form,
  });
  if (!r.ok) throw new Error((await r.text()) || `Upload failed (${r.status})`);
  const body = await r.json();
  return {
    file_id: body.file_id,
    filename: body.filename ?? file.name,
    content_type: body.content_type ?? file.type,
    size: body.size ?? file.size,
  };
}

export function JarvisPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [attachments, setAttachments] = useState<JarvisAttachment[]>([]);
  const [orbState, setOrbState] = useState<OrbState>("idle");
  const [showThinking, setShowThinking] = useState<Set<number>>(new Set());

  useEffect(() => {
    api.jarvisModels()
      .then((m) => { setModels(m.models); setModel(m.default_model || DEFAULT_MODEL); })
      .catch((e) => setError(errorText(e)));
  }, []);

  const send = async (text?: string) => {
    const base = (text ?? input).trim();
    if (!base || busy) return;
    const files = attachments.map((a) => a.filename);
    const message = files.length ? `${base}\n\n[Attached files: ${files.join(", ")}]` : base;
    const shownIndex = messages.length;
    setMessages((m) => [...m, { role: "user", content: base, files }, { role: "assistant", content: "" }]);
    setInput("");
    setAttachments([]);
    setBusy(true);
    setError(null);
    setNotice(null);
    setOrbState("thinking");
    let streamed = false;
    await api.jarvisChat({
      message,
      model,
      onThinking: (t) => {
        setMessages((m) => updateAt(m, shownIndex + 1, (x) => ({ ...x, thinking: (x.thinking ?? "") + t })));
      },
      onDelta: (t) => {
        if (!streamed) { streamed = true; setOrbState("speaking"); }
        setMessages((m) => updateAt(m, shownIndex + 1, (x) => ({ ...x, content: x.content + t })));
      },
      onSuccess: (state) => {
        setConversationId(state.conversation_id);
        // Keep attachment names and thinking text that the server history does not carry.
        setMessages((prev) => state.history.map((h, i) => ({
          role: h.role as ChatMessage["role"],
          content: h.content,
          files: prev[i]?.files,
          thinking: prev[i]?.thinking,
        })));
        setBusy(false);
        setOrbState("idle");
      },
      onError: (err) => {
        setError(errorText(err));
        setBusy(false);
        setOrbState("idle");
      },
    });
  };

  const clear = async () => {
    if (conversationId) {
      await api.jarvisClear(conversationId).catch(() => undefined);
    }
    setConversationId(null);
    setMessages([]);
    setShowThinking(new Set());
    setError(null);
    setNotice(null);
  };

  const attach = async (files: File[]) => {
    setUploading(true);
    setError(null);
    try {
      const uploaded: JarvisAttachment[] = [];
      for (const f of files) uploaded.push(await uploadJarvisFile(f));
      setAttachments((a) => [...a, ...uploaded]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setUploading(false);
    }
  };

  const toggleThinking = (i: number) => setShowThinking((s) => {
    const n = new Set(s);
    if (n.has(i)) n.delete(i); else n.add(i);
    return n;
  });

  return (
    <div className="ws-jarvis">
      <section style={{ display: "flex", flexDirection: "column", minHeight: 0, minWidth: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "12px 20px", flexWrap: "wrap" }}>
          <span className="ws-chip">Local only · {model}</span>
          <span className="ws-chip">Wake word: “Hey Jarvis” · coming in M11</span>
          {models.length > 0 && (
            <select
              aria-label="Jarvis model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              style={{ background: "#171c25", color: "#eceff4", border: "1px solid rgba(255,255,255,.07)", borderRadius: 8, padding: "4px 8px", font: "inherit", fontSize: 12 }}
            >
              {models.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
            </select>
          )}
          {messages.length > 0 && (
            <button className="ws-btn small" style={{ marginLeft: "auto" }} onClick={clear} disabled={busy}>New chat</button>
          )}
        </div>

        {messages.length === 0 ? (
          // Empty chat: the orb and chips share the free height, centred, so no dead band sits above the composer.
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, padding: "8px 0" }}>
            <Orb state={orbState} compact={false} />
            <Chips
              disabled={busy}
              onPick={(p) => send(p)}
              onAskClaude={() => setNotice("Ask Claude runs in the coding agent and uses tokens. Open the Agent page to continue there.")}
            />
          </div>
        ) : (
          <>
            <Orb state={orbState} compact />
            <Conversation
              messages={messages}
              busy={busy}
              showThinking={showThinking}
              onToggleThinking={toggleThinking}
            />
          </>
        )}

        {error && (
          <div className="ws-banner danger" role="alert" style={{ margin: "0 20px 8px", maxWidth: 680, alignSelf: "center", width: "calc(100% - 40px)" }}>{error}</div>
        )}
        {notice && !error && (
          <div className="ws-banner info" role="status" style={{ margin: "0 20px 8px", maxWidth: 680, alignSelf: "center", width: "calc(100% - 40px)" }}>{notice}</div>
        )}

        <JarvisComposer
          value={input}
          onChange={setInput}
          onSend={() => send()}
          canSend={!busy && !uploading && (input.trim().length > 0 || attachments.length > 0)}
          uploading={uploading}
          attachments={attachments}
          onAttach={attach}
          onRemove={(i) => setAttachments((a) => a.filter((_, j) => j !== i))}
        />
      </section>

      <VaultPanel recent={messages.length ? [`Chat · ${messages.length} messages`] : []} />
    </div>
  );
}

function updateAt(list: ChatMessage[], i: number, fn: (m: ChatMessage) => ChatMessage): ChatMessage[] {
  return list.map((m, j) => (j === i ? fn(m) : m));
}
