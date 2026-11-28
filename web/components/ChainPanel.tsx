"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { formatEther, type Hex } from "viem";
import { useApp } from "@/lib/app";
import { State, type DealView, type TLEvent, type TxInfo, type TxStage } from "@/lib/types";
import { TxLink } from "./ui";

export type Tracked = { label: string; stage: TxStage; hash?: Hex; t0: number; t1?: number; error?: string };

const FN: Record<string, string> = {
  pay: "pay()",
  dispute: "dispute()",
  accept: "accept()",
  cancel: "cancel()",
  claim: "claimAfterTimeout()",
};
const EVENT: Partial<Record<TLEvent["kind"], [string, string]>> = {
  Created: ["createDeal()", "the seller"],
  Paid: ["pay()", "the buyer"],
  Shipped: ["markShipped()", "the seller bot"],
  Disputed: ["dispute()", "the buyer"],
  Voted: ["vote()", "a juror"],
  Refunded: ["refund (automatic)", "the contract itself"],
  Released: ["release to seller", "the contract"],
  Cancelled: ["cancel()", "the seller"],
  Reverted: ["accept() by the seller", "the scammer seller"],
};
const ORDER: TxStage[] = ["checking", "signing", "sent", "confirmed"];

const tiny = (wei: bigint) => {
  const v = Number(formatEther(wei));
  return v === 0 ? "0" : v < 0.0001 ? v.toExponential(1) : v.toFixed(5);
};

/** Shows what the blockchain is doing: each transaction's journey into a block, and live contract state. */
export default function ChainPanel({ deal, tracked, events }: { deal: DealView; tracked: Tracked | null; events: TLEvent[] }) {
  const { engine } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const [head, setHead] = useState<{ block: bigint; escrow: bigint } | null>(null);
  const [info, setInfo] = useState<TxInfo | null>(null);

  // Latest transaction: the one you just sent, or the newest one anyone sent on this deal.
  const lastEv = [...events].reverse().find((e) => e.tx || e.kind === "Reverted");
  const useTracked = tracked && (!lastEv?.time || tracked.t0 / 1000 >= (lastEv.time ?? 0) - 2 || tracked.stage !== "confirmed");
  const hash = useTracked ? tracked!.hash : lastEv?.tx;
  const reverted = useTracked ? !!tracked!.error : lastEv?.kind === "Reverted";
  const revertReason = useTracked ? tracked!.error : lastEv?.detail;
  const stage: TxStage = useTracked ? tracked!.stage : "confirmed";
  const [fnName, who] = useTracked ? [FN[tracked!.label] || tracked!.label, "you"] : EVENT[lastEv?.kind ?? "Created"] ?? ["", ""];

  useEffect(() => {
    let live = true;
    const tick = () => {
      if (!box.current?.offsetParent) return; // the hidden phone/desktop twin stays quiet
      engine.chainHead().then((h) => live && setHead(h)).catch(() => {});
    };
    tick();
    const id = setInterval(tick, 3000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);

  useEffect(() => {
    setInfo(null);
    if (!hash || stage !== "confirmed" || !box.current?.offsetParent) return;
    let live = true;
    engine.txInfo(hash).then((i) => live && setInfo(i)).catch(() => {});
    return () => {
      live = false;
    };
  }, [hash, stage, engine]);

  const secs = useTracked && tracked!.t1 ? ((tracked!.t1 - tracked!.t0) / 1000).toFixed(1) : null;
  const steps: [TxStage, string][] = [
    ["checking", "Checked against the contract's rules first"],
    ["signing", who === "you" ? "Signed in your browser with your test wallet's key" : `Signed by ${who}`],
    ["sent", "Sent to the Avalanche Fuji network"],
    ["confirmed", reverted ? "Rejected by the contract" : "Locked into a block, permanent"],
  ];
  const at = ORDER.indexOf(stage);

  return (
    <div ref={box} className="card card-ink overflow-hidden p-5">
      <div className="dots pointer-events-none absolute inset-0 opacity-15" />
      <div className="relative space-y-4 text-canvas">
        <div className="flex items-center justify-between gap-3">
          <span className="anton flex items-center gap-2 text-2xl text-blush"><Icon name="chain" size={24} /> Watch the blockchain</span>
          <span className="chip chip-sm bg-canvas text-ink" title="Newest block on Avalanche Fuji">
            <span className="live-dot" style={{ background: "rgb(var(--mint))" }} /> block {head ? `#${head.block.toString()}` : "…"}
          </span>
        </div>
        <p className="text-[14px] font-semibold text-canvas/85">
          Every button on this page becomes a transaction. A new block is added to the chain every couple of seconds; here is the journey of the latest one.
        </p>

        {fnName ? (
          <div className="rounded-2xl border-[3px] border-canvas/40 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="mono text-sm font-bold text-mustard">{fnName}</span>
              <span className="text-xs font-semibold text-canvas/80">sent by {who}</span>
            </div>
            <ol className="mt-2 space-y-1.5">
              {steps.map(([k, label], i) => {
                const done = i < at || (i === at && stage === "confirmed");
                const active = i === at && stage !== "confirmed";
                const bad = k === "confirmed" && reverted && done;
                return (
                  <li key={k} className={`flex items-center gap-2 text-[14px] font-semibold ${done || active ? "" : "opacity-50"}`}>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs ${bad ? "border-tomato bg-tomato text-ink" : done ? "border-mint bg-mint text-ink" : "border-canvas/60"}`}>
                      {active ? <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-canvas border-t-transparent" /> : bad ? "✕" : done ? "✓" : i + 1}
                    </span>
                    <span>
                      {label}
                      {k === "sent" && hash && (done || active) && <span className="mono ml-1 text-xs text-canvas/70">{hash.slice(0, 10)}…</span>}
                      {k === "confirmed" && done && info && <span className="ml-1 text-mint"> #{info.block.toString()}</span>}
                      {k === "confirmed" && done && secs && <span className="ml-1 text-xs text-canvas/70">({secs} s after you pressed)</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            {reverted && revertReason && (
              <p className="mt-2 rounded-xl bg-tomato px-3 py-2 text-[13px] font-bold text-ink">
                The contract said no: &quot;{revertReason}&quot;. No money moved{hash ? ", but the failed attempt is on the chain for anyone to see" : ""}.
              </p>
            )}
            {info && (
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Fact k="Block" v={`#${info.block.toString()}`} />
                <Fact k="Gas used" v={info.gasUsed.toLocaleString()} />
                <Fact k="Fee paid" v={`${tiny(info.fee)} AVAX`} />
              </div>
            )}
            {hash && <div className="mt-2 [&_*]:!text-blush"><TxLink hash={hash} label="Open this transaction on Snowtrace" /></div>}
          </div>
        ) : null}

        <div className="rounded-2xl bg-canvas p-3 text-ink">
          <div className="eyebrow opacity-80">Read straight from the contract, just now</div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div>
              <div className="anton text-2xl leading-none">{State[deal.state]}</div>
              <div className="text-xs font-semibold">this deal&apos;s state (stored as {deal.state})</div>
            </div>
            <div>
              <div className="anton text-2xl leading-none">{head ? `${Number(formatEther(head.escrow)).toFixed(3)} AVAX` : "…"}</div>
              <div className="text-xs font-semibold">held by the contract for all open deals</div>
            </div>
          </div>
          <p className="mt-2 text-xs font-semibold opacity-80">No database and no company server: this page asks the Avalanche network directly.</p>
        </div>
      </div>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl border-2 border-canvas/40 px-2 py-1.5">
      <div className="text-[11px] font-bold uppercase tracking-wide text-canvas/70">{k}</div>
      <div className="mono text-[13px] font-bold">{v}</div>
    </div>
  );
}
