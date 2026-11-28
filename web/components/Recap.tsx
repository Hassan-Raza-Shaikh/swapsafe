"use client";
import Link from "next/link";
import { useApp } from "@/lib/app";
import type { DealView, TLEvent } from "@/lib/types";
import { State } from "@/lib/types";
import { TxLink } from "./ui";

/** End-of-demo card: what the judge just did, each step with its transaction. */
export default function Recap({ deal, events }: { deal: DealView; events: TLEvent[] }) {
  const { t, engine, theme, setTheme, resetProgress, setAutopilot } = useApp();
  const refunded = deal.state === State.Refunded;
  const pick = (k: TLEvent["kind"]) => events.find((e) => e.kind === k);
  const rows: [string, TLEvent | undefined][] = [
    ["You paid the contract, not the seller", pick("Paid")],
    ["Seller delivered the code and sealed its fingerprint on-chain", pick("Shipped")],
    ...(pick("Reverted") ? ([["The seller tried to grab the money early. The contract refused", pick("Reverted")]] as [string, TLEvent | undefined][]) : []),
    ...(pick("Disputed")
      ? ([
          ["You opened the code, proved it matched the seal and was already used, and disputed", pick("Disputed")],
          ["Random jurors checked the proof and voted on-chain", events.filter((e) => e.kind === "Voted").slice(-1)[0]],
        ] as [string, TLEvent | undefined][])
      : []),
    [refunded ? "The contract refunded you by itself" : "The contract paid the seller", pick(refunded ? "Refunded" : "Released")],
  ];
  return (
    <div className="card card-teal pop overflow-hidden p-5 sm:p-6">
      <div className="stripes pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative">
        <div className="eyebrow text-blush">That's the whole product</div>
        <h3 className="anton mt-1 text-4xl leading-none">{refunded ? "Scam stopped." : "Deal done."}</h3>
        <ol className="mt-4 space-y-2">
          {rows.map(([label, e], i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="anton grid h-8 w-8 shrink-0 place-items-center rounded-full border-[3px] border-canvas text-sm">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 text-[15px] font-semibold">{label}</span>
              {e?.tx && <span className="[&_*]:!text-canvas"><TxLink hash={e.tx} label="tx" /></span>}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[14px] font-semibold text-canvas/85">
          No company held the money at any point. {engine.mode === "live" ? "Every step above is a real Avalanche Fuji transaction." : "On the live site every step is a real Avalanche Fuji transaction."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/profile/${deal.seller}`} className="btn btn-blush text-sm">See the seller's record</Link>
          <Link href="/#listings" className="btn btn-ghost text-sm">Try another deal</Link>
          <button
            className="btn btn-ghost text-sm"
            onClick={() => {
              setTheme(theme === "funny" ? "serious" : "funny");
              resetProgress();
              setAutopilot(true);
            }}
          >
            ▶ {theme === "funny" ? "Replay in serious mode" : "Replay in fun mode (Pakka Deal)"}
          </button>
        </div>
      </div>
    </div>
  );
}
