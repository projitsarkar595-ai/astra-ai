import "server-only";

import { createHash } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminFirestore } from "@/lib/firebase/admin";

export async function consumeRateLimit(
  uid: string,
  bucket: string,
  maximum: number,
  windowMilliseconds: number,
) {
  const now = Date.now();
  const id = createHash("sha256").update(`${uid}:${bucket}`).digest("hex");
  const reference = getAdminFirestore().collection("serverRateLimits").doc(id);
  return getAdminFirestore().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    const data = snapshot.data();
    const windowStartedAt = typeof data?.windowStartedAt === "number" ? data.windowStartedAt : now;
    const count = typeof data?.count === "number" ? data.count : 0;
    const isExpired = now - windowStartedAt >= windowMilliseconds;

    if (!isExpired && count >= maximum) return false;
    transaction.set(reference, {
      bucket,
      count: isExpired ? 1 : count + 1,
      windowStartedAt: isExpired ? now : windowStartedAt,
      expiresAt: Timestamp.fromMillis(now + windowMilliseconds * 2),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
}
