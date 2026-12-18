import "server-only";

import { cookies } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getAdminAuth } from "@/lib/firebase/admin";
import type { AccountType, UserRole } from "@/types/firestore";

export const SESSION_COOKIE_NAME = "ai-astro-session";
export const SESSION_DURATION_MS = 5 * 24 * 60 * 60 * 1000;

export interface AuthenticatedSession {
  uid: string;
  email: string | null;
  phoneNumber: string | null;
  accountType: AccountType;
  role: UserRole;
}

function isInvalidSessionError(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  return code === "auth/argument-error"
    || code === "auth/user-disabled"
    || code === "auth/invalid-session-cookie"
    || code.startsWith("auth/session-cookie-")
    || code.startsWith("auth/id-token-");
}

export function getSessionFromDecodedToken(decoded: DecodedIdToken): AuthenticatedSession {
  return {
    uid: decoded.uid,
    email: typeof decoded.email === "string" ? decoded.email : null,
    phoneNumber: typeof decoded.phone_number === "string" ? decoded.phone_number : null,
    accountType: decoded.firebase?.sign_in_provider === "anonymous" ? "guest" : "registered",
    role: decoded.role === "admin" ? "admin" : "user",
  };
}

export async function verifySessionCookie(sessionCookie: string): Promise<AuthenticatedSession | null> {
  try {
    const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
    return getSessionFromDecodedToken(decoded);
  } catch (error) {
    if (isInvalidSessionError(error)) return null;
    throw error;
  }
}

export async function getRequestSession(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return sessionCookie ? verifySessionCookie(sessionCookie) : null;
}

export function isInvalidFirebaseTokenError(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  return code === "auth/argument-error"
    || code === "auth/invalid-id-token"
    || code === "auth/user-disabled"
    || code.startsWith("auth/id-token-");
}
