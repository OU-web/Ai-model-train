import React, { useEffect, useState } from "react";
import { api } from "../lib/api";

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

  if (!s) return <div className="view settings"><div className="muted">Loading…</div></div>;

  return (
    <div className="view settings">
      <header className="view-header">
        <div>
          <h1>Settings</h1>
          <div className="sub">Local configuration · no cloud by default</div>
        </div>
      </header>

      <div className="card">
        <div className="card-title">Ollama</div>
        <div className="field">
          <label>Ollama URL</label>
          <input value={s.ollama_url} onChange={(e) => set("ollama_url", e.target.value)} />
        </div>
        <div className="field-row">
          <div className="field">
            <label>Local model</label>
            <input value={s.local_model} onChange={(e) => set("local_model", e.target.value)} />
          </div>
          <div className="field">
            <label>Context size</label>
            <input
              type="number"
              min={256}
              max={131072}
              value={s.context_size}
              onChange={(e) => set("context_size", parseInt(e.target.value, 10) || 0)}
            />
          </div>
        </div>
        <div className="field">
          <label>Idle model unload timeout (seconds)</label>
          <input
            type="number"
            min={0}
            value={s.idle_timeout_seconds}
            onChange={(e) => set("idle_timeout_seconds", parseInt(e.target.value, 10) || 0)}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-title">Jarvis</div>
        <div className="field-row">
          <div className="field">
            <label>Jarvis model</label>
            <input value={s.jarvis_model} onChange={(e) => set("jarvis_model", e.target.value)} />
          </div>
          <div className="field">
            <label>Jarvis context size</label>
            <input
              type="number"
              min={256}
              max={131072}
              value={s.jarvis_context_size}
              onChange={(e) => set("jarvis_context_size", parseInt(e.target.value, 10) || 0)}
            />
          </div>
        </div>
        <div className="field">
          <label>Jarvis idle timeout (seconds)</label>
          <input
            type="number"
            min={0}
            value={s.jarvis_idle_timeout_seconds}
            onChange={(e) => set("jarvis_idle_timeout_seconds", parseInt(e.target.value, 10) || 0)}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-title">Voice (placeholders only)</div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={s.voice_enabled}
            onChange={(e) => set("voice_enabled", e.target.checked)}
          />
          <span>Enable voice controls</span>
        </label>
        <div className="hint">
          No speech models are loaded in J0.  This is a UI placeholder.
        </div>
      </div>

      <div className="card">
        <div className="card-title">Cloud handoff</div>
        <label className="toggle disabled">
          <input
            type="checkbox"
            checked={s.cloud_handoff_enabled}
            disabled
            onChange={() => {}}
          />
          <span>Enable cloud handoff (future feature)</span>
        </label>
        <div className="hint">
          Disabled by default.  Jarvis never calls Claude, FreeLLMAPI or any
          cloud provider.  Cloud use requires an explicit future command.
        </div>
      </div>

      {error && <div className="banner err">{error}</div>}
      {saved && <div className="banner ok">Settings saved.</div>}

      <div className="actions">
        <button className="btn" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}