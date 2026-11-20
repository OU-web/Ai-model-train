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
      <a href="#dashboard" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
        Dashboard
      </a>
      <a href="#settings" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", background: "#171c25", color: "#eceff4", fontWeight: "500"}} aria-current="page">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
          Settings
        </h1>
        <div style={{fontSize: "12.5px", color: "#7a8596"}}>
          Saved on this PC in claude-gui/data/settings.json · no keys or passwords are stored
        </div>
      </div>
      <div style={{display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center"}}>
        <span style={{fontSize: "12.5px", color: "#7a8596"}}>
          Last saved 12:20
        </span>
      </div>
    </header>
    <div style={{padding: "24px 28px 32px", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "24px", boxSizing: "border-box", width: "100%"}}>
      <nav aria-label="Settings sections" style={{flex: "1 1 200px", maxWidth: "220px", alignSelf: "flex-start", display: "flex", flexWrap: "wrap", gap: "2px", position: "sticky", top: "20px"}}>
        <a href="#accounts" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", background: "#171c25", color: "#eceff4"}} aria-current="true">
          Accounts
        </a>
        <a href="#agent" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", color: "#a3acba"}}>
          Coding agent
        </a>
        <a href="#jarvis" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", color: "#a3acba"}}>
          Jarvis
        </a>
        <a href="#usage" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", color: "#a3acba"}}>
          Usage and budget
        </a>
        <a href="#integrations" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", color: "#a3acba"}}>
          Integrations
        </a>
        <a href="#security" style={{display: "block", padding: "8px 10px", borderRadius: "8px", textDecoration: "none", fontSize: "13.5px", flex: "1 1 140px", color: "#a3acba"}}>
          Security
        </a>
      </nav>
      <div style={{flex: "999 1 0", minWidth: "60%", display: "flex", flexDirection: "column", gap: "20px", maxWidth: "780px"}}>
        <section id="accounts" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Accounts
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Which login each part of claude-gui uses.
            </p>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "12px 20px", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", background: "#06080b"}}>
            <div style={{display: "grid", gap: "4px", minWidth: "0", flex: "1 1 300px"}}>
              <div style={{display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap"}}>
                <span style={{fontWeight: "600"}}>
                  Claude Pro
                </span>
                <span style={{fontSize: "12.5px", color: "#a3acba"}}>
                  <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                    <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                    Logged in
                  </span>
                </span>
              </div>
              <div style={{fontSize: "12.5px", color: "#a3acba"}}>
                Used by: claude-pro in your terminal (the official Claude Code app)
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Your Pro login stays inside Claude Code. This GUI's agent never uses it: Anthropic asks apps built on its SDK to use API keys, not Claude.ai logins.
              </div>
            </div>
            <button type="button" style={{height: "36px", padding: "0 14px", borderRadius: "10px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 17l6-5-6-5" />
                <path d="M12 19h8" />
              </svg>
              Open Claude Code
            </button>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "12px 20px", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", background: "#06080b"}}>
            <div style={{display: "grid", gap: "4px", minWidth: "0", flex: "1 1 300px"}}>
              <div style={{display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap"}}>
                <span style={{fontWeight: "600"}}>
                  FreeLLMAPI
                </span>
                <span style={{fontSize: "12.5px", color: "#a3acba"}}>
                  <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                    <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                    Configured
                  </span>
                </span>
              </div>
              <div style={{fontSize: "12.5px", color: "#a3acba"}}>
                Used by: the GUI agent, Jarvis "Ask Claude" and plain claude
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                The key stays in your Claude Code profile and is never shown or stored here.
              </div>
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 420px"}}>
              <label htmlFor="gw" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Gateway address
              </label>
              <input id="gw" value="http://127.0.0.1:31415" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Local addresses only (127.0.0.1 or localhost).
              </div>
            </div>
          </div>
        </section>
        <section id="agent" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Coding agent
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Defaults for new runs. You can still change the mode per session.
            </p>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="model" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Model
              </label>
              <input id="model" value="auto" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Leave on auto, or pin one model name if answers switch language or stall.
              </div>
            </div>
          </div>
          <div style={{display: "grid", gap: "8px"}}>
            <span style={{fontSize: "12.5px", color: "#a3acba"}}>
              Default mode
            </span>
            <div>
              <div role="group" aria-label="Default mode" style={{display: "inline-flex", background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "10px", padding: "3px"}}>
                <button type="button" aria-pressed="false" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "transparent", color: "#a3acba"}}>
                  Ask
                </button>
                <button type="button" aria-pressed="true" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "rgba(200,161,90,.16)", color: "#c8a15a", fontWeight: "500"}}>
                  Auto
                </button>
                <button type="button" aria-pressed="false" style={{border: "0", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", background: "transparent", color: "#a3acba"}}>
                  Unrestricted
                </button>
              </div>
            </div>
            <div style={{fontSize: "12px", color: "#7a8596"}}>
              Unrestricted always asks you to confirm and shows a red banner while it is on.
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 180px"}}>
              <label htmlFor="turns" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Max turns per run
              </label>
              <input id="turns" value="40" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 180px"}}>
              <label htmlFor="cap" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Runs per day
              </label>
              <input id="cap" value="100" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 220px"}}>
              <label htmlFor="skip" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Leave out files larger than (MB)
              </label>
              <input id="skip" value="5" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
          </div>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px"}}>
            <div>
              <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                Checkpoint before every run
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                A git commit of the project, so Undo can restore it. Big files and installers (.msi, .exe, .zip) are left out.
              </div>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
              <span style={{display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#7a8596"}}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Always on
              </span>
              <button type="button" role="switch" aria-checked="true" aria-label="Checkpoint before every run" disabled style={{position: "relative", width: "44px", height: "26px", borderRadius: "999px", border: "0", background: "#c8a15a", padding: "0", flex: "none"}}>
                <span style={{position: "absolute", top: "3px", left: "20px", width: "20px", height: "20px", borderRadius: "50%", background: "#eceff4"}}></span>
              </button>
            </div>
          </div>
        </section>
        <section id="jarvis" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Jarvis (local)
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Runs on this PC through Ollama. Uses no tokens.
            </p>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="jmodel" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Model
              </label>
              <select id="jmodel" style={{width: "100%", height: "38px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", padding: "0 10px", fontSize: "14px"}}>
                <option selected>
                  qwen3:8b
                </option>
                <option>
                  llama3.1:8b
                </option>
                <option>
                  gemma3:4b
                </option>
              </select>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                From the models Ollama has installed.
              </div>
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="ctx" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Context length (tokens)
              </label>
              <input id="ctx" value="8192" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Higher uses more VRAM.
              </div>
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="keep" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Keep loaded for (minutes)
              </label>
              <input id="keep" value="5" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
          </div>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px"}}>
            <div>
              <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                Free VRAM when DaVinci Resolve is open
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Unloads the model so Resolve has the GPU memory.
              </div>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
              <button type="button" role="switch" aria-checked="true" aria-label="Free VRAM when DaVinci Resolve is open" style={{position: "relative", width: "44px", height: "26px", borderRadius: "999px", border: "0", background: "#c8a15a", padding: "0", flex: "none"}}>
                <span style={{position: "absolute", top: "3px", left: "20px", width: "20px", height: "20px", borderRadius: "50%", background: "#eceff4"}}></span>
              </button>
            </div>
          </div>
        </section>
        <section id="usage" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Usage and budget
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Used by the dashboard. Prices are yours to enter; nothing is billed from here.
            </p>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="price" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Claude Pro price per month (₹)
              </label>
              <input id="price" placeholder="Your plan price" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px"}}>
              <label htmlFor="callcap" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Phone calling budget (₹ per month)
              </label>
              <input id="callcap" value="300" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Calls stop at this amount.
              </div>
            </div>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 140px"}}>
              <label htmlFor="warn" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Warn me at (%)
              </label>
              <input id="warn" value="80" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "12px 20px", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", background: "#06080b"}}>
            <div style={{display: "grid", gap: "4px", minWidth: "0", flex: "1 1 300px"}}>
              <div style={{display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap"}}>
                <span style={{fontWeight: "600"}}>
                  Status line bridge
                </span>
                <span style={{fontSize: "12.5px", color: "#a3acba"}}>
                  <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
                    <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none"}} aria-hidden="true"></span>
                    Installed in claude-pro
                  </span>
                </span>
              </div>
              <div style={{fontSize: "12.5px", color: "#a3acba"}}>
                Last update 4 min ago
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Claude Code passes your 5-hour and weekly usage to this small script after each message.
              </div>
            </div>
            <button type="button" style={{height: "30px", padding: "0 12px", borderRadius: "8px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              Check again
            </button>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "0 1 220px"}}>
              <label htmlFor="keepdays" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Keep usage history for (days)
              </label>
              <input id="keepdays" value="90" style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
          </div>
        </section>
        <section id="integrations" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Integrations
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Switch on as each milestone lands.
            </p>
          </div>
          <div style={{display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "flex-start"}}>
            <div style={{display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "1 1 220px", opacity: ".55"}}>
              <label htmlFor="vault" style={{fontSize: "12.5px", color: "#a3acba"}}>
                Obsidian vault folder (M9)
              </label>
              <input id="vault" placeholder="Choose your vault folder" disabled style={{width: "100%", height: "38px", boxSizing: "border-box", padding: "0 12px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: "14px"}} />
            </div>
          </div>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", opacity: ".55"}}>
            <div>
              <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                Voice and wake word
                <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "#171c25", color: "#a3acba"}}>
                  M11
                </span>
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Free and local: openWakeWord, Whisper, Piper.
              </div>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
              <button type="button" role="switch" aria-checked="false" aria-label="Voice and wake word" disabled style={{position: "relative", width: "44px", height: "26px", borderRadius: "999px", border: "0", background: "#2a303b", padding: "0", flex: "none"}}>
                <span style={{position: "absolute", top: "3px", left: "2px", width: "20px", height: "20px", borderRadius: "50%", background: "#eceff4"}}></span>
              </button>
            </div>
          </div>
          <div style={{display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", opacity: ".55"}}>
            <div>
              <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
                Phone calling
                <span style={{display: "inline-block", padding: "2px 9px", borderRadius: "999px", fontSize: "12px", background: "#171c25", color: "#a3acba"}}>
                  M17
                </span>
              </div>
              <div style={{fontSize: "12px", color: "#7a8596"}}>
                Button phone or 2G module · allowlist only · confirm every call.
              </div>
            </div>
            <div style={{display: "flex", alignItems: "center", gap: "10px"}}>
              <button type="button" role="switch" aria-checked="false" aria-label="Phone calling" disabled style={{position: "relative", width: "44px", height: "26px", borderRadius: "999px", border: "0", background: "#2a303b", padding: "0", flex: "none"}}>
                <span style={{position: "absolute", top: "3px", left: "2px", width: "20px", height: "20px", borderRadius: "50%", background: "#eceff4"}}></span>
              </button>
            </div>
          </div>
        </section>
        <section id="security" style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "20px 22px", display: "flex", flexDirection: "column", gap: "18px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div>
            <h2 style={{margin: "0", fontSize: "15px", fontWeight: "600"}}>
              Security
            </h2>
            <p style={{margin: "2px 0 0", fontSize: "12.5px", color: "#7a8596"}}>
              Read only. These are fixed in the code.
            </p>
          </div>
          <div>
            <div style={{display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{width: "140px", color: "#a3acba", fontSize: "13px"}}>
                Address
              </div>
              <div style={{flex: "1 1 260px"}}>
                127.0.0.1 only, never your network
              </div>
            </div>
            <div style={{display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{width: "140px", color: "#a3acba", fontSize: "13px"}}>
                Access token
              </div>
              <div style={{flex: "1 1 260px"}}>
                New for every launch, never saved
              </div>
            </div>
            <div style={{display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{width: "140px", color: "#a3acba", fontSize: "13px"}}>
                Never read
              </div>
              <div style={{flex: "1 1 260px"}}>
                .env files, Claude Code credentials, profile settings with keys
              </div>
            </div>
            <div style={{display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
              <div style={{width: "140px", color: "#a3acba", fontSize: "13px"}}>
                Checkpoints
              </div>
              <div style={{flex: "1 1 260px"}}>
                git commit before every run; Undo restores the project folder
              </div>
            </div>
          </div>
        </section>
        <div style={{display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "12px", background: "#171c25", border: "1px solid rgba(255,255,255,.12)", borderRadius: "14px", padding: "12px 16px", boxShadow: "0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <span style={{fontSize: "13px", color: "#a3acba"}}>
            2 unsaved changes
          </span>
          <div style={{display: "flex", gap: "10px"}}>
            <button type="button" style={{height: "36px", padding: "0 14px", borderRadius: "10px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4"}}>
              Discard
            </button>
            <button type="button" style={{height: "36px", padding: "0 14px", borderRadius: "10px", fontSize: "12.5px", display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap", border: "0", background: "#c8a15a", color: "#1a1305", fontWeight: "600"}}>
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>
