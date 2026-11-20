<div style={{minHeight: "100vh", display: "flex", flexWrap: "wrap", background: "radial-gradient(900px 480px at 28% -8%,rgba(200,161,90,.11),transparent 60%),radial-gradient(700px 420px at 100% 0,rgba(127,176,232,.07),transparent 60%),#06080b", color: "#eceff4", font: "14px/1.5 'IBM Plex Sans',system-ui,sans-serif"}}>
  <aside style={{flex: "1 1 264px", background: "rgba(11,14,19,.78)", borderRight: "1px solid rgba(255,255,255,.07)", padding: "20px 14px", display: "flex", flexDirection: "column", gap: "18px", boxSizing: "border-box"}}>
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
      <a href="#jarvis" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Jarvis
      </a>
      <a href="#dashboard" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", background: "#171c25", color: "#eceff4", fontWeight: "500"}} aria-current="page">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  <main style={{flex: "999 1 0", minWidth: "60%", display: "flex", flexDirection: "column"}}>
    <header style={{minHeight: "60px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "12px 28px", borderBottom: "1px solid rgba(255,255,255,.07)", boxSizing: "border-box"}}>
      <div>
        <h1 style={{margin: "0", fontSize: "17px", fontWeight: "600"}}>
          Dashboard
        </h1>
        <div style={{fontSize: "12.5px", color: "#7a8596"}}>
          Claude Pro, FreeLLMAPI, local models and this PC
        </div>
      </div>
      <div style={{display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center"}}>
        <span style={{fontSize: "12.5px", color: "#7a8596"}}>
          Updated 12:41
        </span>
        <div role="group" aria-label="Time range" style={{display: "inline-flex", background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "10px", padding: "3px"}}>
          <button type="button" aria-pressed="false" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "transparent", color: "#a3acba"}}>
            Today
          </button>
          <button type="button" aria-pressed="true" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "rgba(200,161,90,.16)", color: "#c8a15a", fontWeight: "500"}}>
            7 days
          </button>
          <button type="button" aria-pressed="false" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "transparent", color: "#a3acba"}}>
            30 days
          </button>
        </div>
        <button type="button" style={{height: "36px", padding: "0 14px", borderRadius: "10px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          Refresh
        </button>
      </div>
    </header>
    <div style={{padding: "24px 28px 32px", display: "flex", flexDirection: "column", gap: "20px", boxSizing: "border-box", width: "100%"}}>
      <div style={{display: "flex", flexWrap: "wrap", gap: "20px"}}>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "2 1 520px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />
                </svg>
              </span>
              Claude Pro
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                Logged in · claude-pro
              </span>
              <span style={{color: "#7a8596"}}>
                Updated 4 min ago
              </span>
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "8px 18px"}}>
            <div style={{fontSize: "52px", fontWeight: "600", lineHeight: "1"}}>
              23%
            </div>
            <div style={{paddingBottom: "4px"}}>
              <div>
                of your 5-hour limit used
              </div>
              <div style={{fontSize: "12.5px", color: "#a3acba"}}>
                Resets at 15:40 · in 2 h 59 min
              </div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                5-hour limit
              </span>
              <span>
                23%
              </span>
            </div>
            <div role="meter" aria-label="5-hour limit" aria-valuemin="0" aria-valuemax="100" aria-valuenow="23" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "23%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                Weekly limit
              </span>
              <span>
                41% · resets Mon 09:00
              </span>
            </div>
            <div role="meter" aria-label="Weekly limit" aria-valuemin="0" aria-valuemax="100" aria-valuenow="41" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "41%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px 32px", borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: "14px"}}>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Sessions this week
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                11
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Lines changed
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                <span style={{color: "#3fb27f"}}>
                  +2,184
                </span>
                {" "}
                <span style={{color: "#e5534b"}}>
                  −312
                </span>
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Est. API value
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                $18.40
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Claude Code's estimate at API prices
              </div>
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px"}}>
            <div style={{fontSize: "12px", color: "#7a8596", maxWidth: "440px"}}>
              The limit is shared with your claude.ai chats. Numbers come from Claude Code's status line; chats on claude.ai only show up after your next Claude Code message.
            </div>
            <button type="button" style={{height: "36px", padding: "0 14px", borderRadius: "10px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 17l6-5-6-5" />
                <path d="M12 19h8" />
              </svg>
              Open Claude Code
            </button>
          </div>
        </section>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "1 1 320px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 17l6-5-6-5" />
                  <path d="M12 19h8" />
                </svg>
              </span>
              Claude Code sessions
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{color: "#7a8596"}}>
                Pro · today
              </span>
            </div>
          </div>
          <div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{minWidth: "0"}}>
                <div style={{fontWeight: "500"}}>
                  m6 attack tests
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  claude-gui · 1 h 12 min
                </div>
              </div>
              <div style={{textAlign: "right", fontSize: "12.5px", fontVariantNumeric: "tabular-nums"}}>
                <div>
                  <span style={{color: "#3fb27f"}}>
                    +412
                  </span>
                  {" "}
                  <span style={{color: "#e5534b"}}>
                    −38
                  </span>
                </div>
                <div style={{color: "#a3acba"}}>
                  ≈ $3.10
                </div>
              </div>
            </div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{minWidth: "0"}}>
                <div style={{fontWeight: "500"}}>
                  dashboard plan
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  claude-gui · 24 min
                </div>
              </div>
              <div style={{textAlign: "right", fontSize: "12.5px", fontVariantNumeric: "tabular-nums"}}>
                <div>
                  <span style={{color: "#3fb27f"}}>
                    +96
                  </span>
                  {" "}
                  <span style={{color: "#e5534b"}}>
                    −12
                  </span>
                </div>
                <div style={{color: "#a3acba"}}>
                  ≈ $0.84
                </div>
              </div>
            </div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{minWidth: "0"}}>
                <div style={{fontWeight: "500"}}>
                  esp32 servo jitter
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  robot-arm · 9 min
                </div>
              </div>
              <div style={{textAlign: "right", fontSize: "12.5px", fontVariantNumeric: "tabular-nums"}}>
                <div>
                  <span style={{color: "#3fb27f"}}>
                    +18
                  </span>
                  {" "}
                  <span style={{color: "#e5534b"}}>
                    −4
                  </span>
                </div>
                <div style={{color: "#a3acba"}}>
                  ≈ $0.21
                </div>
              </div>
            </div>
          </div>
          <div style={{fontSize: "12px", color: "#7a8596"}}>
            ≈ is Claude Code's estimate at API prices. You pay the flat Pro price.
          </div>
        </section>
      </div>
      <div style={{display: "flex", flexWrap: "wrap", gap: "20px"}}>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "1 1 300px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h10" />
                  <circle cx="18" cy="17" r="2" />
                </svg>
              </span>
              FreeLLMAPI
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                Gateway online
              </span>
              <span style={{color: "#7a8596", fontFamily: "'IBM Plex Mono',monospace"}}>
                127.0.0.1:31415
              </span>
            </div>
          </div>
          <div style={{display: "flex", gap: "28px", flexWrap: "wrap"}}>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Agent runs
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                14
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Tokens
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                412K
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Saved vs paid APIs
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                $6.10
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                FreeLLMAPI estimate
              </div>
            </div>
          </div>
          <div style={{display: "grid", gap: "8px"}}>
            <div style={{fontSize: "12px", color: "#a3acba"}}>
              Tokens per day
            </div>
            <svg viewBox="0 0 320 76" width="100%" style={{display: "block", height: "auto"}} role="img" aria-label="FreeLLMAPI tokens per day, last 7 days. Today 412 thousand.">
              <line x1="0" y1="56" x2="320" y2="56" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
              <g>
                <title>
                  Fri 13 Nov: 288K tokens
                </title>
                <path d="M12.9,56 V38.9 Q12.9,34.9 16.9,34.9 H28.9 Q32.9,34.9 32.9,38.9 V56 Z" fill="#3a414d" />
              </g>
              <text x="22.9" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Fri
              </text>
              <g>
                <title>
                  Sat 14 Nov: 512K tokens
                </title>
                <path d="M58.6,56 V22.5 Q58.6,18.5 62.6,18.5 H74.6 Q78.6,18.5 78.6,22.5 V56 Z" fill="#3a414d" />
              </g>
              <text x="68.6" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Sat
              </text>
              <g>
                <title>
                  Sun 15 Nov: 190K tokens
                </title>
                <path d="M104.3,56 V46.1 Q104.3,42.1 108.3,42.1 H120.3 Q124.3,42.1 124.3,46.1 V56 Z" fill="#3a414d" />
              </g>
              <text x="114.3" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Sun
              </text>
              <g>
                <title>
                  Mon 16 Nov: 655K tokens
                </title>
                <path d="M150.0,56 V12.0 Q150.0,8.0 154.0,8.0 H166.0 Q170.0,8.0 170.0,12.0 V56 Z" fill="#3a414d" />
              </g>
              <text x="160.0" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Mon
              </text>
              <g>
                <title>
                  Tue 17 Nov: 431K tokens
                </title>
                <path d="M195.7,56 V28.4 Q195.7,24.4 199.7,24.4 H211.7 Q215.7,24.4 215.7,28.4 V56 Z" fill="#3a414d" />
              </g>
              <text x="205.7" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Tue
              </text>
              <g>
                <title>
                  Wed 18 Nov: 386K tokens
                </title>
                <path d="M241.4,56 V31.7 Q241.4,27.7 245.4,27.7 H257.4 Q261.4,27.7 261.4,31.7 V56 Z" fill="#3a414d" />
              </g>
              <text x="251.4" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Wed
              </text>
              <g>
                <title>
                  Thu 19 Nov: 412K tokens
                </title>
                <path d="M287.1,56 V29.8 Q287.1,25.8 291.1,25.8 H303.1 Q307.1,25.8 307.1,29.8 V56 Z" fill="#c8a15a" />
              </g>
              <text x="297.1" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Today
              </text>
            </svg>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "10px", fontSize: "12.5px", color: "#a3acba"}}>
            <div style={{display: "flex", gap: "14px", flexWrap: "wrap"}}>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                12 finished
              </span>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#e5534b", boxShadow: "0 0 0 3px rgba(229,83,75,.2)", flex: "none"}} aria-hidden="true"></span>
                1 failed
              </span>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#e8853d", boxShadow: "0 0 0 3px rgba(232,133,61,.2)", flex: "none"}} aria-hidden="true"></span>
                1 denied
              </span>
            </div>
            <button type="button" style={{height: "30px", padding: "0 12px", borderRadius: "8px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4h6v6" />
                <path d="M20 4l-9 9" />
                <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
              </svg>
              Open gateway
            </button>
          </div>
        </section>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "1 1 300px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="8" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </span>
              Jarvis · local
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                qwen3:8b loaded
              </span>
            </div>
          </div>
          <div style={{display: "flex", gap: "28px", flexWrap: "wrap"}}>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Replies
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                38
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Tokens
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                21.4K
              </div>
            </div>
            <div style={{display: "grid", gap: "2px", minWidth: "0"}}>
              <div style={{fontSize: "12px", color: "#a3acba"}}>
                Speed
              </div>
              <div style={{fontSize: "22px", fontWeight: "600", lineHeight: "1.25"}}>
                52 tok/s
              </div>
            </div>
          </div>
          <div style={{display: "grid", gap: "8px"}}>
            <div style={{fontSize: "12px", color: "#a3acba"}}>
              Tokens per day
            </div>
            <svg viewBox="0 0 320 76" width="100%" style={{display: "block", height: "auto"}} role="img" aria-label="Jarvis tokens per day, last 7 days. Today 21.4 thousand.">
              <line x1="0" y1="56" x2="320" y2="56" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
              <g>
                <title>
                  Fri 13 Nov: 12.1K tokens
                </title>
                <path d="M12.9,56 V40.8 Q12.9,36.8 16.9,36.8 H28.9 Q32.9,36.8 32.9,40.8 V56 Z" fill="#3a414d" />
              </g>
              <text x="22.9" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Fri
              </text>
              <g>
                <title>
                  Sat 14 Nov: 18.4K tokens
                </title>
                <path d="M58.6,56 V30.9 Q58.6,26.9 62.6,26.9 H74.6 Q78.6,26.9 78.6,30.9 V56 Z" fill="#3a414d" />
              </g>
              <text x="68.6" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Sat
              </text>
              <g>
                <title>
                  Sun 15 Nov: 9.8K tokens
                </title>
                <path d="M104.3,56 V44.5 Q104.3,40.5 108.3,40.5 H120.3 Q124.3,40.5 124.3,44.5 V56 Z" fill="#3a414d" />
              </g>
              <text x="114.3" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Sun
              </text>
              <g>
                <title>
                  Mon 16 Nov: 25K tokens
                </title>
                <path d="M150.0,56 V20.4 Q150.0,16.4 154.0,16.4 H166.0 Q170.0,16.4 170.0,20.4 V56 Z" fill="#3a414d" />
              </g>
              <text x="160.0" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Mon
              </text>
              <g>
                <title>
                  Tue 17 Nov: 16.2K tokens
                </title>
                <path d="M195.7,56 V34.3 Q195.7,30.3 199.7,30.3 H211.7 Q215.7,30.3 215.7,34.3 V56 Z" fill="#3a414d" />
              </g>
              <text x="205.7" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Tue
              </text>
              <g>
                <title>
                  Wed 18 Nov: 30.3K tokens
                </title>
                <path d="M241.4,56 V12.0 Q241.4,8.0 245.4,8.0 H257.4 Q261.4,8.0 261.4,12.0 V56 Z" fill="#3a414d" />
              </g>
              <text x="251.4" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Wed
              </text>
              <g>
                <title>
                  Thu 19 Nov: 21.4K tokens
                </title>
                <path d="M287.1,56 V26.1 Q287.1,22.1 291.1,22.1 H303.1 Q307.1,22.1 307.1,26.1 V56 Z" fill="#c8a15a" />
              </g>
              <text x="297.1" y="71" textAnchor="middle" fontSize="11" fill="#7a8596" fontFamily="IBM Plex Sans, sans-serif">
                Today
              </text>
            </svg>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "10px", fontSize: "12.5px", color: "#a3acba"}}>
            <span>
              6.2 GB in VRAM · unloads in 3 min
            </span>
            <button type="button" style={{height: "30px", padding: "0 12px", borderRadius: "8px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              Free VRAM
            </button>
          </div>
        </section>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "1 1 300px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                  <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
                </svg>
              </span>
              This PC
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{color: "#7a8596"}}>
                Ryzen 5 7600X3D · RTX 5060 Ti
              </span>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                CPU
              </span>
              <span>
                18%
              </span>
            </div>
            <div role="meter" aria-label="CPU" aria-valuemin="0" aria-valuemax="100" aria-valuenow="18" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "18%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                RAM
              </span>
              <span>
                11.2 of 16 GB
              </span>
            </div>
            <div role="meter" aria-label="RAM" aria-valuemin="0" aria-valuemax="100" aria-valuenow="70" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "70%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                GPU
              </span>
              <span>
                34% · 61 °C
              </span>
            </div>
            <div role="meter" aria-label="GPU" aria-valuemin="0" aria-valuemax="100" aria-valuenow="34" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "34%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                VRAM
              </span>
              <span>
                7.9 of 16 GB
              </span>
            </div>
            <div role="meter" aria-label="VRAM" aria-valuemin="0" aria-valuemax="100" aria-valuenow="49" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "49%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                Disk D:
              </span>
              <span>
                212 GB free
              </span>
            </div>
            <div role="meter" aria-label="Disk D:" aria-valuemin="0" aria-valuemax="100" aria-valuenow="77" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "77%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
          </div>
        </section>
      </div>
      <div style={{display: "flex", flexWrap: "wrap", gap: "20px"}}>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "3 1 700px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              Recent agent runs
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{color: "#7a8596"}}>
                FreeLLMAPI · Undo restores the project from its checkpoint
              </span>
            </div>
          </div>
          <div style={{overflowX: "auto", margin: "0 -8px"}}>
            <table style={{borderCollapse: "collapse", width: "100%", minWidth: "680px", fontSize: "13px"}}>
              <thead>
                <tr>
                  <th style={{textAlign: "left", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Time
                  </th>
                  <th style={{textAlign: "left", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Project
                  </th>
                  <th style={{textAlign: "left", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Task
                  </th>
                  <th style={{textAlign: "left", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Mode
                  </th>
                  <th style={{textAlign: "right", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Turns
                  </th>
                  <th style={{textAlign: "right", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Tokens
                  </th>
                  <th style={{textAlign: "left", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    Result
                  </th>
                  <th style={{textAlign: "right", fontWeight: "500", color: "#7a8596", fontSize: "12px", padding: "8px 12px", borderBottom: "1px solid rgba(255,255,255,.07)", whiteSpace: "nowrap"}}>
                    <span style={{position: "absolute", left: "-9999px"}}>
                      Actions
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba", fontFamily: "'IBM Plex Mono',monospace", fontSize: "12.5px"}}>
                      12:38
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba"}}>
                      calorie-tracker
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    Continue the report
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "rgba(200,161,90,.14)", color: "#c8a15a"}}>
                      Auto
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    9
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    48.2K
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                      <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                      Finished
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    <button type="button" aria-label="Undo: Continue the report" title="Undo this run" style={{width: "30px", height: "30px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#a3acba", display: "inline-grid", placeItems: "center", padding: "0"}}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 14L4 9l5-5" />
                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                      </svg>
                    </button>
                  </td>
                </tr>
                <tr>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba", fontFamily: "'IBM Plex Mono',monospace", fontSize: "12.5px"}}>
                      12:05
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba"}}>
                      claude-gui
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    Fix the project dropdown
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "#171c25", color: "#a3acba"}}>
                      Ask
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    6
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    31.0K
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                      <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                      Finished
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    <button type="button" aria-label="Undo: Fix the project dropdown" title="Undo this run" style={{width: "30px", height: "30px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#a3acba", display: "inline-grid", placeItems: "center", padding: "0"}}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 14L4 9l5-5" />
                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                      </svg>
                    </button>
                  </td>
                </tr>
                <tr>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba", fontFamily: "'IBM Plex Mono',monospace", fontSize: "12.5px"}}>
                      11:47
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba"}}>
                      agent-test
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    Landing page hero
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "rgba(200,161,90,.14)", color: "#c8a15a"}}>
                      Auto
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    14
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    77.5K
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                      <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#e8853d", boxShadow: "0 0 0 3px rgba(232,133,61,.2)", flex: "none"}} aria-hidden="true"></span>
                      1 denied
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    <button type="button" aria-label="Undo: Landing page hero" title="Undo this run" style={{width: "30px", height: "30px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#a3acba", display: "inline-grid", placeItems: "center", padding: "0"}}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 14L4 9l5-5" />
                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                      </svg>
                    </button>
                  </td>
                </tr>
                <tr>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba", fontFamily: "'IBM Plex Mono',monospace", fontSize: "12.5px"}}>
                      10:12
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba"}}>
                      robot-arm
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    Fix the PlatformIO build
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "#171c25", color: "#a3acba"}}>
                      Ask
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    4
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    12.9K
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                      <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#e5534b", boxShadow: "0 0 0 3px rgba(229,83,75,.2)", flex: "none"}} aria-hidden="true"></span>
                      Failed
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    <button type="button" aria-label="Undo: Fix the PlatformIO build" title="Undo this run" style={{width: "30px", height: "30px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#a3acba", display: "inline-grid", placeItems: "center", padding: "0"}}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 14L4 9l5-5" />
                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                      </svg>
                    </button>
                  </td>
                </tr>
                <tr>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba", fontFamily: "'IBM Plex Mono',monospace", fontSize: "12.5px"}}>
                      09:30
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{color: "#a3acba"}}>
                      claude-gui
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    Write the upload tests
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "rgba(229,83,75,.14)", color: "#f08a84"}}>
                      Unrestricted
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    11
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    64.3K
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap"}}>
                    <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                      <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                      Finished
                    </span>
                  </td>
                  <td style={{padding: "11px 12px", borderBottom: "1px solid rgba(255,255,255,.05)", whiteSpace: "nowrap", textAlign: "right", fontVariantNumeric: "tabular-nums"}}>
                    <button type="button" aria-label="Undo: Write the upload tests" title="Undo this run" style={{width: "30px", height: "30px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#a3acba", display: "inline-grid", placeItems: "center", padding: "0"}}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 14L4 9l5-5" />
                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                      </svg>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <section style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "18px 20px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)", display: "flex", flexDirection: "column", gap: "16px", minWidth: "0", flex: "1 1 300px"}}>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap"}}>
            <h2 style={{margin: "0", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", fontWeight: "600"}}>
              <span style={{color: "#a3acba", display: "flex"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="6" width="18" height="13" rx="2" />
                  <path d="M3 10h18M16 14.5h2" />
                </svg>
              </span>
              Spend this month
            </h2>
            <div style={{fontSize: "12.5px", color: "#a3acba", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap"}}>
              <span style={{color: "#7a8596"}}>
                November
              </span>
            </div>
          </div>
          <div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div>
                <div>
                  Claude Pro
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  Set your price in Settings
                </div>
              </div>
              <div style={{fontWeight: "500", textAlign: "right"}}>
                <span style={{color: "#7a8596"}}>
                  [YOUR PLAN PRICE]
                </span>
              </div>
            </div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div>
                <div>
                  Phone calls
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  Not set up yet (M17)
                </div>
              </div>
              <div style={{fontWeight: "500", textAlign: "right"}}>
                ₹0 of ₹300
              </div>
            </div>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div>
                <div>
                  APIs and tools
                </div>
                <div style={{fontSize: "12px", color: "#7a8596"}}>
                  FreeLLMAPI, Ollama and voice are free
                </div>
              </div>
              <div style={{fontWeight: "500", textAlign: "right"}}>
                ₹0
              </div>
            </div>
          </div>
          <div style={{display: "grid", gap: "6px"}}>
            <div style={{display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "12.5px"}}>
              <span style={{color: "#a3acba"}}>
                Calling budget
              </span>
              <span>
                0%
              </span>
            </div>
            <div role="meter" aria-label="Calling budget" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" style={{height: "8px", borderRadius: "999px", background: "rgba(200,161,90,.16)", overflow: "hidden"}}>
              <div style={{width: "0%", height: "100%", borderRadius: "999px", background: "#c8a15a"}}></div>
            </div>
            <div style={{fontSize: "12px", color: "#7a8596"}}>
              Calls stop at the cap. Warning at 80%.
            </div>
          </div>
          <div style={{fontSize: "12.5px", color: "#a3acba"}}>
            Everything except Claude Pro: 
            <span style={{color: "#eceff4", fontWeight: "600"}}>
              ₹0
            </span>
          </div>
        </section>
      </div>
      <div style={{fontSize: "12px", color: "#7a8596", textAlign: "center"}}>
        Refreshes every 30 seconds while this page is open. Nothing here is sent anywhere.
      </div>
    </div>
  </main>
</div>
