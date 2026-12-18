"use client";

import {
  browserLocalPersistence,
  GoogleAuthProvider,
  onIdTokenChanged,
  RecaptchaVerifier,
  setPersistence,
  signInAnonymously,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  getFirebaseAuth,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import type { UserProfile } from "@/types/firestore";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  busy: boolean;
  user: FirebaseUser | null;
  profile: UserProfile | null;
  error: string | null;
  pendingPhone: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInAsGuest: () => Promise<void>;
  sendPhoneCode: (phoneNumber: string) => Promise<void>;
  verifyPhoneCode: (code: string) => Promise<void>;
  updateMyProfile: (displayName: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function authErrorMessage(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  const messages: Record<string, string> = {
    "auth/account-exists-with-different-credential": "An account already exists with another sign-in method.",
    "auth/invalid-phone-number": "Enter a valid phone number, including its country code.",
    "auth/invalid-verification-code": "That verification code is not valid. Check it and try again.",
    "auth/code-expired": "That verification code expired. Request a new one.",
    "auth/too-many-requests": "Too many attempts. Please wait a while and try again.",
    "auth/quota-exceeded": "Phone verification has reached its current SMS quota. Try again later.",
    "auth/captcha-check-failed": "Phone verification could not complete its security check. Reload and try again.",
    "auth/invalid-app-credential": "Phone verification could not be completed. Check Firebase phone authentication settings.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase yet.",
    "auth/network-request-failed": "Network connection failed. Check your connection and try again.",
  };
  if (messages[code]) return messages[code];
  if (error instanceof Error && error.message.startsWith("Firebase ")) return error.message;
  if (error instanceof Error && !("code" in error) && error.message.length < 200) return error.message;
  return "We couldn't complete that request. Please try again.";
}

async function responseJson(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
      ? body.error
      : "Your request could not be completed.";
    throw new Error(message);
  }
  return body;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const sessionQueueRef = useRef<Promise<void>>(Promise.resolve());
  const sessionPromisesRef = useRef(new Map<string, Promise<UserProfile | null>>());

  const clearServerSession = useCallback(async () => {
    const response = await fetch("/api/auth/session", { method: "DELETE", credentials: "same-origin" });
    if (!response.ok) throw new Error("We couldn't complete sign out on this device. Please try again.");
  }, []);

  const synchronizeServerSession = useCallback(async (firebaseUser: FirebaseUser) => {
    const idToken = await firebaseUser.getIdToken();
    const existing = sessionPromisesRef.current.get(idToken);
    if (existing) return existing;

    const operation = sessionQueueRef.current.then(async () => {
      if (getFirebaseAuth().currentUser?.uid !== firebaseUser.uid) return null;

      const response = await fetch("/api/auth/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const result = await responseJson(response) as { profile: UserProfile };

      if (getFirebaseAuth().currentUser?.uid !== firebaseUser.uid) {
        await clearServerSession();
        return null;
      }

      setProfile(result.profile);
      return result.profile;
    });
    sessionQueueRef.current = operation.then(() => undefined, () => undefined);
    sessionPromisesRef.current.set(idToken, operation);

    try {
      return await operation;
    } finally {
      if (sessionPromisesRef.current.get(idToken) === operation) {
        sessionPromisesRef.current.delete(idToken);
      }
    }
  }, [clearServerSession]);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      setError("Firebase is not configured. Copy .env.example to .env.local and add your Firebase settings.");
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let disposed = false;
    async function initializeAuth() {
      const auth = getFirebaseAuth();
      await setPersistence(auth, browserLocalPersistence);
      if (disposed) return;
      unsubscribe = onIdTokenChanged(auth, async (currentUser) => {
        setUser(currentUser);
        setError(null);
        if (!currentUser) {
          sessionPromisesRef.current.clear();
          setProfile(null);
          try {
            await clearServerSession();
          } catch (sessionError) {
            setError(authErrorMessage(sessionError));
          } finally {
            setLoading(false);
          }
          return;
        }

        try {
          await synchronizeServerSession(currentUser);
        } catch (sessionError) {
          if (getFirebaseAuth().currentUser?.uid === currentUser.uid) setError(authErrorMessage(sessionError));
        } finally {
          if (getFirebaseAuth().currentUser?.uid === currentUser.uid) setLoading(false);
        }
      }, (authError) => {
        setError(authErrorMessage(authError));
        setLoading(false);
      });
    }

    initializeAuth().catch((authError) => {
      setError(authErrorMessage(authError));
      setLoading(false);
    });
    return () => {
      disposed = true;
      unsubscribe?.();
    };
  }, [clearServerSession, configured, synchronizeServerSession]);

  const perform = useCallback(async (operation: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await operation();
    } catch (operationError) {
      setError(authErrorMessage(operationError));
      throw operationError;
    } finally {
      setBusy(false);
    }
  }, []);

  const signInWithGoogle = useCallback(() => perform(async () => {
    const credential = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider());
    await synchronizeServerSession(credential.user);
  }), [perform, synchronizeServerSession]);

  const signInAsGuest = useCallback(() => perform(async () => {
    const credential = await signInAnonymously(getFirebaseAuth());
    await synchronizeServerSession(credential.user);
  }), [perform, synchronizeServerSession]);

  const sendPhoneCode = useCallback((phoneNumber: string) => perform(async () => {
    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
      throw new Error("Enter a valid phone number, including its country code.");
    }
    if (recaptchaRef.current) {
      recaptchaRef.current.clear();
      recaptchaRef.current = null;
    }
    const container = document.getElementById("recaptcha-container");
    if (!container) throw new Error("The phone verification control could not be initialized. Reload and try again.");

    const verifier = new RecaptchaVerifier(getFirebaseAuth(), container, { size: "invisible" });
    recaptchaRef.current = verifier;
    confirmationRef.current = await signInWithPhoneNumber(getFirebaseAuth(), phoneNumber, verifier);
    setPendingPhone(phoneNumber);
  }), [perform]);

  const verifyPhoneCode = useCallback((code: string) => perform(async () => {
    if (!/^\d{6}$/.test(code)) throw new Error("Enter the 6-digit code sent to your phone.");
    if (!confirmationRef.current) throw new Error("Your verification step expired. Return to sign in and request a new code.");
    const credential = await confirmationRef.current.confirm(code);
    confirmationRef.current = null;
    recaptchaRef.current?.clear();
    recaptchaRef.current = null;
    await synchronizeServerSession(credential.user);
  }), [perform, synchronizeServerSession]);

  const updateMyProfile = useCallback(async (displayName: string) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName }),
      });
      const result = await responseJson(response) as { profile: UserProfile };
      setProfile(result.profile);
      const currentUser = getFirebaseAuth().currentUser;
      if (currentUser) {
        await synchronizeServerSession(currentUser);
      }
      return result.profile;
    } catch (profileError) {
      setError(authErrorMessage(profileError));
      throw profileError;
    } finally {
      setBusy(false);
    }
  }, [synchronizeServerSession]);

  const logout = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      if (configured) await signOut(getFirebaseAuth());
      await clearServerSession();
      setUser(null);
      setProfile(null);
      setPendingPhone(null);
      confirmationRef.current = null;
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    } catch (logoutError) {
      setError(authErrorMessage(logoutError));
      throw logoutError;
    } finally {
      setBusy(false);
    }
  }, [clearServerSession, configured]);

  const value = useMemo<AuthContextValue>(() => ({
    configured,
    loading,
    busy,
    user,
    profile,
    error,
    pendingPhone,
    clearError: () => setError(null),
    signInWithGoogle,
    signInAsGuest,
    sendPhoneCode,
    verifyPhoneCode,
    updateMyProfile,
    logout,
  }), [busy, configured, error, loading, logout, pendingPhone, profile, sendPhoneCode, signInAsGuest, signInWithGoogle, updateMyProfile, user, verifyPhoneCode]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider.");
  return auth;
}
