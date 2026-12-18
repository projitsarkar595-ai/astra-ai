import "server-only";

import { FieldValue } from "firebase-admin/firestore";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getAdminAuth, getAdminFirestore } from "@/lib/firebase/admin";
import type { AccountType, UserProfile, UserRole } from "@/types/firestore";

function cleanDisplayName(value: string | null | undefined) {
  if (!value) return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
}

function safePhotoURL(value: string | null | undefined) {
  if (!value || value.length > 2048) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function serializeTimestamp(value: unknown): string | null {
  if (typeof value !== "object" || value === null || !("toDate" in value) || typeof value.toDate !== "function") {
    return null;
  }
  return value.toDate().toISOString();
}

export async function ensureUserProfile(decoded: DecodedIdToken): Promise<UserProfile> {
  const authUser = await getAdminAuth().getUser(decoded.uid);
  const db = getAdminFirestore();
  const userRef = db.collection("users").doc(decoded.uid);
  const accountType: AccountType = decoded.firebase?.sign_in_provider === "anonymous" ? "guest" : "registered";
  const role: UserRole = authUser.customClaims?.role === "admin" ? "admin" : "user";
  const photoURL = safePhotoURL(authUser.photoURL);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = snapshot.data();
    const displayName = cleanDisplayName(authUser.displayName)
      || cleanDisplayName(typeof existing?.displayName === "string" ? existing.displayName : null)
      || (accountType === "guest" ? "Guest" : "Astro explorer");

    transaction.set(userRef, {
      uid: decoded.uid,
      displayName,
      email: authUser.email ?? null,
      phoneNumber: authUser.phoneNumber ?? null,
      photoURL,
      accountType,
      role,
      createdAt: snapshot.exists && existing?.createdAt
        ? existing.createdAt
        : FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });

  const updated = await userRef.get();
  return toUserProfile(updated.data());
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getAdminFirestore().collection("users").doc(uid).get();
  return snapshot.exists ? toUserProfile(snapshot.data()) : null;
}

export function toUserProfile(data: FirebaseFirestore.DocumentData | undefined): UserProfile {
  return {
    uid: typeof data?.uid === "string" ? data.uid : "",
    displayName: typeof data?.displayName === "string" ? cleanDisplayName(data.displayName) : "Astro explorer",
    email: typeof data?.email === "string" ? data.email : null,
    phoneNumber: typeof data?.phoneNumber === "string" ? data.phoneNumber : null,
    photoURL: safePhotoURL(typeof data?.photoURL === "string" ? data.photoURL : null),
    accountType: data?.accountType === "guest" ? "guest" : "registered",
    role: data?.role === "admin" ? "admin" : "user",
    createdAt: serializeTimestamp(data?.createdAt),
    updatedAt: serializeTimestamp(data?.updatedAt),
  };
}
