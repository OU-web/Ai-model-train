import React from "react";

export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: "ok" | "warn" | "err" | "info";
}) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${accent ? `accent-${accent}` : ""}`}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function Bar({
  percent,
  color,
}: {
  percent: number | null;
  color?: string;
}) {
  if (percent == null) return <div className="bar empty" />;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="bar">
      <div
        className="bar-fill"
        style={{
          width: `${p}%`,
          background: color || "var(--accent)",
        }}
      />
    </div>
  );
}

export function StatusPill({
  ok,
  label,
}: {
  ok: boolean;
  label: string;
}) {
  return (
    <span className={`pill ${ok ? "ok" : "err"}`}>
      <span className="dot" />
      {label}
    </span>
  );
}