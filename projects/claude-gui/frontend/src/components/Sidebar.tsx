import type React from "react";
import { Terminal, Bot, LayoutDashboard, Settings as SettingsIcon } from "lucide-react";
import type { DashboardResponse } from "../lib/api";

export type Route = "agent" | "jarvis" | "dashboard" | "settings";

const DOT_OK = { width: "8px", height: "8px", borderRadius: "50%", background: "#3fb27f", boxShadow: "0 0 0 3px rgba(63,178,127,.2)", flex: "none" } as const;
const DOT_OFF = { ...DOT_OK, background: "#e5534b", boxShadow: "0 0 0 3px rgba(229,83,75,.2)" } as const;

export const NAV_ITEMS: { id: Route; label: string; icon: React.ReactNode }[] = [
  { id: "agent", label: "Agent", icon: <Terminal size={16} aria-hidden="true" /> },
  { id: "jarvis", label: "Jarvis", icon: <Bot size={16} aria-hidden="true" /> },
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={16} aria-hidden="true" /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon size={16} aria-hidden="true" /> },
];

/** Shared sidebar, markup and inline styles from ui-pages. Footer values are live. */
export function Sidebar({
  route,
  modelLabel,
  modelOk,
  gatewayLabel,
  gatewayOk,
  proLabel,
}: {
  route: Route;
  modelLabel: string;
  modelOk: boolean;
  gatewayLabel: string;
  gatewayOk: boolean;
  proLabel: string;
}) {
  return (
    <aside style={{overflowY: "auto", background: "rgba(11,14,19,.78)", borderRight: "1px solid rgba(255,255,255,.07)", padding: "20px 14px", display: "flex", flexDirection: "column", gap: "18px", boxSizing: "border-box"}}>
      <div style={{display: "flex", alignItems: "center", gap: "10px", padding: "0 6px"}}>
        <div style={{width: "30px", height: "30px", borderRadius: "9px", background: "#c8a15a", color: "#1a1305", display: "grid", placeItems: "center", fontWeight: "600"}}>
          C
        </div>
        <div>
          <div style={{fontWeight: "600"}}>claude-gui</div>
          <div style={{fontSize: "12px", color: "#7a8596"}}>Local workspace</div>
        </div>
      </div>
      <nav aria-label="Main" style={{display: "flex", flexWrap: "wrap", gap: "4px"}}>
        {NAV_ITEMS.map((item) => {
          const active = item.id === route;
          return (
            <a
              key={item.id}
              href={`#/${item.id}`}
              aria-current={active ? "page" : undefined}
              style={{
                display: "flex", alignItems: "center", gap: "10px", padding: "9px 10px", borderRadius: "10px",
                textDecoration: "none", flex: "1 1 200px", fontSize: "14px",
                ...(active ? { background: "#171c25", color: "#eceff4", fontWeight: "500" } : { color: "#a3acba" }),
              }}
            >
              <span style={{display: "inline-flex", color: active ? "#c8a15a" : "#a3acba"}}>{item.icon}</span>
              {item.label}
            </a>
          );
        })}
      </nav>
      <div style={{marginTop: "auto", borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: "14px", display: "grid", gap: "8px", fontSize: "12px", color: "#a3acba"}}>
        <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
          <span style={modelOk ? DOT_OK : DOT_OFF} aria-hidden="true"></span>
          {modelLabel}
        </span>
        <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
          <span style={gatewayOk ? DOT_OK : DOT_OFF} aria-hidden="true"></span>
          {gatewayLabel}
        </span>
        <span style={{display: "inline-flex", alignItems: "center", gap: "8px"}}>
          <span style={DOT_OK} aria-hidden="true"></span>
          {proLabel}
        </span>
      </div>
    </aside>
  );
}

/** Footer text helpers, kept here so every page shows the same wording. */
export function footerLabels(status: { jarvis: { model: string; available: boolean } } | null, data: DashboardResponse | null) {
  const pro = data?.claude_pro;
  const five = pro && !("error" in pro) ? pro.five_hour : null;
  let proLabel = "Claude Pro: checking…";
  if (data) {
    if (pro && "error" in pro) proLabel = "Claude Pro: unavailable";
    else if (!five || five.state === "unknown") proLabel = "Claude Pro: 5-hour limit unknown";
    else if (five.state === "reset") proLabel = "Claude Pro: window reset";
    else proLabel = `Claude Pro · ${Math.round(five.used_pct ?? 0)}% of 5-hour limit`;
  }
  const fl = data?.freellmapi;
  const gatewayOk = !!fl && !("error" in fl) && fl.online;
  return {
    modelLabel: status?.jarvis.model ? `${status.jarvis.model} · local` : status ? "Ollama not running" : "Checking…",
    modelOk: !!status?.jarvis.available,
    gatewayLabel: !data ? "Gateway checking…" : "error" in (fl ?? {}) ? "Gateway unavailable" : gatewayOk ? "Gateway connected" : "Gateway offline",
    gatewayOk,
    proLabel,
  };
}
