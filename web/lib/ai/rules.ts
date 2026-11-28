// Rule-based scam check. Used when Gemini is unavailable (no key, timeout,
// bad JSON) so the demo never breaks. Also feeds hints into the AI prompt.

import type { ScamCheckRequest, ScamCheckResponse, Verdict } from "./types";

// Rough used-market prices in PKR (OLX Pakistan ballpark, late 2026).
// Keyword match on the title; first match wins, so put specific items first.
const MARKET_PKR: { match: RegExp; price: number; label: string }[] = [
  { match: /netflix/i, price: 1100, label: "Netflix Premium month" },
  { match: /spotify/i, price: 500, label: "Spotify Premium month" },
  { match: /6000\s*uc/i, price: 16000, label: "6000 PUBG UC" },
  { match: /660\s*uc/i, price: 2700, label: "660 PUBG UC" },
  { match: /youtube premium/i, price: 3500, label: "year of a YouTube Premium family slot" },
  { match: /google play.*3,?000/i, price: 3000, label: "Rs 3,000 Google Play card" },
  { match: /canva pro/i, price: 4000, label: "year of Canva Pro" },
  { match: /steam wallet.*5,?000|5,?000.*steam/i, price: 5000, label: "Rs 5,000 Steam card" },
  { match: /valorant.*(account|immortal)/i, price: 35000, label: "high-rank Valorant account" },
  { match: /asiimov/i, price: 30000, label: "AWP Asiimov" },
  { match: /ps5|playstation\s*5/i, price: 120000, label: "PS5" },
  { match: /ps4|playstation\s*4/i, price: 55000, label: "PS4" },
  { match: /iphone\s*16\s*pro/i, price: 330000, label: "iPhone 16 Pro" },
  { match: /iphone\s*16/i, price: 230000, label: "iPhone 16" },
  { match: /iphone\s*15\s*pro/i, price: 260000, label: "iPhone 15 Pro" },
  { match: /iphone\s*15/i, price: 180000, label: "iPhone 15" },
  { match: /iphone\s*14/i, price: 140000, label: "iPhone 14" },
  { match: /iphone\s*13/i, price: 110000, label: "iPhone 13" },
  { match: /iphone\s*12/i, price: 80000, label: "iPhone 12" },
  { match: /iphone\s*11/i, price: 60000, label: "iPhone 11" },
  { match: /galaxy\s*s2[3-5]|samsung\s*s2[3-5]/i, price: 150000, label: "Galaxy S2x" },
  { match: /macbook\s*air\s*m[12]/i, price: 140000, label: "MacBook Air M1/M2" },
  { match: /macbook\s*(air|pro)?\s*m[1-4]/i, price: 200000, label: "MacBook (M-series)" },
  { match: /macbook/i, price: 120000, label: "MacBook" },
  { match: /rtx\s*40\d0/i, price: 180000, label: "RTX 40-series GPU" },
  { match: /rtx\s*30\d0/i, price: 90000, label: "RTX 30-series GPU" },
  { match: /honda\s*(cd\s*)?70|cd70/i, price: 140000, label: "Honda CD70" },
  { match: /honda\s*125|cg\s*125/i, price: 230000, label: "Honda 125" },
  { match: /airpods\s*pro/i, price: 35000, label: "AirPods Pro" },
  { match: /apple\s*watch/i, price: 45000, label: "Apple Watch" },
  { match: /laptop/i, price: 70000, label: "laptop" },
];

const TO_PKR: Record<string, number> = { PKR: 1, USD: 280, AVAX: 280 * 30 };

export function priceInPkr(req: ScamCheckRequest): number {
  const cur = (req.priceCurrency || "PKR").toUpperCase();
  return req.price * (TO_PKR[cur] ?? 1);
}

export function marketPrice(title: string) {
  return MARKET_PKR.find((m) => m.match.test(title)) ?? null;
}

const STOCK_IMAGE_HOSTS =
  /(shutterstock|istockphoto|gettyimages|unsplash|pexels|pixabay|freepik|dreamstime|alamy|adobestock|stock\.adobe|apple\.com|samsung\.com|playstation\.com|amazon\.|m\.media-amazon|aliexpress|alicdn)/i;

interface Hit {
  id: string;
  weight: number;
  reason: string;
  funny: string;
}

export function ruleHits(req: ScamCheckRequest): Hit[] {
  const hits: Hit[] = [];
  const text = `${req.title} ${req.description ?? ""}`;
  const t = text.toLowerCase();

  // 1. Price far below market
  const m = marketPrice(req.title);
  if (m && req.price > 0) {
    const ratio = priceInPkr(req) / m.price;
    if (ratio < 0.35) {
      hits.push({
        id: "price_way_low",
        weight: 45,
        reason: `Price is about ${Math.round((1 - ratio) * 100)}% below the usual price of a used ${m.label} (~Rs ${m.price.toLocaleString("en-PK")}).`,
        funny: `${m.label} itni sasti? Beta, itne mein toh iska dabba bhi nahi aata.`,
      });
    } else if (ratio < 0.6) {
      hits.push({
        id: "price_low",
        weight: 20,
        reason: `Price is well below the usual price of a used ${m.label} (~Rs ${m.price.toLocaleString("en-PK")}).`,
        funny: `Itni discount? Khala ko shak ho raha hai.`,
      });
    }
  }

  // 2. Pay outside escrow / advance / mobile wallet
  if (
    /(pay|payment|send|transfer|bhej).{0,30}(outside|direct|advance|pehle|first)|advance (payment|dena|de do)|easy\s?paisa|jazz\s?cash|bank transfer only|outside (the )?app|whatsapp (pe|par|on) (pay|payment)|token money|booking amount/i.test(
      text,
    )
  ) {
    hits.push({
      id: "pay_outside",
      weight: 40,
      reason: "Asks for payment outside escrow (advance, EasyPaisa/JazzCash or direct transfer). Escrow exists so you never have to do this.",
      funny: "Advance mein EasyPaisa? Na beta na. Pehle code, phir paisa.",
    });
  }

  // 3. Urgency pressure
  if (/(urgent|jaldi|today only|aaj hi|last chance|first come|hurry|abhi lo|limited time|going abroad|leaving country|bahar ja raha)/i.test(t)) {
    hits.push({
      id: "urgency",
      weight: 15,
      reason: "Pushes you to decide fast (\"urgent\", \"today only\", \"leaving the country\"), a classic pressure tactic.",
      funny: "Itni jaldi kis baat ki? Rishta thodi pakka ho raha hai.",
    });
  }

  // 4. New wallet with no history
  const completed = req.sellerRep?.completed ?? 0;
  const lost = req.sellerRep?.disputesLost ?? 0;
  const age = req.sellerAgeDays ?? 0;
  if ((completed === 0 && age < 3) || (completed <= 1 && age < 7)) {
    hits.push({
      id: "new_seller",
      weight: 15,
      reason: completed === 0 ? "Brand-new seller wallet with no completed deals." : `Very new seller: account ${age} day${age === 1 ? "" : "s"} old with only ${completed} completed deal${completed === 1 ? "" : "s"}.`,
      funny: `Kal paida hua account aur aaj ${m?.label ?? "itni qeemti cheez"} bech raha hai? Wah.`,
    });
  }
  if (lost >= 2 || (lost >= 1 && lost >= completed)) {
    hits.push({
      id: "disputes_lost",
      weight: 25,
      reason: `Seller has lost ${lost} dispute${lost === 1 ? "" : "s"} against ${completed} completed deal${completed === 1 ? "" : "s"}.`,
      funny: `Panchayat ne pehle bhi ${lost} dafa pakda hai isko.`,
    });
  }

  // 5. Vague condition / too short description
  const desc = (req.description ?? "").trim();
  if (desc.length < 25 || /(as is|no questions|no return|no refunds?|no warranty|condition (ok|fine|good|theek)\b|bas chal raha)/i.test(desc)) {
    hits.push({
      id: "vague",
      weight: 10,
      reason: "Details are vague: no clear description of exactly what you get, the region, or any guarantee.",
      funny: "\"Condition theek hai\"? Khala ko details chahiye, kahaniyan nahi.",
    });
  }

  // 5b. "Lifetime" subscriptions and shared logins don't exist legitimately
  if (/(lifetime|forever|life ?time|unlimited).{0,40}(netflix|spotify|premium|subscription|account)|(netflix|spotify|premium|subscription|account).{0,40}(lifetime|forever|no monthly)/i.test(t)) {
    hits.push({
      id: "lifetime_sub",
      weight: 25,
      reason: "\"Lifetime\" subscription accounts are always shared or stolen logins; they get taken back within days.",
      funny: "Lifetime Netflix? Beta, lifetime to sirf Khala ki naseehat hoti hai.",
    });
  }

  // 5c. Shared family/team plan slots: the seller controls the plan and can remove you
  if (/(family (slot|plan|invite)|team (seat|invite)|shared plan)/i.test(t) && (req.sellerRep?.completed ?? 0) < 3) {
    hits.push({
      id: "shared_slot",
      weight: 20,
      reason: "A slot in someone else's family or team plan: the seller can remove you later, and this seller has very few completed deals. Use a long check window.",
      funny: "Family slot? Khala ke family WhatsApp group se bhi log nikaal diye jaate hain.",
    });
  }

  // 6. "Brand new sealed" at a used/low price
  if (/(brand new|box pack|sealed (pack|box)|non[- ]?pta.*new)/i.test(t) && m && priceInPkr(req) / m.price < 0.6) {
    hits.push({
      id: "new_too_cheap",
      weight: 10,
      reason: "Claims brand new / sealed but priced far below even used ones.",
      funny: "Box pack bhi aur aadhi qeemat bhi? Jaadu hai kya?",
    });
  }

  // 7. Stock / marketing images
  const imgs = req.imageUrls ?? [];
  if (imgs.length > 0 && imgs.every((u) => STOCK_IMAGE_HOSTS.test(u))) {
    hits.push({
      id: "stock_images",
      weight: 20,
      reason: "Photos look like stock or official product images, not pictures of the actual item.",
      funny: "Yeh tasveer toh Apple ki website se uthayi hai. Asli phone dikhao!",
    });
  }

  // 8. Inconsistent seller info (city/name in description differ from profile)
  const city = req.sellerInfo?.city?.trim();
  if (city) {
    const cities = ["karachi", "lahore", "islamabad", "rawalpindi", "peshawar", "quetta", "multan", "faisalabad", "hyderabad", "sialkot", "gujranwala", "topi"];
    const mentioned = cities.filter((c) => t.includes(c));
    if (mentioned.length > 0 && !mentioned.includes(city.toLowerCase())) {
      hits.push({
        id: "inconsistent_seller",
        weight: 15,
        reason: `Seller profile says ${city}, but the listing mentions ${mentioned.map(cap).join("/")}.`,
        funny: `Profile mein ${city}, listing mein ${cap(mentioned[0])}. Beta, rehte kahan ho?`,
      });
    }
  }
  const name = req.sellerInfo?.name?.trim();
  const nameInDesc = /(?:i am|my name is|mera naam|contact)\s+([A-Z][a-z]+)/.exec(req.description ?? "");
  if (name && nameInDesc && !name.toLowerCase().includes(nameInDesc[1].toLowerCase())) {
    hits.push({
      id: "inconsistent_name",
      weight: 15,
      reason: `Seller name on profile (${name}) doesn't match the name in the listing (${nameInDesc[1]}).`,
      funny: `Naam ${name} hai ya ${nameInDesc[1]}? Khala confuse ho gayi.`,
    });
  }

  return hits;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function verdictFor(score: number): Verdict {
  if (score >= 60) return "likely_scam";
  if (score >= 30) return "caution";
  return "safe";
}

const SAFE_FUNNY = [
  "Khala Shak ne check kiya... sab theek lag raha hai. Phir bhi escrow se hi lena!",
  "Imaandar lagta hai. Khala approve karti hain ✅",
  "Price theek, seller purana, details poori. Khala khush hui.",
];

export function rulesCheck(req: ScamCheckRequest): ScamCheckResponse {
  const hits = ruleHits(req).sort((a, b) => b.weight - a.weight);
  const raw = hits.reduce((s, h) => s + h.weight, 5);
  // Good history lowers risk a bit.
  const completed = req.sellerRep?.completed ?? 0;
  const bonus = Math.min(15, completed * 3);
  const score = clamp(Math.round(raw - bonus), 0, 100);
  const verdict = verdictFor(score);

  const reasons = hits.slice(0, 3).map((h) => h.reason);
  const funnyReasons = hits.slice(0, 3).map((h) => h.funny);
  if (reasons.length === 0) {
    reasons.push("Price is in a normal range and nothing in the listing looks suspicious.");
    funnyReasons.push("Kuch ghalat nahi mila. Khala hairaan hain.");
  }

  const funnyLine =
    verdict === "likely_scam"
      ? hits[0]?.funny ?? "Fraudia alert! Khala ka BP high ho gaya 🧱"
      : verdict === "caution"
        ? `Thora sambhal ke, beta. ${hits[0]?.funny ?? ""}`.trim()
        : SAFE_FUNNY[hash(req.title) % SAFE_FUNNY.length];

  return { score, verdict, reasons, funnyReasons, funnyLine, source: "rules" };
}

export function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}
