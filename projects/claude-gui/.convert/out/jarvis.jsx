<div style={{height: "100vh", overflow: "hidden", display: "grid", gridTemplateColumns: "264px minmax(0,1fr) 340px", background: "radial-gradient(800px 520px at 40% 45%,rgba(200,161,90,.10),transparent 65%),#06080b", color: "#eceff4", font: "14px/1.5 'IBM Plex Sans',system-ui,sans-serif"}}>
  <aside style={{overflowY: "auto", background: "rgba(11,14,19,.78)", borderRight: "1px solid rgba(255,255,255,.07)", padding: "20px 14px", display: "flex", flexDirection: "column", gap: "18px", boxSizing: "border-box"}}>
    <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "0 6px"}}>
      <div style={{width: "30px", height: "30px", borderRadius: "9px", background: "#c8a15a", color: "#1a1305", display: "grid", placeItems: "center", fontWeight: "600"}}>
        C
      </div>
      <div>
        <div style={{fontWeight: "600"}}>
          claude-gui
        </div>
        <div style={{fontSize: "12px", color: "#7a8596"}}>
          Local workspace
        </div>
      </div>
    </div>
    <nav aria-label="Main" style={{display: "flex", flexWrap: "wrap", gap: "4px"}}>
      <a href="#agent" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        Agent
      </a>
      <a href="#jarvis" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", background: "#171c25", color: "#eceff4", fontWeight: "500"}} aria-current="page">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Jarvis
      </a>
      <a href="#dashboard" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
        Dashboard
      </a>
      <a href="#settings" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
          <circle cx="15" cy="6" r="2" />
          <circle cx="9" cy="12" r="2" />
          <circle cx="17" cy="18" r="2" />
        </svg>
        Settings
      </a>
    </nav>
    <div style={{marginTop: "auto", borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: "14px", display: "grid", gap: "8px", fontSize: "12px", color: "#a3acba"}}>
      <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
        qwen3:8b · local
      </span>
      <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
        Gateway connected
      </span>
      <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
        Claude Pro · 23% of 5-hour limit
      </span>
    </div>
  </aside>
  <main style={{display: "flex", flexDirection: "column", alignItems: "center", padding: "24px 28px 22px", minWidth: "0", minHeight: "0"}}>
    <div style={{width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center"}}>
      <div style={{fontWeight: "600", fontSize: "18px"}}>
        Jarvis
      </div>
      <div style={{display: "flex", gap: "10px", fontSize: "12px"}}>
        <span style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "999px", padding: "5px 12px", color: "#a3acba"}}>
          <span style={{display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", marginRight: "8px"}}></span>
          Local only · qwen3:8b
        </span>
        <span style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "999px", padding: "5px 12px", color: "#a3acba"}}>
          Wake word: “Hey Jarvis”
        </span>
      </div>
    </div>
    <div style={{position: "relative", width: "300px", height: "300px", marginTop: "18px", flex: "none", display: "grid", placeItems: "center"}}>
      <div style={{position: "absolute", inset: "0", borderRadius: "50%", border: "1px solid rgba(255,255,255,.07)"}}></div>
      <div style={{position: "absolute", inset: "26px", borderRadius: "50%", border: "1px solid rgba(200,161,90,.25)", borderTopColor: "#c8a15a", animation: "turn 14s linear infinite"}}></div>
      <div style={{width: "150px", height: "150px", borderRadius: "50%", background: "radial-gradient(circle at 35% 30%,#f6e6bd,#c8a15a 38%,#6b4a1c 72%,#1a1305)", boxShadow: "0 0 90px 12px rgba(200,161,90,.35),inset 0 -18px 40px rgba(0,0,0,.45)", animation: "breathe 4.5s ease-in-out infinite"}}></div>
    </div>
    <div style={{marginTop: "6px", fontSize: "13px", letterSpacing: ".14em", color: "#c8a15a"}}>
      LISTENING
    </div>
    <div style={{display: "flex", gap: "5px", alignItems: "center", height: "34px", marginTop: "12px"}} aria-hidden="true">
      <span style={{width: "3px", height: "26px", borderRadius: "2px", background: "#c8a15a", animation: "bar 1.1s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "14px", borderRadius: "2px", background: "#c8a15a", animation: "bar 0.9s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "30px", borderRadius: "2px", background: "#c8a15a", animation: "bar 1.3s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "18px", borderRadius: "2px", background: "#c8a15a", animation: "bar 1s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "24px", borderRadius: "2px", background: "#c8a15a", animation: "bar 1.2s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "12px", borderRadius: "2px", background: "#c8a15a", animation: "bar 0.8s ease-in-out infinite"}}></span>
      <span style={{width: "3px", height: "28px", borderRadius: "2px", background: "#c8a15a", animation: "bar 1.4s ease-in-out infinite"}}></span>
    </div>
    <div style={{marginTop: "20px", width: "100%", maxWidth: "680px", flex: "1", minHeight: "0", overflowY: "auto", display: "flex", flexDirection: "column", gap: "14px"}}>
      <div style={{alignSelf: "flex-end", maxWidth: "520px", background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px 14px 4px 14px", padding: "10px 14px"}}>
        Summarise my Obsidian notes from today and open calorie-tracker.
      </div>
      <div style={{maxWidth: "560px", color: "#eceff4"}}>
        Today you planned the weekly summary and noted two bugs in the calorie form. I opened calorie-tracker in the Agent tab.
      </div>
    </div>
    <div style={{marginTop: "16px", display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center"}}>
      <button style={{height: "38px", padding: "0 16px", borderRadius: "999px", border: "1px solid rgba(255,255,255,.12)", background: "#10141b", color: "#eceff4"}}>
        Summarise today’s notes
      </button>
      <button style={{height: "38px", padding: "0 16px", borderRadius: "999px", border: "1px solid rgba(255,255,255,.12)", background: "#10141b", color: "#eceff4"}}>
        Open a project
      </button>
      <button style={{height: "38px", padding: "0 16px", borderRadius: "999px", border: "1px solid rgba(200,161,90,.45)", background: "rgba(200,161,90,.12)", color: "#c8a15a"}}>
        Ask Claude… (uses tokens)
      </button>
    </div>
    <div style={{marginTop: "14px", width: "100%", maxWidth: "680px", background: "#10141b", border: "1px solid rgba(255,255,255,.12)", borderRadius: "18px", padding: "10px 12px", display: "flex", alignItems: "center", gap: "8px", boxSizing: "border-box", boxShadow: "0 14px 34px -14px rgba(0,0,0,.65)"}}>
      <button aria-label="Attach files" style={{width: "34px", height: "34px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", flex: "none"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
          <path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-8-8L13 4.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a1.5 1.5 0 0 1-2-2L15 8" />
        </svg>
      </button>
      <label htmlFor="jarvis-msg" style={{position: "absolute", left: "-9999px"}}>
        Message Jarvis
      </label>
      <input id="jarvis-msg" placeholder="Talk or type to Jarvis…" style={{flex: "1", minWidth: "0", height: "36px", background: "transparent", border: "0", outline: "0", color: "#eceff4", fontSize: "14px"}} />
      <button aria-label="Hold to talk" style={{width: "36px", height: "36px", borderRadius: "50%", border: "1px solid rgba(200,161,90,.45)", background: "rgba(200,161,90,.12)", flex: "none"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
      </button>
      <button aria-label="Send" style={{width: "36px", height: "36px", borderRadius: "50%", border: "0", background: "#c8a15a", color: "#1a1305", fontSize: "16px", fontWeight: "600", flex: "none"}}>
        ↑
      </button>
    </div>
  </main>
  <aside style={{borderLeft: "1px solid rgba(255,255,255,.07)", background: "rgba(11,14,19,.78)", padding: "22px 18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", fontSize: "13px"}}>
    <div style={{fontSize: "11px", letterSpacing: ".08em", color: "#7a8596"}}>
      LINKED VAULT · OBSIDIAN
    </div>
    <div style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", padding: "12px 14px"}}>
      <div style={{fontWeight: "500"}}>
        Daily/2026-11-18.md
      </div>
      <div style={{fontSize: "12px", color: "#7a8596"}}>
        Read just now
      </div>
    </div>
    <div style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", padding: "12px 14px"}}>
      <div style={{fontWeight: "500"}}>
        Projects/calorie-tracker.md
      </div>
      <div style={{fontSize: "12px", color: "#7a8596"}}>
        Read just now
      </div>
    </div>
    <div style={{fontSize: "11px", letterSpacing: ".08em", color: "#7a8596", marginTop: "6px"}}>
      RECENT
    </div>
    <div style={{color: "#a3acba", lineHeight: "1.7"}}>
      Timer set · 25 min
      <br />
      Note saved · Ideas/gui.md
      <br />
      Project opened · claude-gui
    </div>
    <div style={{marginTop: "auto", fontSize: "12px", color: "#7a8596"}}>
      Nothing leaves this PC unless you say “ask Claude”.
    </div>
  </aside>
</div>
