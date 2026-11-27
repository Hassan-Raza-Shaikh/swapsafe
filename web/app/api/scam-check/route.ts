// POST /api/scam-check  (see BUILD_SPEC.md "AI scam check")
// Gemini first; on any failure, the rule-based check answers instead,
// so the demo never shows an error. GET returns the demo listings with verdicts.

import { NextResponse } from "next/server";
import { geminiCheck, geminiEnabled } from "@/lib/ai/gemini";
import { rulesCheck } from "@/lib/ai/rules";
import { DEMO_LISTINGS } from "@/lib/ai/demo-listings";
import type { ScamCheckRequest, ScamCheckResponse } from "@/lib/ai/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// In-memory cache per dealId (or per listing content). Lives as long as the
// serverless instance, which is enough for a demo.
const cache = new Map<string, ScamCheckResponse>();
const MAX_CACHE = 500;

export async function POST(request: Request) {
  let body: ScamCheckRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON" }, { status: 400 });
  }
  if (!body || typeof body.title !== "string" || !body.title.trim() || !Number.isFinite(Number(body.price))) {
    return NextResponse.json({ error: "title (string) and price (number) are required" }, { status: 400 });
  }
  body.price = Number(body.price);

  const force = new URL(request.url).searchParams.get("fresh") === "1";
  const result = await check(body, force);
  return NextResponse.json(result);
}

export async function GET() {
  const results = await Promise.all(
    DEMO_LISTINGS.map(async (l) => ({ ...l, check: await check(l.request, false) })),
  );
  return NextResponse.json({ ai: geminiEnabled(), listings: results });
}

async function check(req: ScamCheckRequest, force: boolean): Promise<ScamCheckResponse> {
  const key = cacheKey(req);
  const hit = !force && cache.get(key);
  if (hit) return { ...hit, cached: true };

  let result: ScamCheckResponse;
  if (geminiEnabled() && process.env.SCAM_CHECK_MODE !== "rules") {
    try {
      result = await geminiCheck(req);
    } catch (err) {
      console.warn("[scam-check] Gemini failed, using rules:", (err as Error).message);
      result = rulesCheck(req);
    }
  } else {
    result = rulesCheck(req);
  }

  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  // Don't pin fallback answers for long: next request retries the AI.
  if (result.source === "ai") cache.set(key, result);
  return result;
}

function cacheKey(req: ScamCheckRequest) {
  if (req.dealId !== undefined && req.dealId !== null && req.dealId !== "") return `deal:${req.dealId}`;
  return `c:${JSON.stringify([req.title, req.price, req.priceCurrency, req.description, req.sellerRep, req.sellerAgeDays, req.imageUrls, req.sellerInfo])}`;
}
