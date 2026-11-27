// Gemini call for the scam check. Plain REST (no SDK) so it adds no
// dependency to web/package.json. Server-side only: reads GEMINI_API_KEY.

import { marketPrice, priceInPkr, ruleHits, clamp, verdictFor } from "./rules";
import type { ScamCheckRequest, ScamCheckResponse } from "./types";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 9000);

const SYSTEM = `You are SwapSafe's scam checker for second-hand listings in Pakistan (OLX, Facebook Marketplace, WhatsApp groups).
Judge how likely a listing is a scam. Strong signals:
- price far below the normal used price in Pakistan
- asks for payment outside escrow: advance, "token money", EasyPaisa/JazzCash, bank transfer, "pay on WhatsApp"
- urgency or pressure ("urgent", "today only", "going abroad")
- new seller wallet with no completed deals, or lost disputes
- vague condition (no battery health, scratches, box, PTA status, warranty)
- photos that are stock, official marketing renders or screenshots instead of real photos of the item
- inconsistent seller info (city, name or phone in the listing do not match the profile)
Legit listings usually have a sensible price, specific details and an established seller. Do not flag a listing only because it is cheap if the price is still realistic.

Return ONLY JSON matching the schema:
- score: integer 0-100 (0 = clearly fine, 100 = obvious scam)
- reasons: up to 3 short, specific, plain-English sentences a buyer understands (mention the actual numbers or phrases)
- funnyReasons: the same reasons in the voice of "Khala Shak", a suspicious Pakistani aunty who speaks Roman Urdu mixed with English. Short, cheeky, never rude about religion, ethnicity or gender.
- funnyLine: one punchy Khala Shak one-liner summing up the verdict (max 15 words)`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    score: { type: "INTEGER" },
    reasons: { type: "ARRAY", items: { type: "STRING" } },
    funnyReasons: { type: "ARRAY", items: { type: "STRING" } },
    funnyLine: { type: "STRING" },
  },
  required: ["score", "reasons", "funnyLine"],
};

export function geminiEnabled() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function geminiCheck(req: ScamCheckRequest): Promise<ScamCheckResponse> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY not set");

  const m = marketPrice(req.title);
  const hints = ruleHits(req).map((h) => `- ${h.reason}`).join("\n") || "- none";
  const listing = {
    title: req.title,
    price: `${req.price} ${req.priceCurrency || "PKR"}`,
    priceInPkr: Math.round(priceInPkr(req)),
    typicalUsedPricePkr: m?.price ?? "unknown",
    description: req.description ?? "",
    seller: {
      completedDeals: req.sellerRep?.completed ?? 0,
      disputesLost: req.sellerRep?.disputesLost ?? 0,
      walletAgeDays: req.sellerAgeDays ?? 0,
      profile: req.sellerInfo ?? null,
    },
    photoCount: req.imageUrls?.length ?? 0,
    photoUrls: req.imageUrls ?? [],
  };

  const parts: unknown[] = [
    {
      text: `Listing:\n${JSON.stringify(listing, null, 2)}\n\nRule-based pre-check (hints, may be incomplete or wrong):\n${hints}\n\nIf photos are attached, say whether they look like real photos of a used item or stock/marketing images.`,
    },
  ];

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    parts.push(...(await loadImages(req.imageUrls ?? [], ctrl.signal)));

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        signal: ctrl.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
            responseSchema: SCHEMA,
          },
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    const text: string | undefined = data?.candidates?.[0]?.content?.parts?.find((p: { text?: string }) => p.text)?.text;
    if (!text) throw new Error("Gemini returned no text");
    const out = JSON.parse(text);

    const score = clamp(Math.round(Number(out.score)), 0, 100);
    if (!Number.isFinite(score)) throw new Error("Gemini score not a number");
    const reasons = arr(out.reasons).slice(0, 3);
    if (reasons.length === 0) throw new Error("Gemini gave no reasons");
    return {
      score,
      verdict: verdictFor(score),
      reasons,
      funnyReasons: arr(out.funnyReasons).slice(0, 3),
      funnyLine: typeof out.funnyLine === "string" ? out.funnyLine : undefined,
      source: "ai",
    };
  } finally {
    clearTimeout(timer);
  }
}

function arr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];
}

// Fetch up to 2 listing photos and inline them for Gemini. Failures are
// ignored: the URL is still in the prompt text.
async function loadImages(urls: string[], signal: AbortSignal) {
  const out: unknown[] = [];
  for (const url of urls.slice(0, 2)) {
    try {
      if (!/^https:\/\//i.test(url)) continue;
      const r = await fetch(url, { signal });
      const type = r.headers.get("content-type") || "";
      if (!r.ok || !type.startsWith("image/")) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 4_000_000) continue;
      out.push({ inline_data: { mime_type: type.split(";")[0], data: buf.toString("base64") } });
    } catch {
      /* skip */
    }
  }
  return out;
}
