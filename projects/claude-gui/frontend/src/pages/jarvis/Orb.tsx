import React from "react";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

const LABEL: Record<OrbState, string> = {
  idle: "IDLE",
  listening: "LISTENING",
  thinking: "THINKING",
  speaking: "SPEAKING",
};

const BARS = [0.4, 0.7, 1, 0.6, 0.9, 0.5, 0.75];

const CSS = `
@keyframes jv-breathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06); } }
@keyframes jv-turn { to { transform: rotate(360deg); } }
@keyframes jv-bar { 0%,100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) {
  .jv-orb *, .jv-orb { animation: none !important; }
}
`;

/** Decorative orb with rings and a waveform. Waveform moves only while listening or speaking. */
export function Orb({ state, compact }: { state: OrbState; compact: boolean }) {
  const size = compact ? 140 : 300;
  const core = compact ? 70 : 150;
  const active = state === "listening" || state === "speaking";

  return (
    <div className="jv-orb" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: compact ? 6 : 14, padding: compact ? "4px 0" : "12px 0", flex: "none" }}>
      <style>{CSS}</style>
      <div style={{ position: "relative", width: size, height: size, display: "grid", placeItems: "center" }}>
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: "50%",
            border: "1px dashed rgba(200,161,90,.35)",
            animation: "jv-turn 14s linear infinite",
          }}
        />
        <div
          style={{
            position: "absolute", inset: size * 0.12, borderRadius: "50%",
            border: "1px solid rgba(200,161,90,.18)",
          }}
        />
        <div
          style={{
            width: core, height: core, borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, #f1dfb4, #c8a15a 38%, #5a4424 72%, transparent 74%)",
            boxShadow: "0 0 60px rgba(200,161,90,.25)",
            animation: "jv-breathe 4.5s ease-in-out infinite",
          }}
        />
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 20 }} aria-hidden="true">
        {BARS.map((h, i) => (
          <span
            key={i}
            style={{
              width: 3, height: 20 * h, borderRadius: 2, background: "#c8a15a",
              transformOrigin: "bottom", transform: active ? undefined : "scaleY(.35)",
              animation: active ? `jv-bar 1.1s ease-in-out ${i * 0.12}s infinite` : undefined,
            }}
          />
        ))}
      </div>

      <div style={{ fontSize: 13, letterSpacing: ".14em", color: "#c8a15a" }} role="status" aria-live="polite">
        {LABEL[state]}
      </div>
    </div>
  );
}
