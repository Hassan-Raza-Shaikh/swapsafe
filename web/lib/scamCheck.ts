"use client";
// Hook into POST /api/scam-check (built by the AI thread). Falls back to the
// same rule engine in the browser if the route is missing or slow.
import { formatEther } from "viem";
import { rulesCheck } from "./ai/rules";
import type { ScamCheckRequest, ScamCheckResponse } from "./ai/types";
import type { DealView, Rep } from "./types";

const cache = new Map<string, Promise<ScamCheckResponse>>();

export function buildRequest(d: Pick<DealView, "id" | "title" | "price" | "terms">, rep?: Rep): ScamCheckRequest {
  const pkr = d.terms.pricePKR;
  return {
    dealId: d.id,
    title: d.title,
    price: pkr ?? Number(formatEther(d.price)),
    priceCurrency: pkr ? "PKR" : "AVAX",
    description: [d.terms.description, ...d.terms.condition].filter(Boolean).join(". "),
    sellerRep: rep ? { completed: rep.completed, disputesLost: rep.disputesLost } : undefined,
    sellerAgeDays: d.terms.sellerAgeDays,
    sellerInfo: d.terms.city ? { city: d.terms.city } : undefined,
  };
}

export function scamCheck(req: ScamCheckRequest, cacheKey?: string): Promise<ScamCheckResponse> {
  const key = cacheKey ?? JSON.stringify(req);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 12000);
      const res = await fetch("/api/scam-check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(req),
        signal: ctl.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as ScamCheckResponse;
    } catch {
      return rulesCheck(req);
    }
  })();
  cache.set(key, p);
  return p;
}
