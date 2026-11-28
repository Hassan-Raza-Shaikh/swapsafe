// Demo listings for the scam check self-test (GET /api/scam-check). Built from the
// digital-goods catalog the site lists, plus a couple of extra scam patterns.
// expected = what the check should say.

import { CATALOG } from "../catalog";
import type { ScamCheckRequest, Verdict } from "./types";

export interface DemoListing {
  key: string;
  expected: Verdict;
  seedPriceAvax: string;
  request: ScamCheckRequest;
}

const fromCatalog: DemoListing[] = CATALOG.map((c) => ({
  key: c.key,
  expected: c.role === "scam" ? "likely_scam" : c.role === "caution" ? "caution" : "safe",
  seedPriceAvax: c.priceAvax,
  request: {
    title: c.title,
    price: c.terms.pricePKR ?? 0,
    priceCurrency: "PKR",
    description: [c.terms.description, ...c.terms.condition].join(". "),
    sellerRep: c.terms.sellerRep,
    sellerAgeDays: c.terms.sellerAgeDays,
    sellerInfo: c.terms.city ? { city: c.terms.city } : undefined,
  },
}));

export const DEMO_LISTINGS: DemoListing[] = [
  ...fromCatalog,
  {
    key: "uc-scam",
    expected: "likely_scam",
    seedPriceAvax: "0.01",
    request: {
      title: "6000 PUBG UC only Rs 2,500, instant",
      price: 2500,
      priceCurrency: "PKR",
      description: "Cheapest UC in Pakistan, limited time. Send EasyPaisa first and give me your login, I will top up directly. No refunds.",
      sellerRep: { completed: 0, disputesLost: 0 },
      sellerAgeDays: 0,
    },
  },
];
