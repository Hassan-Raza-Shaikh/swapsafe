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
    a: "The seal proves exactly which code was sent and when. If the issuer shows it was redeemed after the seal, the buyer used it, the jury sees that, and the seller gets paid. Opening a fake dispute will also cost the buyer a small fee.",
    status: "live",
    note: "Dispute fee: coming in V2",
  },
  {
    icon: "ban",
    q: "What if the seller sends a code that's already used?",
    a: "Redeemed before the seal means it was dead when the seller sent it. The seller loses the deal, the buyer is refunded, and the lost dispute stays on the seller's wallet forever. In V2 the seller also loses a deposit they put down when listing.",
    status: "live",
    note: "Seller deposit: coming in V2",
  },
  {
    icon: "user",
    q: "What if the seller takes the account back later?",
    a: "Accounts and subscription slots get a long check window (7 days for accounts, 30 for shared plans) before the money is released. Take it back inside the window and the buyer disputes with the seal as proof.",
    status: "live",
    note: "Any window length works today (the demo uses 2 minutes); V2 enforces a 7-day minimum for accounts",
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
    status: "v2",
    note: "Fee: coming in V2 (the demo charges nothing)",
  },
];

const CHIP: Record<QA["status"], string> = { live: "bg-mint", v2: "bg-mustard", roadmap: "bg-canvas" };
const LABEL: Record<QA["status"], string> = { live: "Works today", v2: "Coming in V2", roadmap: "Roadmap" };

export default function WhatIf() {
  const { theme } = useApp();
  return (
    <section id="what-if" className="scroll-mt-24">
      <h2 className="anton text-4xl sm:text-5xl">{theme === "funny" ? "Lekin agar…?" : "But what if…?"}</h2>
      <p className="mb-5 mt-1 max-w-2xl font-semibold opacity-80">The questions everyone asks, answered straight. Each one says whether it works today or is coming next.</p>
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
