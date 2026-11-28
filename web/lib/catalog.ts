// Digital-goods catalog: what the demo seller lists on-chain (live) and what the
// simulator seeds. Every item is delivered as a secret (a code, a login, an invite
// link, a trade offer), so delivery can be sealed on-chain with a hash.
import type { Terms } from "./types";

export interface CatalogItem {
  key: string;
  role: "legit" | "scam" | "caution" | "extra";
  title: string;
  priceAvax: string;
  window: number; // seconds (demo); real deals use terms.realWindow
  terms: Terms;
}

const good = (completed: number) => ({ completed, disputesLost: 0 });

export const CATALOG: CatalogItem[] = [
  {
    key: "steam-legit",
    role: "legit",
    title: "Steam Wallet gift card, Rs 5,000",
    priceAvax: "0.03",
    window: 120,
    terms: {
      kind: "digital", delivery: "code", art: "card", artLabel: "Rs 5,000",
      description: "Unused Steam Wallet code worth Rs 5,000, bought from Daraz last week. The code is sealed on-chain the moment I deliver it, so you can prove exactly what you got. Redeem and check the balance before you release the money.",
      condition: ["Unused, full Rs 5,000 balance", "Pakistan region", "Code sealed on-chain at delivery"],
      pricePKR: 4800, sellerAgeDays: 210, city: "Islamabad", realWindow: "24 hours", sellerRep: good(7),
    },
  },
  {
    key: "netflix-scam",
    role: "scam",
    title: "Netflix Premium LIFETIME account, Rs 499 only!!",
    priceAvax: "0.01",
    window: 120,
    terms: {
      kind: "digital", delivery: "account", art: "stream", artLabel: "LIFETIME",
      description: "Lifetime Netflix Premium 4K, works forever, no monthly fee. URGENT, only 5 left. Pay on JazzCash first and I will send the login on WhatsApp. No refunds, no warranty.",
      condition: ["Lifetime"],
      pricePKR: 499, sellerAgeDays: 0, realWindow: "7 days", sellerRep: { completed: 0, disputesLost: 0 },
    },
  },
  {
    key: "youtube-caution",
    role: "caution",
    title: "YouTube Premium family slot, 12 months",
    priceAvax: "0.01",
    window: 120,
    terms: {
      kind: "digital", delivery: "account", art: "stream", artLabel: "12 MONTHS",
      description: "Slot in my YouTube Premium family plan for a full year. I send the family invite link; don't change your country. Price is low because I split the plan with friends.",
      condition: ["Family invite link", "12 months", "Same country required"],
      pricePKR: 2500, sellerAgeDays: 2, city: "Karachi", realWindow: "30 days", sellerRep: { completed: 1, disputesLost: 0 },
    },
  },
  {
    key: "pubg-legit",
    role: "extra",
    title: "PUBG Mobile 660 UC voucher",
    priceAvax: "0.01",
    window: 120,
    terms: {
      kind: "digital", delivery: "code", art: "coins", artLabel: "660 UC",
      description: "Official 660 UC redeem code from a top-up shop in Saddar. Redeem on the Midasbuy page with your player ID. Code sealed on-chain when I send it.",
      condition: ["Official redeem code", "660 UC", "Any region"],
      pricePKR: 2700, sellerAgeDays: 320, city: "Rawalpindi", realWindow: "24 hours", sellerRep: good(23),
    },
  },
  {
    key: "googleplay-legit",
    role: "extra",
    title: "Google Play gift card, Rs 3,000",
    priceAvax: "0.02",
    window: 120,
    terms: {
      kind: "digital", delivery: "code", art: "card", artLabel: "Rs 3,000",
      description: "Pakistan-region Google Play card, unused. Works for apps, games and subscriptions. Code delivered sealed, so if it's already used you can prove it.",
      condition: ["Unused", "Pakistan region", "Code sealed on-chain at delivery"],
      pricePKR: 2900, sellerAgeDays: 180, city: "Lahore", realWindow: "24 hours", sellerRep: good(12),
    },
  },
  {
    key: "valorant-legit",
    role: "extra",
    title: "Valorant account, Immortal 2, 41 skins",
    priceAvax: "0.02",
    window: 120,
    terms: {
      kind: "digital", delivery: "account", art: "account", artLabel: "IMMORTAL 2",
      description: "My main since 2022, Immortal 2, 41 skins incl. Reaver Vandal. Original email included so you can change everything. Accounts get a 7-day check window, so if I try to recover it you still get refunded.",
      condition: ["Original email handed over", "No bans", "41 skins"],
      pricePKR: 38000, sellerAgeDays: 400, city: "Lahore", realWindow: "7 days", sellerRep: good(5),
    },
  },
  {
    key: "cs2-legit",
    role: "extra",
    title: "CS2 AWP | Asiimov skin, Field-Tested",
    priceAvax: "0.02",
    window: 120,
    terms: {
      kind: "digital", delivery: "skin", art: "skin", artLabel: "FIELD-TESTED",
      description: "AWP Asiimov FT, float 0.26. Sent through a Steam trade offer, and the trade offer ID is sealed on-chain when I send it. Steam trade hold applies.",
      condition: ["Field-Tested, float 0.26", "Steam trade offer", "Offer ID sealed on-chain"],
      pricePKR: 32000, sellerAgeDays: 150, city: "Karachi", realWindow: "8 days (Steam trade hold)", sellerRep: good(9),
    },
  },
  {
    key: "canva-legit",
    role: "extra",
    title: "Canva Pro team seat, 1 year",
    priceAvax: "0.01",
    window: 120,
    terms: {
      kind: "digital", delivery: "account", art: "design", artLabel: "PRO SEAT",
      description: "A seat on my Canva Pro team for 12 months. You keep your own account; I send the team invite link, sealed on-chain. If I remove you early, you have 30 days to dispute.",
      condition: ["Team invite link", "Your own account", "12 months"],
      pricePKR: 3500, sellerAgeDays: 260, city: "Islamabad", realWindow: "30 days", sellerRep: good(15),
    },
  },
];

export const isLegitTitle = (t: string) => /steam wallet/i.test(t);
export const isScamTitle = (t: string) => /netflix/i.test(t);
