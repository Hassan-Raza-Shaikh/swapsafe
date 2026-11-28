"use client";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "./Icon";
import { formatEther } from "viem";
import { useApp } from "@/lib/app";

const STEPS: [string, string, string][] = [
  ["pen", "Your browser signs", "Pressing Pay creates a transaction signed with your wallet's private key. Nobody can fake it."],
  ["signal", "The network checks it", "Avalanche nodes run the SwapSafe contract's rules. Break a rule and it's rejected."],
  ["blocks", "It lands in a block", "About every 2 seconds a new block is added. Once your transaction is in, it can't be changed."],
  ["vault", "The contract holds the money", "Not us, not the seller. The code releases it only by its rules."],
];

/** Home-page explainer: what the blockchain actually does, with the live block height ticking. */
export default function ChainStrip() {
  const { engine } = useApp();
  const [head, setHead] = useState<{ block: bigint; escrow: bigint } | null>(null);
  useEffect(() => {
    let live = true;
    const tick = () => engine.chainHead().then((h) => live && setHead(h)).catch(() => {});
    tick();
    const id = setInterval(tick, 3000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);
  return (
    <div className="card card-ink overflow-hidden p-5 sm:p-6">
      <div className="dots pointer-events-none absolute inset-0 opacity-15" />
      <div className="relative text-canvas">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="anton text-3xl text-blush sm:text-4xl">What the blockchain is doing</h2>
          <div className="flex flex-wrap gap-2">
            <span className="chip chip-sm bg-canvas text-ink"><span className="live-dot" style={{ background: "rgb(var(--mint))" }} /> Avalanche block {head ? `#${head.block.toString()}` : "…"}</span>
            <span className="chip chip-sm bg-mustard text-ink">In escrow now: {head ? `${Number(formatEther(head.escrow)).toFixed(3)} AVAX` : "…"}</span>
          </div>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(([icon, title, body], i) => (
            <li key={i} className="rounded-2xl border-[3px] border-canvas/40 p-3">
              <div className="flex items-center gap-2">
                <Icon name={icon as IconName} size={24} />
                <span className="anton text-xl leading-none">{title}</span>
              </div>
              <p className="mt-1.5 text-[14px] font-semibold leading-snug text-canvas/85">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm font-semibold text-canvas/85">During the demo, a <span className="text-blush">Watch the blockchain</span> panel shows each of your transactions going through these steps, with its block number, gas and a Snowtrace link.</p>
      </div>
    </div>
  );
}
