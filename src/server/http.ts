import crypto from "node:crypto";
import { NextResponse } from "next/server";

export function makeRequestId(): string {
  return `req_${crypto.randomBytes(8).toString("hex")}`;
}

export function hashPayload(payload: unknown): string {
  const canonical = JSON.stringify(payload, Object.keys(payload as object).sort());
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

export function makeReference(prefix: string): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

export function apiError(
  code: string,
  message: string,
  status: number,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId: makeRequestId(),
        ...extra,
      },
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/** Simple in-memory rate limiter for local single-process protection. Replace with Redis/edge store at multi-instance scale. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients (curl/server tests)
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host === host;
  } catch {
    return false;
  }
}
