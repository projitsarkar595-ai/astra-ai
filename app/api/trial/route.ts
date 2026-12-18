import { NextResponse, type NextRequest } from "next/server";
import { getRequestSession } from "@/lib/auth/session";
import { isJsonRequest, isSameOriginRequest } from "@/lib/auth/request";
import { claimFiveMinuteTrial, getTrialEligibility, TrialAlreadyClaimedError } from "@/lib/trial/eligibility";

export const runtime = "nodejs";

async function getSessionOrResponse() {
  try {
    const session = await getRequestSession();
    return session
      ? { session, response: null }
      : { session: null, response: NextResponse.json({ error: "Sign in to check trial eligibility." }, { status: 401 }) };
  } catch (error) {
    console.error("Unable to validate trial session.", error);
    return { session: null, response: NextResponse.json({ error: "Trial service is temporarily unavailable." }, { status: 503 }) };
  }
}

export async function GET() {
  const { session, response } = await getSessionOrResponse();
  if (!session) return response;

  try {
    const eligibility = await getTrialEligibility(session);
    return NextResponse.json(eligibility, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to check trial eligibility.", error);
    return NextResponse.json({ error: "Trial service is temporarily unavailable." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  if (!isJsonRequest(request)) {
    return NextResponse.json({ error: "Expected a JSON request." }, { status: 415 });
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > 1024) {
    return NextResponse.json({ error: "Trial request is too large." }, { status: 413 });
  }

  const { session, response } = await getSessionOrResponse();
  if (!session) return response;

  try {
    const trial = await claimFiveMinuteTrial(session);
    return NextResponse.json(trial, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof TrialAlreadyClaimedError) {
      return NextResponse.json({ error: "This account or verified phone has already claimed the trial." }, { status: 409 });
    }
    console.error("Unable to claim trial.", error);
    return NextResponse.json({ error: "Trial service is temporarily unavailable." }, { status: 503 });
  }
}
