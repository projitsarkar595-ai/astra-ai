"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Chrome, LockKeyhole, Phone, Sparkles } from "lucide-react";
import { DemoNotice } from "@/components/demo-notice";
import { useAuth } from "@/components/auth/auth-provider";

type AuthStep = "login" | "otp" | "setup";

function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `+91${digits}` : "";
}

function maskPhone(phone: string | null) {
  if (!phone) return "";
  return `${phone.slice(0, 4)} ••• ••${phone.slice(-2)}`;
}

export function DemoAuth({ step = "login", returnTo = "/dashboard" }: { step?: AuthStep; returnTo?: string }) {
  const router = useRouter();
  const {
    configured, loading, busy, user, profile, error, pendingPhone,
    clearError, signInWithGoogle, signInAsGuest, sendPhoneCode,
    verifyPhoneCode, updateMyProfile,
  } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (step === "login" && !loading && user && profile) router.replace(returnTo);
    if (step !== "login" && !loading && !user) router.replace(`/login?next=${encodeURIComponent(returnTo)}`);
  }, [loading, profile, returnTo, router, step, user]);

  useEffect(() => {
    if (!name && profile?.displayName && profile.displayName !== "Astro explorer") {
      setName(profile.displayName);
    }
  }, [name, profile]);

  function showError(message = "") {
    setLocalError(message);
    setSuccess("");
    clearError();
  }

  async function handleGoogleSignIn() {
    showError();
    try {
      await signInWithGoogle();
      router.replace(returnTo);
    } catch {
      // The provider exposes a safe, user-facing error message.
    }
  }

  async function handleGuestSignIn() {
    showError();
    try {
      await signInAsGuest();
      router.replace(returnTo);
    } catch {
      // The provider exposes a safe, user-facing error message.
    }
  }

  async function handlePhoneSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showError();
    const formattedPhone = formatPhone(phone);
    if (!formattedPhone) {
      setLocalError("Enter a 10-digit Indian phone number.");
      return;
    }
    try {
      await sendPhoneCode(formattedPhone);
      router.push(`/login/otp?next=${encodeURIComponent(returnTo)}`);
    } catch {
      // The provider exposes a safe, user-facing error message.
    }
  }

  async function handleVerifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showError();
    try {
      await verifyPhoneCode(code);
      router.push(`/login/setup?next=${encodeURIComponent(returnTo)}`);
    } catch {
      // The provider exposes a safe, user-facing error message.
    }
  }

  async function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showError();
    try {
      await updateMyProfile(name);
      setSuccess("Your profile was saved securely.");
      window.setTimeout(() => router.replace(returnTo), 650);
    } catch {
      // The provider exposes a safe, user-facing error message.
    }
  }

  const feedback = localError || error;
  const firebaseNotReady = !configured && !loading;

  if (step === "otp") return <section className="auth-card">
    <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="back-link"><ArrowLeft size={16} /> Back</Link>
    <div className="auth-icon"><LockKeyhole size={21} /></div><h1>Verify your number</h1>
    <p className="auth-subtitle">{pendingPhone ? `Enter the code sent to ${maskPhone(pendingPhone)}.` : "A phone verification is not active in this browser session."}</p>
    {firebaseNotReady && <DemoNotice>Firebase is not configured. Add your project settings to enable verification.</DemoNotice>}
    <form onSubmit={handleVerifyCode} className="auth-form">
      <label htmlFor="otp">One-time code</label>
      <input id="otp" className="form-control otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="· · · · · ·" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required pattern="[0-9]{6}" disabled={!configured || !pendingPhone || busy} />
      <button className="button button-gold button-full" type="submit" disabled={!configured || !pendingPhone || busy}>{busy ? "Verifying securely…" : "Verify phone"} <Check size={16} /></button>
    </form>
    {feedback && <p className="auth-feedback" role="alert" aria-live="polite">{feedback}</p>}
    {!pendingPhone && <Link className="guest-button" href={`/login?next=${encodeURIComponent(returnTo)}`}>Request a new code <ArrowLeft size={15} className="arrow-turn" /></Link>}
    <p className="auth-legal">Firebase verifies this code. OTP values are never written to Firestore.</p>
  </section>;

  if (step === "setup") return <section className="auth-card">
    <div className="auth-icon"><Check size={21} /></div><h1>Make it yours</h1>
    <p className="auth-subtitle">Choose the name you’d like to see in your account.</p>
    {firebaseNotReady && <DemoNotice>Firebase is not configured. Add your project settings to save your profile.</DemoNotice>}
    <form onSubmit={handleProfileSubmit} className="auth-form">
      <label htmlFor="full-name">Display name</label>
      <input id="full-name" className="form-control" value={name} onChange={(event) => setName(event.target.value.slice(0, 80))} placeholder="e.g. Alex Morgan" autoComplete="name" minLength={1} maxLength={80} required disabled={!configured || !user || busy} />
      <button className="button button-gold button-full" type="submit" disabled={!configured || !user || busy}>{busy ? "Saving profile…" : "Save profile"} <span>↗</span></button>
    </form>
    {feedback && <p className="auth-feedback" role="alert" aria-live="polite">{feedback}</p>}
    {success && <p className="auth-success" role="status" aria-live="polite">{success}</p>}
    {!loading && !user && <Link className="guest-button" href={`/login?next=${encodeURIComponent(returnTo)}`}>Return to sign in</Link>}
    <p className="auth-legal">Your profile is stored under your Firebase UID. Passwords and OTP codes are not stored.</p>
  </section>;

  return <section className="auth-card">
    <div className="auth-icon"><Phone size={21} /></div><h1>Your space, your pace.</h1>
    <p className="auth-subtitle">Sign in to explore reflective insights, at your own pace.</p>
    {firebaseNotReady
      ? <DemoNotice>Firebase needs to be configured before real sign-in is available. See the setup instructions in README.</DemoNotice>
      : <DemoNotice>Google, phone verification, and guest accounts use Firebase Authentication. OTPs and passwords are never stored in Firestore.</DemoNotice>}
    <div id="recaptcha-container" />
    <button className="button google-button button-full" onClick={handleGoogleSignIn} disabled={!configured || loading || busy}>
      <Chrome size={17} />{busy ? "Connecting securely…" : "Continue with Google"}
    </button>
    <div className="form-separator"><span>or continue with phone</span></div>
    <form onSubmit={handlePhoneSubmit} className="auth-form">
      <label htmlFor="phone">Phone number <span className="optional">India · +91</span></label>
      <div className="phone-input"><span>+91</span><input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(event) => setPhone(event.target.value.replace(/[^\d\s-]/g, "").slice(0, 14))} placeholder="98765 43210" required minLength={10} disabled={!configured || loading || busy} /></div>
      <button className="button button-gold button-full" type="submit" disabled={!configured || loading || busy}>{busy ? "Sending code…" : "Send verification code"} <span>↗</span></button>
    </form>
    <div className="form-separator"><span>just looking around?</span></div>
    <button type="button" className="guest-button guest-button-action" onClick={handleGuestSignIn} disabled={!configured || loading || busy}>
      {busy ? "Creating guest account…" : "Continue as guest"} <Sparkles size={15} />
    </button>
    {(feedback || loading) && <p className={loading ? "auth-feedback auth-loading" : "auth-feedback"} role={loading ? "status" : "alert"} aria-live="polite">{loading ? "Checking your sign-in…" : feedback}</p>}
    <p className="auth-legal">Sign-in and profile data are managed by Firebase. You can sign out from your dashboard.</p>
  </section>;
}
