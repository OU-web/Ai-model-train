import React from "react";

/** Right column. The vault link comes in M9, so the card says so until then. `recent` is the Jarvis action log. */
export function VaultPanel({ recent }: { recent: string[] }) {
  return (
    <aside style={{ borderLeft: "1px solid rgba(255,255,255,.07)", background: "#10141b", padding: 16, display: "flex", flexDirection: "column", gap: 14, minHeight: 0, overflowY: "auto" }}>
      <div className="ws-panel-card">
        <div className="ws-muted" style={{ fontSize: 11, letterSpacing: ".08em", marginBottom: 6 }}>LINKED VAULT · OBSIDIAN</div>
        <div style={{ fontSize: 13 }}>Connect your vault in M9</div>
      </div>

      <div>
        <div className="ws-muted" style={{ fontSize: 11, letterSpacing: ".08em", marginBottom: 8 }}>RECENT</div>
        {recent.length === 0
          ? <p className="ws-muted" style={{ fontSize: 13, margin: 0 }}>Nothing yet this session.</p>
          : <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              {recent.map((r, i) => <li key={i} className="ws-mono">{r}</li>)}
            </ul>}
      </div>

      <p className="ws-muted" style={{ fontSize: 12, marginTop: "auto", marginBottom: 0 }}>
        Nothing leaves this PC unless you say “ask Claude”.
      </p>
    </aside>
  );
}
