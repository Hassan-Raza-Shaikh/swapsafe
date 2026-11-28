"use client";
import type { Address } from "viem";
import Icon from "./Icon";
import { useApp } from "@/lib/app";
import { State, type DealView } from "@/lib/types";
import type { Hex } from "viem";
import { secretInReason } from "@/lib/seal";
import { Evidence } from "./SealPanel";
import { AddrLink } from "./ui";

const FILLS = ["card-teal", "card-blush", "card-canvas"];

export default function JuryPanel({ deal, jurors, votes, reason, seal, sealTime = 0 }: { deal: DealView; jurors: Address[]; votes: number[]; reason?: string; seal?: Hex | null; sealTime?: number }) {
  const secret = secretInReason(reason);
  const { t, theme } = useApp();
  const resolved = deal.state === State.Refunded || (deal.state === State.Released && votes.some(Boolean));
  const refund = deal.state === State.Refunded;
  const count = votes.filter(Boolean).length;
  return (
    <div className="card card-ink overflow-hidden">
      <div className="stripes pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="anton flex items-center gap-2 text-3xl text-blush"><Icon name="scale" size={28} /> {t("jury")}</h3>
          <span className="chip chip-sm bg-blush">{count}/3 votes · 2 decide</span>
        </div>
        {reason && <p className="mt-3 rounded-2xl border-[3px] border-canvas/40 bg-canvas/10 p-3 font-semibold">Buyer says: “{reason}”</p>}
        {seal && secret && (
          <div className="mt-3 text-canvas">
            <div className="eyebrow mb-2 text-blush">What the jurors check</div>
            <Evidence secret={secret} seal={seal} sealTime={sealTime} dark />
          </div>
        )}
        <p className="mt-2 text-[13px] font-semibold text-canvas/75">{t("disputeHint")}</p>
        <details className="mt-2 text-[13px] font-semibold text-canvas/80">
          <summary className="cursor-pointer font-bold text-blush">How are jurors picked?</summary>
          <p className="mt-1">
            Anyone can stake 0.01 AVAX to join the juror pool. When a dispute opens, the contract picks 3 of them at random and skips the buyer and seller. Jurors who vote with the majority share a small fee, so honest votes pay. Today the randomness comes from the block hash; Chainlink VRF is next on the roadmap.
          </p>
        </details>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {jurors.map((j, i) => {
            const v = votes[i] || 0;
            const fill = v === 1 ? "card-mint" : v === 2 ? "card-mustard" : FILLS[i];
            return (
              <div key={i} className={`card relative overflow-hidden p-3 text-center !shadow-hard-sm ${fill} ${v ? "pop" : ""}`}>
                <div className="num text-xl">0{i + 1}</div>
                <div className="flex justify-center py-1"><Icon name={v === 0 ? "gavel" : v === 1 ? "refund" : "store"} size={36} /></div>
                <div className="anton mt-1 text-lg">{t("juror")} {i + 1}</div>
                <div><AddrLink address={j} profile={false} /></div>
                <div className="mt-2 text-xs font-bold">
                  {v === 0 ? (resolved ? "Not needed" : <span className="pulse-dot">{t("waitingVote")}</span>) : v === 1 ? t("votedRefund") : t("votedRelease")}
                </div>
              </div>
            );
          })}
        </div>
        {resolved && (
          <div className="mt-5 text-center">
            <span className={`stamp text-2xl ${refund ? "bg-mint text-ink" : "bg-mustard text-ink"}`}>{refund ? t("verdictRefund") : t("verdictRelease")}</span>
            <p className="mt-3 text-[13px] font-semibold text-canvas/75">The contract paid out by itself the moment the second matching vote landed. No admin pressed anything.</p>
          </div>
        )}
      </div>
    </div>
  );
}
