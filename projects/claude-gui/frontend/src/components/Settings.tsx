import React, { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Bot, Save, Check, Loader2 } from "lucide-react";

interface Settings {
  ollama_url: string;
  local_model: string;
  context_size: number;
  idle_timeout_seconds: number;
  voice_enabled: boolean;
  cloud_handoff_enabled: boolean;
  jarvis_model: string;
  jarvis_context_size: number;
  jarvis_idle_timeout_seconds: number;
}

export function Settings() {
  const [s, setS] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.settings().then(setS).catch((e) => setError(e.message));
  }, []);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setS((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  }

  async function save() {
    if (!s) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateSettings(s);
      setS(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  if (!s) return (
    <div className="view settings animate-fade-up" style={{ maxWidth: 760, margin: "0 auto" }}>
      <div className="empty-state" style={{ minHeight: 200 }}>
        <div className="icon">
          <Bot className="nav-icon" style={{ width: 48, height: 48, color: "var(--text-3)" }} />
        </div>
        <div className="hint">Loading settings…</div>
      </div>
    </div>
  );

  const renderField = (label: string, children: React.ReactNode, hint?: string) => (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint && <div className="hint" style={{ marginTop: 4 }}>{hint}</div>}
    </div>
  );

  const maskSecret = (value: string) => {
    if (!value) return "";
    if (value.length <= 8) return "••••••••";
    return value.slice(0, 4) + "••••" + value.slice(-4);
  };

  return (
    <div className="view settings animate-fade-up" style={{ maxWidth: 760, margin: "0 auto" }}>
      <header className="view-header" style={{ marginBottom: 24 }}>
        <div>
          <h1>Settings</h1>
          <div className="sub">Local configuration · no cloud by default</div>
        </div>
      </header>

      <div className="card animate-fade-up stagger-1">
        <div className="card-title">Ollama</div>
        {renderField(
          "Ollama URL",
          <input value={s.ollama_url} onChange={(e) => set("ollama_url", e.target.value)} />
        )}
        <div className="field-row">
          {renderField(
            "Local model",
            <input value={s.local_model} onChange={(e) => set("local_model", e.target.value)} />,
            "Default model for coding agent"
          )}
          {renderField(
            "Context size",
            <input
              type="number"
              min={256}
              max={131072}
              value={s.context_size}
              onChange={(e) => set("context_size", parseInt(e.target.value, 10) || 0)}
            />,
            "Tokens (256–131072)"
          )}
        </div>
        {renderField(
          "Idle model unload timeout (seconds)",
          <input
            type="number"
            min={0}
            value={s.idle_timeout_seconds}
            onChange={(e) => set("idle_timeout_seconds", parseInt(e.target.value, 10) || 0)}
          />,
          "0 = never unload"
        )}
      </div>

      <div className="card animate-fade-up stagger-2">
        <div className="card-title">Jarvis</div>
        <div className="field-row">
          {renderField(
            "Jarvis model",
            <input value={s.jarvis_model} onChange={(e) => set("jarvis_model", e.target.value)} />,
            "Model name in Ollama (e.g., qwen3:8b)"
          )}
          {renderField(
            "Jarvis context size",
            <input
              type="number"
              min={256}
              max={131072}
              value={s.jarvis_context_size}
              onChange={(e) => set("jarvis_context_size", parseInt(e.target.value, 10) || 0)}
            />,
            "Tokens (256–131072)"
          )}
        </div>
        {renderField(
          "Jarvis idle timeout (seconds)",
          <input
            type="number"
            min={0}
            value={s.jarvis_idle_timeout_seconds}
            onChange={(e) => set("jarvis_idle_timeout_seconds", parseInt(e.target.value, 10) || 0)}
          />,
          "Auto-unload model from VRAM after inactivity. 0 = never unload"
        )}
      </div>

      <div className="card animate-fade-up stagger-3">
        <div className="card-title">Voice (placeholder)</div>
        <label className="toggle" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", fontSize: 13.5 }}>
          <input
            type="checkbox"
            checked={s.voice_enabled}
            onChange={(e) => set("voice_enabled", e.target.checked)}
            style={{ width: 18, height: 18, cursor: "pointer", accentColor: "var(--accent)" }}
          />
          <span>Enable voice controls</span>
        </label>
        <div className="hint" style={{ marginTop: 8 }}>
          No speech models are loaded in J0. This is a UI placeholder.
        </div>
      </div>

      <div className="card animate-fade-up stagger-4">
        <div className="card-title">Cloud handoff</div>
        <label className="toggle" style={{ display: "flex", alignItems: "center", gap: 10, cursor: "not-allowed", fontSize: 13.5, opacity: 0.6 }}>
          <input
            type="checkbox"
            checked={s.cloud_handoff_enabled}
            disabled
            onChange={() => {}}
            style={{ width: 18, height: 18, cursor: "not-allowed" }}
          />
          <span>Enable cloud handoff (future feature)</span>
        </label>
        <div className="hint" style={{ marginTop: 8 }}>
          Disabled by default. Jarvis never calls Claude, FreeLLMAPI or any cloud provider. Cloud use requires an explicit future command.
        </div>
      </div>

      {error && <div className="banner err animate-fade-up" style={{ marginTop: 16 }}>{error}</div>}
      {saved && <div className="banner ok animate-fade-up" style={{ marginTop: 16 }}>Settings saved.</div>}

      <div className="actions" style={{ marginTop: 24, display: "flex", justifyContent: "flex-end" }}>
        <button className="btn" onClick={save} disabled={saving} style={{ minWidth: 140 }}>
          {saving ? (
            <>
              <Loader2 className="nav-icon" style={{ width: 16, height: 16, animation: "spin 1s linear infinite" }} />
              Saving…
            </>
          ) : (
            <>
              <Save className="nav-icon" style={{ width: 16, height: 16 }} />
              Save
            </>
          )}
        </button>
      </div>

      <style jsx>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}