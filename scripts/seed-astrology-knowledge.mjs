import { createRequire } from "node:module";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const require = createRequire(import.meta.url);
const articles = require("../data/astrology-knowledge.json");
const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

if (!projectId || (!emulatorHost && (!clientEmail || !privateKey))) {
  console.error("Set FIREBASE_ADMIN_PROJECT_ID and server-only Firebase Admin credentials (or FIRESTORE_EMULATOR_HOST).");
  process.exitCode = 1;
} else {
  if (emulatorHost) process.env.FIRESTORE_EMULATOR_HOST = emulatorHost;
  const existing = getApps().find((app) => app.name === "ai-astro-knowledge-seed");
  const app = existing ?? initializeApp({
    projectId,
    ...(emulatorHost ? {} : { credential: cert({ projectId, clientEmail, privateKey }) }),
  }, "ai-astro-knowledge-seed");
  const firestore = getFirestore(app);
  const batch = firestore.batch();
  const snapshots = await Promise.all(articles.map((article) =>
    firestore.collection("astrologyKnowledge").doc(article.id).get(),
  ));

  for (const [index, article] of articles.entries()) {
    const reference = firestore.collection("astrologyKnowledge").doc(article.id);
    batch.set(reference, {
      ...article,
      createdAt: snapshots[index].data()?.createdAt ?? FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }

  await batch.commit();
  console.log(`Seeded ${articles.length} ASTRA AI knowledge notes to ${projectId}${emulatorHost ? " (Firestore emulator)" : ""}.`);
}
