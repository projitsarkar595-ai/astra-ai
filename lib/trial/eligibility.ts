import "server-only";

import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";
import type { AuthenticatedSession } from "@/lib/auth/session";
import type { TrialStatusDocument } from "@/types/firestore";

export class TrialAlreadyClaimedError extends Error {
  constructor() {
    super("The one-time trial has already been claimed.");
    this.name = "TrialAlreadyClaimedError";
  }
}

function getClaimIdentity(session: AuthenticatedSession) {
  if (session.phoneNumber && /^\+[1-9]\d{7,14}$/.test(session.phoneNumber)) {
    return {
      claimType: "verified_phone" as const,
      key: createHash("sha256").update(`phone:${session.phoneNumber}`).digest("hex"),
    };
  }
  return {
    claimType: "firebase_uid" as const,
    key: createHash("sha256").update(`uid:${session.uid}`).digest("hex"),
  };
}

function getTrialReferences(session: AuthenticatedSession) {
  const db = getAdminFirestore();
  const identity = getClaimIdentity(session);
  return {
    identity,
    statusRef: db.collection("users").doc(session.uid).collection("trial").doc("status"),
    claimRef: db.collection("trialClaims").doc(identity.key),
  };
}

export async function getTrialEligibility(session: AuthenticatedSession) {
  const { statusRef, claimRef } = getTrialReferences(session);
  const [status, claim] = await Promise.all([statusRef.get(), claimRef.get()]);
  const claimed = status.exists || claim.exists;
  const claimedAt = status.data()?.claimedAt;

  return {
    eligible: !claimed,
    status: claimed ? "claimed" as const : "eligible" as const,
    durationMinutes: 5 as const,
    claimedAt: claimedAt instanceof Timestamp ? claimedAt.toDate().toISOString() : null,
  };
}

export async function claimFiveMinuteTrial(session: AuthenticatedSession) {
  const { identity, statusRef, claimRef } = getTrialReferences(session);
  const db = getAdminFirestore();
  const claimedAt = Timestamp.now();

  await db.runTransaction(async (transaction) => {
    const [status, claim] = await transaction.getAll(statusRef, claimRef);
    if (status.exists || claim.exists) throw new TrialAlreadyClaimedError();

    transaction.create(statusRef, {
      uid: session.uid,
      status: "claimed",
      durationSeconds: 300,
      claimType: identity.claimType,
      claimedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    } satisfies Omit<TrialStatusDocument, "claimedAt" | "updatedAt"> & { claimedAt: FirebaseFirestore.FieldValue; updatedAt: FirebaseFirestore.FieldValue });

    transaction.create(claimRef, {
      uid: session.uid,
      claimType: identity.claimType,
      claimedAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    eligible: false,
    status: "claimed" as const,
    durationMinutes: 5 as const,
    claimedAt: claimedAt.toDate().toISOString(),
  };
}
