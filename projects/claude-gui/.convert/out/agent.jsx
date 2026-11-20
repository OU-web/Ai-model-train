<div style={{height: "100vh", overflow: "hidden", display: "grid", gridTemplateColumns: "264px minmax(0,1fr) 340px", background: "radial-gradient(900px 480px at 28% -8%,rgba(200,161,90,.11),transparent 60%),radial-gradient(700px 420px at 100% 0,rgba(127,176,232,.07),transparent 60%),#06080b", color: "#eceff4", font: "14px/1.5 'IBM Plex Sans',system-ui,sans-serif"}}>
  <aside style={{background: "rgba(11,14,19,.78)", borderRight: "1px solid rgba(255,255,255,.07)", padding: "20px 14px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "18px"}}>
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
      <a href="#agent" style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", textDecoration: "none", flex: "1 1 200px", fontSize: "14px", background: "#171c25", color: "#eceff4", fontWeight: "500"}} aria-current="page">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <button style={{height: "40px", borderRadius: "10px", border: "1px solid rgba(200,161,90,.4)", background: "rgba(200,161,90,.12)", color: "#eceff4", fontWeight: "500"}}>
      + New session
    </button>
    <div>
      <div style={{fontSize: "11px", letterSpacing: ".08em", color: "#7a8596", padding: "0 6px 8px"}}>
        TODAY
      </div>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px", background: "#171c25"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)"}}></span>
        <div style={{flex: "1", minWidth: "0"}}>
          <div style={{fontWeight: "500"}}>
            Continue the report
          </div>
          <div style={{fontSize: "12px", color: "#7a8596"}}>
            calorie-tracker · running
          </div>
        </div>
      </div>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#7a8596"}}></span>
        <div>
          <div style={{color: "#a3acba"}}>
            Fix the project dropdown
          </div>
          <div style={{fontSize: "12px", color: "#7a8596"}}>
            claude-gui · done
          </div>
        </div>
      </div>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#7a8596"}}></span>
        <div>
          <div style={{color: "#a3acba"}}>
            Landing page hero
          </div>
          <div style={{fontSize: "12px", color: "#7a8596"}}>
            agent-test · done
          </div>
        </div>
      </div>
    </div>
    <div>
      <div style={{fontSize: "11px", letterSpacing: ".08em", color: "#7a8596", padding: "0 6px 8px"}}>
        PROJECTS
      </div>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "7px 10px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
        calorie-tracker
      </div>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "7px 10px", color: "#a3acba"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
        claude-gui
      </div>
    </div>
    <div style={{marginTop: "auto", borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: "14px", display: "grid", gap: "8px", fontSize: "12px", color: "#a3acba"}}>
      <div style={{display: "flex", gap: "8px", alignItems: "center"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)"}}></span>
        qwen3:8b · local
      </div>
      <div style={{display: "flex", gap: "8px", alignItems: "center"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)"}}></span>
        Gateway connected
      </div>
      <div style={{display: "flex", gap: "8px", alignItems: "center"}}>
        <span style={{width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)"}}></span>
        Claude Pro · 23% of 5-hour limit
      </div>
    </div>
  </aside>
  <main style={{display: "flex", flexDirection: "column", minWidth: "0", minHeight: "0"}}>
    <header style={{height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
      <div>
        <span style={{color: "#7a8596"}}>
          calorie-tracker /
        </span>
        {" "}
        <span style={{fontWeight: "500"}}>
          Continue the report
        </span>
      </div>
      <div style={{display: "flex", gap: "10px", alignItems: "center"}}>
        <div role="group" aria-label="Autonomy" style={{display: "flex", background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "10px", padding: "3px"}}>
          <button style={{border: "0", background: "transparent", color: "#a3acba", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px"}}>
            Ask
          </button>
          <button style={{border: "0", background: "rgba(200,161,90,.16)", color: "#c8a15a", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px", fontWeight: "500"}}>
            Auto
          </button>
          <button style={{border: "0", background: "transparent", color: "#a3acba", padding: "5px 12px", borderRadius: "7px", fontSize: "12.5px"}}>
            Unrestricted
          </button>
        </div>
        <button style={{height: "34px", padding: "0 14px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "#10141b", color: "#eceff4", fontSize: "12.5px"}}>
          Checkpoint
        </button>
      </div>
    </header>
    <section style={{flex: "1", minHeight: "0", overflowY: "auto", padding: "28px"}}>
      <div style={{display: "flex", flexDirection: "column", gap: "20px", maxWidth: "800px", margin: "0 auto"}}>
        <div style={{alignSelf: "flex-end", maxWidth: "540px", background: "#171c25", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px 14px 4px 14px", padding: "12px 16px"}}>
          Continue the report. Use the attached draft and add a weekly summary section.
          <div style={{marginTop: "8px", font: "12px 'IBM Plex Mono',monospace", color: "#a3acba"}}>
            report-draft.pdf · notes.md
          </div>
        </div>
        <div>
          <div style={{fontSize: "12px", color: "#7a8596", marginBottom: "6px"}}>
            Thought for 4s
          </div>
          <div style={{maxWidth: "620px"}}>
            I'll read the draft, add the weekly summary, then run the checks.
          </div>
        </div>
        <div style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", boxShadow: "0 1px 0 rgba(255,255,255,.04) inset,0 14px 34px -14px rgba(0,0,0,.65)"}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,.07)", fontSize: "12px", letterSpacing: ".08em", color: "#a3acba"}}>
            <span>
              WORKING · STEP 3 OF 4
            </span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a15a" strokeWidth="2" style={{animation: "spin 1s linear infinite"}} aria-hidden="true">
              <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>
          </div>
          <div style={{padding: "12px 16px", display: "grid", gap: "10px", font: "13px 'IBM Plex Mono',monospace"}}>
            <div style={{display: "flex", gap: "10px", color: "#a3acba"}}>
              <span style={{color: "#3fb27f"}}>
                ✓
              </span>
              Read 
              <span style={{color: "#eceff4"}}>
                docs/report-draft.pdf
              </span>
            </div>
            <div style={{display: "flex", gap: "10px", color: "#a3acba"}}>
              <span style={{color: "#3fb27f"}}>
                ✓
              </span>
              Skill 
              <span style={{color: "#eceff4"}}>
                design-taste-frontend
              </span>
            </div>
            <div style={{display: "flex", gap: "10px", color: "#a3acba"}}>
              <span style={{color: "#3fb27f"}}>
                ✓
              </span>
              Write 
              <span style={{color: "#eceff4"}}>
                docs/weekly-summary.md
              </span>
              <span style={{color: "#3fb27f"}}>
                +42
              </span>
            </div>
            <div style={{display: "flex", gap: "10px", color: "#a3acba"}}>
              <span style={{color: "#c8a15a"}}>
                ›
              </span>
              Run 
              <span style={{color: "#eceff4"}}>
                npm test
              </span>
              <span style={{color: "#7a8596"}}>
                ran without asking · Auto
              </span>
            </div>
            <div style={{background: "#06080b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "10px", padding: "10px 12px", color: "#a3acba", lineHeight: "1.6"}}>
              $ npm test
              <br />
              <span style={{color: "#3fb27f"}}>
                PASS
              </span>
               src/summary.test.js
              <br />
              3 passed, 0 failed
            </div>
          </div>
        </div>
        <div style={{maxWidth: "620px"}}>
          Added the weekly summary and linked it from the table of contents
          <span style={{display: "inline-block", width: "7px", height: "15px", background: "#c8a15a", verticalAlign: "-2px", marginLeft: "3px", animation: "blink 1s step-end infinite"}}></span>
        </div>
      </div>
    </section>
    <div style={{padding: "0 28px 22px"}}>
      <div style={{margin: "0 auto", maxWidth: "744px", background: "#10141b", border: "1px solid rgba(255,255,255,.12)", borderRadius: "18px", padding: "12px 14px", boxShadow: "0 14px 34px -14px rgba(0,0,0,.65)"}}>
        <div style={{display: "flex", gap: "8px", marginBottom: "8px", font: "12px 'IBM Plex Mono',monospace"}}>
          <span style={{background: "#171c25", borderRadius: "8px", padding: "4px 10px", color: "#a3acba"}}>
            report-draft.pdf
          </span>
          <span style={{background: "#171c25", borderRadius: "8px", padding: "4px 10px", color: "#a3acba"}}>
            notes.md
          </span>
        </div>
        <label htmlFor="task" style={{position: "absolute", left: "-9999px"}}>
          Follow-up
        </label>
        <textarea id="task" rows="2" placeholder="Add a follow-up…" style={{width: "100%", boxSizing: "border-box", resize: "none", background: "transparent", border: "0", outline: "0", color: "#eceff4", fontSize: "14px"}}></textarea>
        <div style={{display: "flex", alignItems: "center", gap: "8px"}}>
          <button aria-label="Attach files" style={{width: "34px", height: "34px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "transparent"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
              <path d="M21 12.5l-8.5 8.5a5.5 5.5 0 0 1-8-8L13 4.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a1.5 1.5 0 0 1-2-2L15 8" />
            </svg>
          </button>
          <button aria-label="Voice" style={{width: "34px", height: "34px", borderRadius: "10px", border: "1px solid rgba(255,255,255,.12)", background: "transparent"}}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3acba" strokeWidth="1.75" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
          <span style={{fontSize: "12px", color: "#7a8596", marginLeft: "4px"}}>
            auto · FreeLLMAPI
          </span>
          <button aria-label="Send" style={{marginLeft: "auto", width: "36px", height: "36px", borderRadius: "50%", border: "0", background: "#c8a15a", color: "#1a1305", fontSize: "16px", fontWeight: "600"}}>
            ↑
          </button>
        </div>
      </div>
      <div style={{textAlign: "center", fontSize: "12px", color: "#7a8596", marginTop: "10px"}}>
        Ctrl+Enter to send · Auto mode runs commands inside this project without asking
      </div>
    </div>
  </main>
  <aside style={{borderLeft: "1px solid rgba(255,255,255,.07)", background: "rgba(11,14,19,.78)", padding: "18px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px", fontSize: "13px"}}>
    <div style={{display: "flex", gap: "18px", borderBottom: "1px solid rgba(255,255,255,.07)", paddingBottom: "10px"}}>
      <span style={{color: "#c8a15a", fontWeight: "500"}}>
        Files
      </span>
      <span style={{color: "#a3acba"}}>
        Changes 3
      </span>
      <span style={{color: "#a3acba"}}>
        Preview
      </span>
    </div>
    <div style={{font: "12.5px/1.9 'IBM Plex Mono',monospace", color: "#a3acba"}}>
      calorie-tracker/
      <br />
      &nbsp;
      &nbsp;
      docs/
      <br />
      &nbsp;
      &nbsp;
      &nbsp;
      &nbsp;
      <span style={{color: "#eceff4"}}>
        weekly-summary.md
      </span>
      {" "}
      <span style={{color: "#3fb27f"}}>
        new
      </span>
      <br />
      &nbsp;
      &nbsp;
      &nbsp;
      &nbsp;
      report-draft.pdf
      <br />
      &nbsp;
      &nbsp;
      src/
      <br />
      &nbsp;
      &nbsp;
      &nbsp;
      &nbsp;
      summary.test.js
    </div>
    <div style={{background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", font: "12px/1.7 'IBM Plex Mono',monospace", overflow: "hidden"}}>
      <div style={{padding: "8px 12px", color: "#a3acba", borderBottom: "1px solid rgba(255,255,255,.07)"}}>
        docs/weekly-summary.md
      </div>
      <div style={{padding: "0 12px", background: "rgba(229,83,75,.12)", color: "#e5534b"}}>
        − ## Summary (todo)
      </div>
      <div style={{padding: "0 12px", background: "rgba(63,178,127,.12)", color: "#3fb27f"}}>
        + ## Weekly summary
      </div>
      <div style={{padding: "0 12px", background: "rgba(63,178,127,.12)", color: "#3fb27f"}}>
        + Calories averaged 2,140 per day.
      </div>
    </div>
    <div style={{marginTop: "auto", background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: "12px", padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center"}}>
      <div>
        <div style={{fontWeight: "500"}}>
          Checkpoint saved
        </div>
        <div style={{fontSize: "12px", color: "#7a8596"}}>
          12:41 · before this run
        </div>
      </div>
      <button style={{height: "30px", padding: "0 12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,.12)", background: "transparent", color: "#eceff4", fontSize: "12px"}}>
        Undo
      </button>
    </div>
  </aside>
</div>
