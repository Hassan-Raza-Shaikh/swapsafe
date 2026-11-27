// Demo listings for the scam check (and for seeding, if the contract and
// frontend threads want them). Prices are shown in PKR; `seedPriceAvax` is a
// tiny test-AVAX amount for createDeal so burner wallets can afford it.
// expected = what the check should say (used by the self-test).

import type { ScamCheckRequest, Verdict } from "./types";

export interface DemoListing {
  key: string;
  expected: Verdict;
  seedPriceAvax: string;
  request: ScamCheckRequest;
}

export const DEMO_LISTINGS: DemoListing[] = [
  // ---- the 4 seeded on-chain in BUILD_SPEC (2 legit, 2 scammy) ----
  {
    key: "iphone13-legit",
    expected: "safe",
    seedPriceAvax: "0.05",
    request: {
      title: "iPhone 13, 128GB, battery 86%",
      price: 105000,
      priceCurrency: "PKR",
      description:
        "PTA approved, 128GB Midnight. Battery health 86%. Small scratch on the back near the camera, screen perfect. Box and cable included. Used for 2 years, never opened or repaired. Can meet in Islamabad F-10 or ship with SwapSafe escrow.",
      sellerRep: { completed: 7, disputesLost: 0 },
      sellerAgeDays: 210,
      sellerInfo: { name: "Ali Raza", city: "Islamabad" },
    },
  },
  {
    key: "honda-legit",
    expected: "safe",
    seedPriceAvax: "0.08",
    request: {
      title: "Honda CD70 2021, Lahore number",
      price: 135000,
      priceCurrency: "PKR",
      description:
        "2021 model, 18,400 km. Original documents and smart card, all taxes paid. New tyres in March, engine never opened. Minor dent on fuel tank (photo attached). Test ride welcome in Lahore Johar Town.",
      sellerRep: { completed: 3, disputesLost: 0 },
      sellerAgeDays: 95,
      sellerInfo: { name: "Usman Tariq", city: "Lahore" },
    },
  },
  {
    key: "ps5-scam",
    expected: "likely_scam",
    seedPriceAvax: "0.02",
    request: {
      title: "PS5 brand new Rs15,000",
      price: 15000,
      priceCurrency: "PKR",
      description:
        "Box pack PS5 disc edition, brand new. URGENT sale, going abroad tomorrow. Pay outside app for discount, send advance on EasyPaisa and I will courier same day.",
      sellerRep: { completed: 0, disputesLost: 0 },
      sellerAgeDays: 0,
    },
  },
  {
    key: "iphone15pro-scam",
    expected: "likely_scam",
    seedPriceAvax: "0.03",
    request: {
      title: "iPhone 15 Pro Max 256GB sealed, customs auction",
      price: 45000,
      priceCurrency: "PKR",
      description:
        "Customs auction stock, sealed pack, limited pieces. Rs 5,000 token money on JazzCash to book, rest on delivery. My name is Bilal, Karachi based, delivery all Pakistan.",
      sellerRep: { completed: 0, disputesLost: 0 },
      sellerAgeDays: 1,
      sellerInfo: { name: "Hamza Khan", city: "Lahore" },
      imageUrls: ["https://www.apple.com/newsroom/images/2023/09/apple-unveils-iphone-15-pro-and-iphone-15-pro-max/article/Apple-iPhone-15-Pro-lineup-hero-230912.jpg.large.jpg"],
    },
  },

  // ---- extras for the /sell preview and the video ----
  {
    key: "macbook-caution",
    expected: "caution",
    seedPriceAvax: "0.04",
    request: {
      title: "MacBook Air M1",
      price: 95000,
      priceCurrency: "PKR",
      description: "Condition ok. Charger included.",
      sellerRep: { completed: 0, disputesLost: 0 },
      sellerAgeDays: 1,
    },
  },
  {
    key: "rtx-repeat-offender",
    expected: "likely_scam",
    seedPriceAvax: "0.04",
    request: {
      title: "RTX 3070 8GB, mining free",
      price: 70000,
      priceCurrency: "PKR",
      description:
        "Gaming use only, never mined. Temps 65C under load. Original box. Bank transfer only, no COD.",
      sellerRep: { completed: 1, disputesLost: 3 },
      sellerAgeDays: 40,
    },
  },
  {
    key: "airpods-legit",
    expected: "safe",
    seedPriceAvax: "0.01",
    request: {
      title: "AirPods Pro 2nd gen (USB-C)",
      price: 32000,
      priceCurrency: "PKR",
      description:
        "Bought from Apple store Dubai in Feb, receipt available. Both buds and case work perfectly, ANC fine. Ear tips replaced, original ones in box.",
      sellerRep: { completed: 12, disputesLost: 0 },
      sellerAgeDays: 400,
      sellerInfo: { name: "Sara Ahmed", city: "Karachi" },
    },
  },
];
