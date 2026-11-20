import { useCallback, useEffect, useMemo, useState } from "react";
import { api, type SettingsStatus } from "../../lib/api";
import { errorText } from "../../lib/format";
import {
  changedCount, parseServerErrors, validate,
  type Autonomy, type Draft, type Errors, type FieldKey,
} from "./settingsModel";

export type Banner = { tone: "danger" | "info"; text: string } | null;

/** Load, edit, validate, save and reset the settings draft. Components only render. */
export function useSettings() {
  const [saved, setSaved] = useState<Draft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<SettingsStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner>(null);
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  // Set once the user confirms Unrestricted, or if it was already the saved default.
  const [ackUnrestricted, setAckUnrestricted] = useState(false);
  const [unrestrictedOpen, setUnrestrictedOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadStatus = useCallback(async () => {
    setChecking(true);
    try {
      setStatus(await api.settingsStatus());
      setStatusError(null);
    } catch (e) {
      setStatusError(errorText(e));
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    api.settings()
      .then((s) => {
        setSaved(s);
        setDraft(s);
        setAckUnrestricted(s.agent.default_autonomy === "unrestricted");
      })
      .catch((e) => setLoadError(errorText(e)));
    void loadStatus();
  }, [loadStatus]);

  const errors: Errors = useMemo(() => (draft ? { ...validate(draft), ...serverErrors } : {}), [draft, serverErrors]);
  const shown = (k: FieldKey) => (showErrors ? errors[k] : undefined);
  const dirty = saved && draft ? changedCount(saved, draft) : 0;

  const touch = () => {
    setServerErrors({});
    setBanner(null);
    setResetArmed(false);
  };

  const setField = <S extends keyof Draft>(section: S, key: string, value: unknown) => {
    setDraft((d) => (d ? { ...d, [section]: { ...(d[section] as object), [key]: value } } : d));
    touch();
  };

  const setUsage = (key: keyof Draft["usage"], value: unknown) => {
    setDraft((d) => (d ? { ...d, usage: { ...d.usage, [key]: value } } : d));
    touch();
  };

  const setAutonomy = (value: Autonomy) => {
    if (value === "unrestricted" && !ackUnrestricted) {
      setUnrestrictedOpen(true);
      return;
    }
    setField("agent", "default_autonomy", value);
  };

  const confirmUnrestricted = () => {
    setUnrestrictedOpen(false);
    setAckUnrestricted(true);
    setField("agent", "default_autonomy", "unrestricted");
  };

  const discard = () => {
    setDraft(saved);
    setServerErrors({});
    setShowErrors(false);
    setBanner(null);
  };

  async function save() {
    if (!draft) return;
    setShowErrors(true);
    if (Object.keys(validate(draft)).length > 0) {
      setBanner({ tone: "danger", text: "Fix the highlighted fields before saving." });
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const res = await api.saveSettings({ ...draft, confirm_unrestricted: ackUnrestricted });
      setSaved(res);
      setDraft(res);
      setServerErrors({});
      setShowErrors(false);
      setBanner({ tone: "info", text: "Settings saved." });
    } catch (e) {
      const msg = errorText(e);
      const { fields, rest } = parseServerErrors(msg);
      setServerErrors(fields);
      setShowErrors(true);
      setBanner({
        tone: "danger",
        text: rest.length
          ? `Could not save: ${rest.join("; ")}`
          : Object.keys(fields).length ? "Some values were rejected. See the fields below." : `Could not save: ${msg}`,
      });
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetting(true);
    try {
      const res = await api.resetSettings();
      setSaved(res);
      setDraft(res);
      setAckUnrestricted(false);
      setServerErrors({});
      setShowErrors(false);
      setBanner({ tone: "info", text: "Settings reset to defaults." });
    } catch (e) {
      setBanner({ tone: "danger", text: `Could not reset: ${errorText(e)}` });
    } finally {
      setResetting(false);
      setResetArmed(false);
    }
  }

  return {
    saved, draft, status, statusError, checking, loadError, banner,
    shown, dirty, saving, resetting, resetArmed, setResetArmed,
    unrestrictedOpen, setUnrestrictedOpen, confirmUnrestricted,
    loadStatus, setField, setUsage, setAutonomy, discard, save, reset,
  };
}
