// Shared types for POST /api/scam-check.
// Request/response follow BUILD_SPEC.md. Fields marked "extra" are optional
// additions; the frontend can ignore them.

export interface ScamCheckRequest {
  dealId?: string | number; // used as the cache key when present
  title: string;
  price: number;
  priceCurrency?: string; // "PKR" (default) | "AVAX" | "USD"
  description?: string;
  sellerRep?: { completed?: number; disputesLost?: number };
  sellerAgeDays?: number;
  // extra: listing photos (public URLs). Checked for stock/marketing images.
  imageUrls?: string[];
  // extra: what the seller claims about themselves (name, city, phone...).
  // Compared with the description to catch inconsistent seller info.
  sellerInfo?: { name?: string; city?: string; phone?: string };
}

export type Verdict = "safe" | "caution" | "likely_scam";

export interface ScamCheckResponse {
  score: number; // 0-100, higher = more likely a scam
  verdict: Verdict;
  reasons: string[]; // max 3, serious tone
  funnyLine?: string; // Khala Shak voice, shown only in funny theme
  // extra
  funnyReasons?: string[]; // same reasons in Khala Shak voice (max 3)
  source: "ai" | "rules"; // "rules" = Gemini unavailable, fallback used
  cached?: boolean;
}
