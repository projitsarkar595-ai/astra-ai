import "server-only";

import { NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/auth/request";
import { getRequestSession, type AuthenticatedSession } from "@/lib/auth/session";

export type RequestJsonResult =
  | { body: unknown; error?: never }
  | { body?: never; error: { status: number; message: string } };

export async function readRequestJson(request: Request, maximumBytes: number): Promise<RequestJsonResult> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maximumBytes) {
    return { error: { status: 413, message: "Request body is too large." } };
  }
  if (!request.body) return { error: { status: 400, message: "Request body must be valid JSON." } };

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maximumBytes) {
        return { error: { status: 413, message: "Request body is too large." } };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { body: JSON.parse(text) as unknown };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { error: { status: 400, message: "Request body must be valid JSON." } };
    }
    console.error("Could not read request body.");
    return { error: { status: 400, message: "Request body could not be read." } };
  } finally {
    reader.releaseLock();
  }
}

export async function requireUserSession(): Promise<
  | { session: AuthenticatedSession; response?: never }
  | { session?: never; response: NextResponse }
> {
  try {
    const session = await getRequestSession();
    if (!session) {
      return { response: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }) };
    }
    return { session };
  } catch (error) {
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
    console.error("Chat session verification failed.", { code });
    return {
      response: NextResponse.json({ error: "Authentication is temporarily unavailable." }, { status: 503 }),
    };
  }
}

export async function requireAdminSession(): Promise<
  | { session: AuthenticatedSession; response?: never }
  | { session?: never; response: NextResponse }
> {
  const result = await requireUserSession();
  if (result.response) return result;
  if (result.session.role !== "admin") {
    return { response: NextResponse.json({ error: "Administrator access is required." }, { status: 403 }) };
  }
  return { session: result.session };
}

export function getJsonRequestError(request: Request, maximumBytes: number) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ error: "Expected a JSON request." }, { status: 415 });
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maximumBytes) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }
  return null;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
