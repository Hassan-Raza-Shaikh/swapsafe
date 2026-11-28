"use client";
import { useApp } from "@/lib/app";
import Icon, { type IconName } from "./Icon";

type QA = { icon: IconName; q: string; a: string; status: "live" | "v2" | "roadmap"; note?: string };

const QAS: QA[] = [
  {
    icon: "vault",
    q: "Why not just use JazzCash, EasyPaisa or Daraz?",
    a: "Wallet apps move money, they don't hold it for you until the code works. Daraz escrow only works inside Daraz. With SwapSafe no company holds the money: nobody can run off with it, freeze it or lose it, and it works in any chat as a link.",
    status: "live",
  },
  {
    icon: "seal",
    q: "What if the buyer says \"the code didn't work\" but actually used it?",
    a: "The seal proves exactly which code was sent and when. If the issuer shows it was redeemed after the seal, the buyer used it, the jury sees that, and the seller gets paid. Opening a dispute also costs the buyer 0.001 AVAX, refunded only if they win, so lying costs money.",
    status: "live",
    note: "Dispute fee enforced by the contract",
  },
  {
    icon: "ban",
    q: "What if the seller sends a code that's already used?",
    a: "Redeemed before the seal means it was dead when the seller sent it. The seller loses the deal, the buyer is refunded, and the lost dispute stays on the seller's wallet forever. The seller also loses the 10% deposit they locked when listing, split between the buyer and the jurors.",
    status: "live",
    note: "Seller deposit enforced by the contract",
  },
  {
    icon: "user",
    q: "What if the seller takes the account back later?",
    a: "Account deals are held by the contract for 7 days, and nobody, not even the buyer, can release them early. Take the account back inside that week and the buyer disputes with the seal as proof.",
    status: "live",
    note: "7-day account hold enforced by the contract; gift cards use a short window",
  },
  {
    icon: "gavel",
    q: "Can't the seller just bribe the jurors?",
    a: "Jurors are picked at random for each dispute from people who staked AVAX, so nobody knows in advance who will judge. They're only paid when they vote with the majority, and the evidence (seal + redeem time) is public, so a bribed vote stands out.",
    status: "live",
    note: "Random pick from the block hash today; Chainlink VRF on the roadmap",
  },
  {
    icon: "wallet",
    q: "Normal people don't have crypto.",
    a: "They don't need it to try: the site creates a wallet in your browser and funds it automatically. For real money, pay in rupees through JazzCash or EasyPaisa, converted to a rupee-pegged stablecoin behind the scenes.",
    status: "roadmap",
    note: "PKR on-ramp: roadmap",
  },
  {
    icon: "lock",
    q: "Isn't the code public if it's on the blockchain?",
    a: "No. Only its fingerprint (a hash) goes on-chain at delivery, and you can't work out the code from the hash. The code itself is only published if there's a dispute, and by then it's already dead.",
    status: "live",
  },
  {
    icon: "coins",
    q: "How does SwapSafe make money?",
    a: "A 1.5% fee on each completed deal, taken from escrow by the contract. That's less than the cost of one dead gift card, and far cheaper than card-style buyer protection.",
    status: "live",
    note: "1.5% fee taken by the contract on release",
  },
];

const CHIP: Record<QA["status"], string> = { live: "bg-mint", v2: "bg-mustard", roadmap: "bg-canvas" };
const LABEL: Record<QA["status"], string> = { live: "Works today", v2: "Coming in V2", roadmap: "Roadmap" };

export default function WhatIf() {
  const { theme } = useApp();
  return (
    <section id="what-if" className="scroll-mt-24">
      <h2 className="anton text-4xl sm:text-5xl">{theme === "funny" ? "Lekin agar…?" : "But what if…?"}</h2>
      <p className="mb-5 mt-1 max-w-2xl font-semibold opacity-80">The questions everyone asks, answered straight. Each one says whether it works today or is still on the roadmap.</p>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {QAS.map((x, i) => (
          <details key={i} className="card card-canvas group p-4 !shadow-hard-sm open:bg-white">
            <summary className="flex cursor-pointer list-none items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-[3px] border-ink bg-blush"><Icon name={x.icon} size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-extrabold leading-snug">{x.q}</span>
                <span className={`chip chip-sm mt-1.5 ${CHIP[x.status]}`}>{LABEL[x.status]}</span>
              </span>
              <span className="mt-1 text-xl font-bold transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed">{x.a}</p>
            {x.note && <p className="mt-2 text-[13px] font-bold opacity-70">{x.note}</p>}
          </details>
        ))}
      </div>
    </section>
  );
}
