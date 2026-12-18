"use client";

import { useEffect, useState } from "react";
import { Check, Clock3, Sparkles } from "lucide-react";

interface TrialEligibility {
  eligible: boolean;
  status: "eligible" | "claimed";
  durationMinutes: 5;
  claimedAt: string | null;
}

async function readResponse(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
      ? body.error
      : "Trial eligibility could not be loaded.";
    throw new Error(message);
  }
  return body as TrialEligibility;
}

export function TrialEligibilityCard() {
  const [eligibility, setEligibility] = useState<TrialEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/trial", { credentials: "same-origin", cache: "no-store" })
      .then(readResponse)
      .then((result) => { if (active) setEligibility(result); })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Trial eligibility could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function reserveEligibility() {
    setBusy(true);
    setError("");
    try {
      const result = await readResponse(await fetch("/api/trial", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }));
      setEligibility(result);
    } catch (claimError) {
      setError(claimError instanceof Error ? claimError.message : "Trial could not be claimed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="balance-card trial-card">
    <div className="card-kicker"><span className="balance-icon"><Clock3 size={17} /></span><span>FUTURE TRIAL ELIGIBILITY</span><span className="demo-pill">PLANNED · 5 MIN</span></div>
    <div className="trial-card-main">
      {loading ? <span className="trial-loading" role="status">Checking eligibility…</span> : eligibility?.eligible
        ? <><div className="balance-amount">05<small> min planned</small></div><p>Eligibility can be reserved once per account or verified phone.</p></>
        : <><div className="trial-claimed"><Check size={18} /> Eligibility reserved</div><p>{eligibility?.claimedAt ? `Reserved ${new Date(eligibility.claimedAt).toLocaleDateString()}.` : "This account or verified phone has already reserved eligibility."}</p></>}
    </div>
    <div className="trial-card-foot">
      {eligibility?.eligible
        ? <button className="button button-gold button-full" onClick={reserveEligibility} disabled={loading || busy}>{busy ? "Reserving securely…" : "Reserve eligibility"} <Sparkles size={15} /></button>
        : <span className="trial-locked"><Check size={14} /> Eligibility reserved</span>}
      <span>This only records eligibility. No trial starts; no timer, wallet deduction, or billing occurs.</span>
    </div>
    {error && <p className="trial-error" role="alert">{error}</p>}
  </div>;
}
