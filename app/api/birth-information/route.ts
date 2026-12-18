import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/request";
import { getAdminFirestore } from "@/lib/firebase/admin";
import { getJsonRequestError, isRecord, readRequestJson, requireUserSession } from "@/lib/chat/api";
import type { AstrologySystem } from "@/types/chat";

export const runtime = "nodejs";

const CONSENT_VERSION = "birth-info-v1";
const ASTROLOGY_SYSTEMS = new Set<AstrologySystem>(["vedic", "western", "not-specified"]);

export async function GET() {
  const { session, response } = await requireUserSession();
  if (response) return response;
  try {
    const snapshot = await getBirthInformationReference(session.uid).get();
    if (!snapshot.exists) {
      return NextResponse.json({ birthInformation: null }, { headers: { "Cache-Control": "no-store" } });
    }
    const data = snapshot.data();
    return NextResponse.json({
      birthInformation: {
        dateOfBirth: typeof data?.dateOfBirth === "string" ? data.dateOfBirth : "",
        birthTime: typeof data?.birthTime === "string" ? data.birthTime : "",
        birthLocation: typeof data?.birthLocation === "string" ? data.birthLocation : "",
        preferredSystem: typeof data?.preferredSystem === "string" && ASTROLOGY_SYSTEMS.has(data.preferredSystem as AstrologySystem)
          ? data.preferredSystem
          : "not-specified",
        consentedAt: data?.consentedAt instanceof Timestamp ? data.consentedAt.toDate().toISOString() : null,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load optional birth information.", { code: errorCode(error) });
    return NextResponse.json({ error: "Birth information is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const requestError = getJsonRequestError(request, 4096);
  if (requestError) return requestError;
  const { session, response } = await requireUserSession();
  if (response) return response;
  const parsed = await readRequestJson(request, 4096);
  if (parsed.error) return NextResponse.json({ error: parsed.error.message }, { status: parsed.error.status });
  if (!isRecord(parsed.body)) return NextResponse.json({ error: "Invalid birth information." }, { status: 400 });

  const dateOfBirth = typeof parsed.body.dateOfBirth === "string" ? parsed.body.dateOfBirth.trim() : "";
  const birthTime = typeof parsed.body.birthTime === "string" ? parsed.body.birthTime.trim() : "";
  const birthLocation = typeof parsed.body.birthLocation === "string" ? parsed.body.birthLocation.trim() : "";
  const preferredSystem = parsed.body.preferredSystem;
  if (!isValidDate(dateOfBirth)) {
    return NextResponse.json({ error: "Enter a valid date of birth." }, { status: 400 });
  }
  if (birthTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(birthTime)) {
    return NextResponse.json({ error: "Enter a valid 24-hour birth time or leave it blank." }, { status: 400 });
  }
  if (birthLocation.length > 120 || (typeof preferredSystem !== "string" || !ASTROLOGY_SYSTEMS.has(preferredSystem as AstrologySystem))) {
    return NextResponse.json({ error: "Check the birth location and astrology system fields." }, { status: 400 });
  }
  if (parsed.body.consent !== true || parsed.body.consentVersion !== CONSENT_VERSION) {
    return NextResponse.json({ error: "Consent is required before saving birth information." }, { status: 400 });
  }

  try {
    await getBirthInformationReference(session.uid).set({
      dateOfBirth,
      birthTime,
      birthLocation,
      preferredSystem: preferredSystem as AstrologySystem,
      consentTextVersion: CONSENT_VERSION,
      consentedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not save optional birth information.", { code: errorCode(error) });
    return NextResponse.json({ error: "Birth information could not be saved." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const { session, response } = await requireUserSession();
  if (response) return response;
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  try {
    await getBirthInformationReference(session.uid).delete();
    return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not delete optional birth information.", { code: errorCode(error) });
    return NextResponse.json({ error: "Birth information could not be deleted." }, { status: 503 });
  }
}

function getBirthInformationReference(uid: string) {
  return getAdminFirestore().collection("users").doc(uid).collection("birthInformation").doc("profile");
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
}
