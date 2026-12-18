import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminAuth, getAdminFirestore } from "@/lib/firebase/admin";
import { getRequestSession } from "@/lib/auth/session";
import { isJsonRequest, isSameOriginRequest } from "@/lib/auth/request";
import { getUserProfile } from "@/lib/users/profile";

export const runtime = "nodejs";
const MAX_PROFILE_REQUEST_BYTES = 4096;

export async function PATCH(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ error: "Expected a JSON request." }, { status: 415 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_PROFILE_REQUEST_BYTES) {
    return NextResponse.json({ error: "Profile request is too large." }, { status: 413 });
  }

  let session;
  try {
    session = await getRequestSession();
  } catch (error) {
    console.error("Unable to validate profile session.", error);
    return NextResponse.json({ error: "Authentication is temporarily unavailable." }, { status: 503 });
  }
  if (!session) {
    return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (
    typeof body !== "object"
    || body === null
    || Object.keys(body).length !== 1
    || !("displayName" in body)
    || typeof body.displayName !== "string"
  ) {
    return NextResponse.json({ error: "Only a display name can be updated here." }, { status: 400 });
  }

  const displayName = body.displayName.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (displayName.length < 1 || displayName.length > 80) {
    return NextResponse.json({ error: "Display name must be between 1 and 80 characters." }, { status: 400 });
  }

  try {
    await getAdminAuth().updateUser(session.uid, { displayName });
    const userRef = getAdminFirestore().collection("users").doc(session.uid);
    await userRef.set({ displayName, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    const profile = await getUserProfile(session.uid);
    if (!profile) {
      return NextResponse.json({ error: "Your profile could not be loaded. Please try again." }, { status: 500 });
    }
    return NextResponse.json({ profile }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to update user profile.", error);
    return NextResponse.json({ error: "Your profile could not be updated. Please try again." }, { status: 503 });
  }
}
