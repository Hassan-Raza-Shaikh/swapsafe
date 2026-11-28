// Digital-goods catalog: what the demo seller lists on-chain (live) and what the
// simulator seeds. Every item is something delivered as a secret (a code, a login,
// a trade link), so delivery can be sealed on-chain with a hash.
import type { Terms } from "./types";

export type Delivery = "code" | "account" | "skin";
export interface CatalogItem {
  key: string;
  role: "legit" | "scam" | "extra";
  title: string;
  priceAvax: string;
  window: number; // seconds (demo); real deals use days, see terms.realWindow
  terms: Terms;
}

export const CATALOG: CatalogItem[] = [
  {
    key: "steam-legit",
    role: "legit",
    title: "Steam Wallet gift card, Rs 5,000",
    priceAvax: "0.03",
    window: 120,
    terms: {
      kind: "digital",
      delivery: "code",
      description:
        "Unused Steam Wallet code worth Rs 5,000, bought from Daraz last week. The code is sealed on-chain the moment I deliver it, so you can prove exactly what you got. Redeem and check the balance before you release the money.",
      condition: ["Unused, full Rs 5,000 balance", "Pakistan region", "Code sealed on-chain at delivery"],
      pricePKR: 4800,
      emoji: "🎁",
      sellerAgeDays: 210,
      city: "Islamabad",
      realWindow: "24 hours",
    },
  },
  {
    key: "netflix-scam",
    role: "scam",
    title: "Netflix Premium LIFETIME account, Rs 499 only!!",
    priceAvax: "0.01",
    window: 120,
    terms: {
      kind: "digital",
      delivery: "account",
      description:
        "Lifetime Netflix Premium 4K, works forever, no monthly fee. URGENT, only 5 left. Pay on JazzCash first and I will send the login on WhatsApp. No refunds, no warranty.",
      condition: ["Lifetime"],
      pricePKR: 499,
      emoji: "📺",
      sellerAgeDays: 0,
      realWindow: "7 days",
    },
  },
  {
    key: "valorant-legit",
    role: "extra",
    title: "Valorant account, Immortal 2, 41 skins",
    priceAvax: "0.02",
    window: 120,
    terms: {
      kind: "digital",
      delivery: "account",
      description:
        "My main since 2022, Immortal 2, 41 skins incl. Reaver Vandal. Original email included so you can change everything. Accounts get a 7-day check window, so if I try to recover it you still get refunded.",
      condition: ["Original email handed over", "No bans", "41 skins"],
      pricePKR: 38000,
      emoji: "🎮",
      sellerAgeDays: 400,
      city: "Lahore",
      realWindow: "7 days",
    },
  },
  {
    key: "cs2-legit",
    role: "extra",
    title: "CS2 AWP | Asiimov skin, Field-Tested",
    priceAvax: "0.02",
    window: 120,
    terms: {
      kind: "digital",
      delivery: "skin",
      description:
        "AWP Asiimov FT, float 0.26. Sent through a Steam trade offer, and the trade offer ID is sealed on-chain when I send it. Steam trade hold applies.",
      condition: ["Field-Tested, float 0.26", "Steam trade offer", "Offer ID sealed on-chain"],
      pricePKR: 32000,
      emoji: "🔫",
      sellerAgeDays: 150,
      city: "Karachi",
      realWindow: "8 days (Steam trade hold)",
    },
  },
];

export const isLegitTitle = (t: string) => /steam wallet/i.test(t);
export const isScamTitle = (t: string) => /netflix/i.test(t);
