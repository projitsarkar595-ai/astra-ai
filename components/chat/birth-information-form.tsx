"use client";

import { useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";

interface BirthInformation {
  dateOfBirth: string;
  birthTime: string;
  birthLocation: string;
  preferredSystem: "vedic" | "western" | "not-specified";
}

const emptyInformation: BirthInformation = {
  dateOfBirth: "",
  birthTime: "",
  birthLocation: "",
  preferredSystem: "not-specified",
};

export function BirthInformationForm() {
  const [information, setInformation] = useState(emptyInformation);
  const [loaded, setLoaded] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [hasSaved, setHasSaved] = useState(false);

  async function loadInformation() {
    if (loaded || loading) return;
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/birth-information", { cache: "no-store" });
      const result = await response.json() as { birthInformation?: BirthInformation | null; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Birth information could not be loaded.");
      if (result.birthInformation) {
        setInformation(result.birthInformation);
        setHasSaved(true);
      }
      setLoaded(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Birth information could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  async function saveInformation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/birth-information", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...information, consent, consentVersion: "birth-info-v1" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Birth information could not be saved.");
      setHasSaved(true);
      setConsent(false);
      setNotice("Birth information saved. You can delete it here at any time.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Birth information could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteInformation() {
    setSaving(true);
    setNotice("");
    try {
      const response = await fetch("/api/birth-information", { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Birth information could not be deleted.");
      setInformation(emptyInformation);
      setHasSaved(false);
      setConsent(false);
      setNotice("Saved birth information deleted.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Birth information could not be deleted.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="birth-info-panel" onToggle={(event) => {
      if (event.currentTarget.open) void loadInformation();
    }}>
      <summary><ShieldCheck size={15} /> Optional birth information</summary>
      <p className="birth-info-disclosure">
        Stored only with your consent. It is not used to calculate a chart or sent to Gemini in this phase.
      </p>
      {loading ? <p className="birth-info-status" role="status">Loading saved information…</p> : (
        <form onSubmit={saveInformation} className="birth-info-form">
          <label>Date of birth
            <input type="date" required value={information.dateOfBirth} onChange={(event) => setInformation({ ...information, dateOfBirth: event.target.value })} />
          </label>
          <label>Birth time <span>(optional)</span>
            <input type="time" value={information.birthTime} onChange={(event) => setInformation({ ...information, birthTime: event.target.value })} />
          </label>
          <label>Birth location <span>(optional)</span>
            <input type="text" maxLength={120} value={information.birthLocation} onChange={(event) => setInformation({ ...information, birthLocation: event.target.value })} placeholder="City or region" />
          </label>
          <label>Preferred system
            <select value={information.preferredSystem} onChange={(event) => setInformation({ ...information, preferredSystem: event.target.value as BirthInformation["preferredSystem"] })}>
              <option value="not-specified">No preference</option>
              <option value="vedic">Vedic</option>
              <option value="western">Western</option>
            </select>
          </label>
          <label className="birth-info-consent">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            I consent to saving this information to my account.
          </label>
          <button type="submit" className="button button-outline button-full" disabled={saving || !consent}>
            {saving ? "Saving…" : hasSaved ? "Save changes" : "Save with consent"}
          </button>
          {hasSaved && (
            <button type="button" className="birth-info-delete" disabled={saving} onClick={() => void deleteInformation()}>
              <Trash2 size={13} /> Delete saved information
            </button>
          )}
        </form>
      )}
      {!loading && notice && <p className="birth-info-status" role="status">{notice}</p>}
    </details>
  );
}
