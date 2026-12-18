import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const uid = process.argv[2]?.trim();
const removeRole = process.argv[3] === "--remove";

if (!uid || uid.length > 128) {
  console.error("Usage: npm run admin:set-role -- <firebase-uid> [--remove]");
  process.exitCode = 1;
} else {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    console.error("Set the server-only FIREBASE_ADMIN_* credentials in .env.local before changing roles.");
    process.exitCode = 1;
  } else {
    try {
      const app = getApps().find((item) => item.name === "ai-astro-admin-role-tool")
        ?? initializeApp({ projectId, credential: cert({ projectId, clientEmail, privateKey }) }, "ai-astro-admin-role-tool");
      const auth = getAuth(app);
      const user = await auth.getUser(uid);
      const claims = { ...(user.customClaims ?? {}) };

      if (removeRole) delete claims.role;
      else claims.role = "admin";

      await auth.setCustomUserClaims(uid, claims);
      await auth.revokeRefreshTokens(uid);
      console.log(`Updated role claims for Firebase UID ${uid}. The user must sign in again.`);
    } catch (error) {
      console.error("Could not update the Firebase user's role.", error);
      process.exitCode = 1;
    }
  }
}
