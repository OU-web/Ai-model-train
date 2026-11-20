import { useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { errorText } from "../lib/format";
import { useStatus } from "../lib/store";

type Msg = { role: "user" | "agent"; text: string };
type Phase = "idle" | "thinking" | "speaking";

const PHASE_LABEL: Record<Phase, string> = { idle: "IDLE", thinking: "THINKING", speaking: "SPEAKING" };
const CHIPS = ["Summarise today’s notes", "Open a project"];

function clock() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Jarvis page. Markup and inline styles copied from ui-pages/jarvis.html; sample text replaced with live data. */
export function JarvisPage({
  sidebar,
  onAskClaude,
}: {
  sidebar: ReactNode;
  onAskClaude: (text: string) => void;
}) {
  const [status] = useStatus();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [handoffNote, setHandoffNote] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const model = status?.jarvis.model ?? null;
  const modelOk = !!status?.jarvis.available;
  const barsActive = phase === "speaking";

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || busy) return;
    setError(null);
    setHandoffNote(null);
    setBusy(true);
    setPhase("thinking");
    setInput("");
    setMessages((m) => [...m, { role: "user", text: msg }, { role: "agent", text: "" }]);
    setLog((l) => [`Message sent · ${clock()}`, ...l].slice(0, 8));
    await api.jarvisChat({
      message: msg,
      model,
      onThinking: () => {},
      onDelta: (t) => {
        setPhase("speaking");
        setMessages((m) => {
          const c = [...m];
          const last = c[c.length - 1];
          c[c.length - 1] = { ...last, text: last.text + t };
          return c;
        });
      },
      onSuccess: () => {},
      onError: (e) => setError(errorText(e)),
    });
    setBusy(false);
    setPhase("idle");
  }

  function askClaude() {
    const text = input.trim();
    if (!text) return;
    onAskClaude(text);
    setInput("");
    setHandoffNote("Sent to the Agent tab. That run uses Claude tokens.");
    setLog((l) => [`Handed to Agent · ${clock()}`, ...l].slice(0, 8));
  }

  return (
    <div style={{height: "100vh", overflow: "hidden", display: "grid", gridTemplateColumns: "264px minmax(0,1fr) 340px", background: "radial-gradient(800px 520px at 40% 45%,rgba(200,161,90,.10),transparent 65%),#06080b", color: "#eceff4", font: "14px/1.5 'IBM Plex Sans',system-ui,sans-serif"}}>
      {sidebar}
      <main style={{display: "flex", flexDirection: "column", alignItems: "center", padding: "24px 28px 22px", minWidth: "0", minHeight: "0"}}>
        <div style={{width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center"}}>
          <div style={{fontWeight: "600", fontSize: "18px"}}>
            Jarvis
          </div>
          <div style={{display: "flex", gap: "10px", fontSize: "12px"}}>
            <span style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "999px", padding: "5px 12px", color: "#a3acba"}}>
              <span style={{display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: modelOk ? "#3fb27f" : "#e5534b", boxShadow: modelOk ? "0 0 0 3px rgba(63,178,127,.2)" : "0 0 0 3px rgba(229,83,75,.2)", marginRight: "8px"}}></span>
              Local only · {model ?? "no model"}
            </span>
            <span style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "999px", padding: "5px 12px", color: "#a3acba"}}>
              Wake word: coming in M11
            </span>
          </div>
        </div>
        <div style={{position: "relative", width: "300px", height: "300px", marginTop: "18px", flex: "none", display: "grid", placeItems: "center"}}>
          <div style={{position: "absolute", inset: "0", borderRadius: "50%", border: "1px solid rgba(255,255,255,.07)"}}></div>
          <div className="ws-orb-ring" style={{position: "absolute", inset: "26px", borderRadius: "50%", border: "1px solid rgba(200,161,90,.25)", borderTopColor: "#c8a15a", animation: "turn 14s linear infinite"}}></div>
          <div className="ws-orb-core" style={{width: "150px", height: "150px", borderRadius: "50%", background: "radial-gradient(circle at 35% 30%,#f6e6bd,#c8a15a 38%,#6b4a1c 72%,#1a1305)", boxShadow: "0 0 90px 12px rgba(200,161,90,.35),inset 0 -18px 40px rgba(0,0,0,.45)", animation: "breathe 4.5s ease-in-out infinite"}}></div>
        </div>
        <div style={{marginTop: "6px", fontSize: "13px", letterSpacing: ".14em", color: "#c8a15a"}} aria-live="polite">
          {PHASE_LABEL[phase]}
        </div>
        <div style={{display: "flex", gap: "5px", alignItems: "center", height: "34px", marginTop: "12px"}} aria-hidden="true">
          {[["26px", "1.1s"], ["14px", "0.9s"], ["30px", "1.3s"], ["18px", "1s"], ["24px", "1.2s"], ["12px", "0.8s"], ["28px", "1.4s"]].map(([h, d], i) => (
            <span key={i} className="ws-bar" style={{width: "3px", height: h, borderRadius: "2px", background: "#c8a15a", animation: barsActive ? `bar ${d} ease-in-out infinite` : undefined}}></span>
          ))}
        </div>
        <div style={{marginTop: "20px", width: "100%", maxWidth: "680px", flex: "1", minHeight: "0", overflowY: "auto", display: "flex", flexDirection: "column", gap: "14px"}}>
          {messages.length === 0 && (
            <div style={{color: "#7a8596", textAlign: "center", marginTop: "24px"}}>
              Say something to Jarvis, or pick a chip below.
            </div>
          )}
          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} style={{alignSelf: "flex-end", maxWidth: "520px", background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px 14px 4px 14px", padding: "10px 14px"}}>
                {m.text}
              </div>
            ) : (
              <div key={i} style={{maxWidth: "560px", color: "#eceff4", whiteSpace: "pre-wrap"}}>
                {m.text || (busy && i === messages.length - 1 ? "…" : "")}
              </div>
            ),
          )}
          {error && <div className="ws-note err" role="alert">{error}</div>}
        </div>
        <div style={{marginTop: "16px", display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center"}}>
          {CHIPS.map((c) => (
            <button key={c} disabled={busy} onClick={() => send(c)} style={{height: "38px", padding: "0 16px", borderRadius: "999px", border: "1px solid rgba(255,255,255,.12)", background: "#10141b", color: "#eceff4"}}>
              {c}
            </button>
          ))}
          <button disabled={!input.trim()} onClick={askClaude} style={{height: "38px", padding: "0 16px", borderRadius: "999px", border: "1px solid rgba(200,161,90,.45)", background: "rgba(200,161,90,.12)", color: "#c8a15a"}}>
            Ask Claude… (uses tokens)
          </button>
        </div>
        {handoffNote && <div role="status" style={{marginTop: "8px", fontSize: "12px", color: "#7a8596"}}>{handoffNote}</div>}
        <form
          style={{marginTop: "14px", width: "100%", maxWidth: "680px", background: "#10141b", border: "1px solid rgba(255,255,255,.12)", borderRadius: "18px", padding: "10px 12px", display: "flex", alignItems: "center", gap: "8px", boxSizing: "border-box", boxShadow: "0 14px 34px -14px rgba(0,0,0,.65)"}}
          onSubmit={(e) => { e.preventDefault(); send(input); }}
        >
          <button type="button" aria-label="Attach files" disabled title="Attachments for Jarvis come later" style={{width: "34px", height: "34px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", flex: "none"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
              <path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-8-8L13 4.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a1.5 1.5 0 0 1-2-2L15 8" />
            </svg>
          </button>
          <label htmlFor="jarvis-msg" style={{position: "absolute", left: "-9999px"}}>
            Message Jarvis
          </label>
          <input id="jarvis-msg" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Talk or type to Jarvis…" style={{flex: "1", minWidth: "0", height: "36px", background: "transparent", border: "0", outline: "0", color: "#eceff4", fontSize: "14px"}} />
          <button type="button" aria-label="Hold to talk" disabled title="Voice input comes in M11" style={{width: "36px", height: "36px", borderRadius: "50%", border: "1px solid rgba(200,161,90,.45)", background: "rgba(200,161,90,.12)", flex: "none"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
          <button type="submit" aria-label="Send" disabled={busy || !input.trim()} style={{width: "36px", height: "36px", borderRadius: "50%", border: "0", background: "#c8a15a", color: "#1a1305", fontSize: "16px", fontWeight: "600", flex: "none"}}>
            ↑
          </button>
        </form>
      </main>
      <aside style={{borderLeft: "1px solid rgba(255,255,255,.07)", background: "rgba(11,14,19,.78)", padding: "22px 18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", fontSize: "13px"}}>
        <div style={{fontSize: "12px", letterSpacing: ".08em", color: "#7a8596"}}>
          LINKED VAULT · OBSIDIAN
        </div>
        <div style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", padding: "12px 14px", color: "#7a8596"}}>
          Connect your vault in M9
        </div>
        <div style={{fontSize: "12px", letterSpacing: ".08em", color: "#7a8596", marginTop: "6px"}}>
          RECENT
        </div>
        <div style={{color: "#a3acba", lineHeight: "1.7"}}>
          {log.length === 0 ? <span style={{color: "#7a8596"}}>Nothing yet this session.</span> : log.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div style={{marginTop: "auto", fontSize: "12px", color: "#7a8596"}}>
          Nothing leaves this PC unless you say “ask Claude”.
        </div>
      </aside>
    </div>
  );
}
