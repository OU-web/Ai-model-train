import React from "react";
import type { Tone } from "./settingsModel";

export const panelInput: React.CSSProperties = {
  width: "100%", height: 38, boxSizing: "border-box", padding: "0 12px", borderRadius: 10,
  border: "1px solid rgba(255,255,255,.12)", background: "#06080b", color: "#eceff4", fontSize: 14,
  fontFamily: "inherit",
};

export const helpText: React.CSSProperties = { fontSize: 12, color: "#7a8596" };
const labelText: React.CSSProperties = { fontSize: 12.5, color: "#a3acba" };

export const ghostButton: React.CSSProperties = {
  height: 36, padding: "0 14px", borderRadius: 10, fontSize: 12.5, display: "inline-flex", alignItems: "center",
  gap: 8, whiteSpace: "nowrap", border: "1px solid rgba(255,255,255,.12)", background: "transparent",
  color: "#eceff4", cursor: "pointer", fontFamily: "inherit",
};

export const primaryButton: React.CSSProperties = {
  ...ghostButton, border: 0, background: "#c8a15a", color: "#1a1305", fontWeight: 600,
};

const toneColor: Record<Tone, string> = { ok: "#3fb27f", warn: "#c8a15a", off: "#7a8596" };

export function Section({ id, title, sub, children }: {
  id: string; title: string; sub?: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} style={{
      background: "#10141b", border: "1px solid rgba(255,255,255,.07)", borderRadius: 14, padding: "20px 22px",
      display: "flex", flexDirection: "column", gap: 18,
      boxShadow: "0 1px 0 rgba(255,255,255,.04) inset, 0 14px 34px -14px rgba(0,0,0,.65)",
    }}>
      <div>
        <h2 id={`${id}-title`} style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>{title}</h2>
        {sub && <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#7a8596" }}>{sub}</p>}
      </div>
      {children}
    </section>
  );
}

/** Links a control to its help and error text for screen readers. */
export function ariaFor(id: string, hasHelp: boolean, error?: string): React.AriaAttributes {
  const ids = [hasHelp ? `${id}-help` : null, error ? `${id}-err` : null].filter(Boolean).join(" ");
  return { "aria-invalid": error ? true : undefined, "aria-describedby": ids || undefined };
}

export function Field({ id, label, help, error, disabled, children }: {
  id: string; label: string; help?: string; error?: string; disabled?: boolean; children: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", gap: 6, minWidth: 0, flex: "1 1 220px",
      opacity: disabled ? 0.55 : undefined,
    }}>
      <label htmlFor={id} style={labelText}>{label}</label>
      {children}
      {help && <div id={`${id}-help`} style={helpText}>{help}</div>}
      {error && <div id={`${id}-err`} role="alert" style={{ fontSize: 12, color: "#e5534b" }}>{error}</div>}
    </div>
  );
}

export function StatusLine({ tone, text }: { tone: Tone; text: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#a3acba" }}>
      <span aria-hidden="true" style={{
        width: 8, height: 8, borderRadius: "50%", background: toneColor[tone],
        boxShadow: `0 0 0 3px ${toneColor[tone]}33`, flex: "none",
      }} />
      {text}
    </span>
  );
}

export function Toggle({ label, note, checked, onChange, disabled }: {
  label: string; note?: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
      <div style={{ minWidth: 0 }}>
        <div>{label}</div>
        {note && <div style={helpText}>{note}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        style={{
          position: "relative", width: 44, height: 26, borderRadius: 999, border: 0, padding: 0, flex: "none",
          background: checked ? "#c8a15a" : "#2a303b", cursor: disabled ? "default" : "pointer",
        }}
      >
        <span style={{
          position: "absolute", top: 3, left: checked ? 20 : 2, width: 20, height: 20, borderRadius: "50%",
          background: "#eceff4", transition: "left .18s",
        }} />
      </button>
    </div>
  );
}
