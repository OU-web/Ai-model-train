import React from "react";

interface Props {
  disabled: boolean;
  onPick: (prompt: string) => void;
  onAskClaude: () => void;
}

const pill: React.CSSProperties = {
  height: 38, padding: "0 16px", borderRadius: 999, font: "inherit", fontSize: 13, cursor: "pointer",
  background: "#10141b", border: "1px solid rgba(255,255,255,.12)", color: "#eceff4",
};

const gold: React.CSSProperties = {
  ...pill,
  border: "1px solid rgba(200,161,90,.45)", background: "rgba(200,161,90,.12)", color: "#c8a15a",
};

/** Starter prompts shown on an empty conversation. Each chip sends its prompt. */
export function Chips({ disabled, onPick, onAskClaude }: Props) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", padding: "8px 20px 12px" }}>
      <button style={pill} disabled={disabled} onClick={() => onPick("Summarise today’s notes from my vault.")}>
        Summarise today’s notes
      </button>
      <button style={pill} disabled={disabled} onClick={() => onPick("Which project should I open next?")}>
        Open a project
      </button>
      <button style={gold} onClick={onAskClaude}>
        Ask Claude… (uses tokens)
      </button>
    </div>
  );
}
