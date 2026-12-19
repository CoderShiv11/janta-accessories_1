import { NextRequest, NextResponse } from "next/server";
import { createPublicClient } from "@/utils/supabase/server";
import { getSupabasePublicConfig } from "@/utils/supabase/config";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Lightweight in-memory abuse protection per serverless instance
const ipWindowMap = new Map<string, number[]>();
const ipLinkCooldownMap = new Map<string, number>();

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 40;
const LINK_COOLDOWN_MS = 1_000;

function getClientIp(request: NextRequest): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return "unknown";
}

function checkRateLimit(ip: string, linkId: string): boolean {
  const now = Date.now();

  // Prune old entries periodically to bound memory
  if (ipWindowMap.size > 2000) {
    ipWindowMap.clear();
  }
  if (ipLinkCooldownMap.size > 4000) {
    ipLinkCooldownMap.clear();
  }

  const cooldownKey = `${ip}:${linkId}`;
  const lastClicked = ipLinkCooldownMap.get(cooldownKey) ?? 0;
  if (now - lastClicked < LINK_COOLDOWN_MS) {
    return false;
  }

  const timestamps = (ipWindowMap.get(ip) ?? []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  timestamps.push(now);
  ipWindowMap.set(ip, timestamps);
  ipLinkCooldownMap.set(cooldownKey, now);
  return true;
}

export async function POST(request: NextRequest) {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const MAX_BODY_BYTES = 1024;
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let body: { linkId?: unknown };
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Payload too large." }, { status: 413 });
    }
    body = JSON.parse(rawText) as { linkId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const linkId = typeof body.linkId === "string" ? body.linkId.trim() : "";
  if (!UUID_REGEX.test(linkId)) {
    return NextResponse.json({ error: "Invalid linkId." }, { status: 400 });
  }

  const ip = getClientIp(request);
  if (!checkRateLimit(ip, linkId)) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.rpc("record_link_click", {
      p_link_id: linkId,
    });

    if (error) {
      console.error("record_link_click RPC failed:", error.code, error.message);
      return NextResponse.json(
        { error: "Failed to record click." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Link is inactive or does not exist." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/clicks error:", err);
    return NextResponse.json(
      { error: "Failed to process click." },
      { status: 500 }
    );
  }
}
