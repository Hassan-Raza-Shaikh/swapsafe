"use client";
import type { Address } from "viem";
import { useApp } from "@/lib/app";
import { State, type DealView } from "@/lib/types";
import { AddrLink } from "./ui";

export default function JuryPanel({ deal, jurors, votes, reason }: { deal: DealView; jurors: Address[]; votes: number[]; reason?: string }) {
  const { t, theme } = useApp();
  const resolved = deal.state === State.Refunded || (deal.state === State.Released && votes.some(Boolean));
  const refund = deal.state === State.Refunded;
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between bg-ink px-4 py-3 text-card">
        <div className="display font-bold">⚖️ {t("jury")}</div>
        <div className="text-xs opacity-80">{deal.votesRefund + deal.votesRelease}/3 votes · 2 decide</div>
      </div>
      <div className="space-y-4 p-4">
        {reason && <p className="rounded-xl bg-bad/10 p-3 text-sm"><b>Buyer:</b> “{reason}”</p>}
        <p className="text-xs text-muted">{t("disputeHint")}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {jurors.map((j, i) => {
            const v = votes[i] || 0;
            return (
              <div key={i} className={`rounded-xl border p-3 text-center transition ${v === 1 ? "border-good bg-good/10" : v === 2 ? "border-warn bg-warn/10" : "border-line"}`}>
                <div className="text-3xl">{v === 0 ? (theme === "funny" ? "🧔" : "👤") : v === 1 ? "💸" : "💼"}</div>
                <div className="mt-1 text-xs font-semibold">{t("juror")} {i + 1}</div>
                <div className="mt-0.5"><AddrLink address={j} profile={false} /></div>
                <div className={`mt-2 text-xs font-semibold ${v === 1 ? "text-good" : v === 2 ? "text-warn" : "text-muted"}`}>
                  {v === 0 ? (resolved ? "Not needed" : <span className="pulse-dot">{t("waitingVote")}</span>) : v === 1 ? t("votedRefund") : t("votedRelease")}
                </div>
              </div>
            );
          })}
        </div>
        {resolved && (
          <div className={`pop rounded-xl p-4 text-center font-bold display text-lg ${refund ? "bg-good/15 text-good" : "bg-warn/15 text-warn"}`}>
            {refund ? t("verdictRefund") : t("verdictRelease")}
          </div>
        )}
      </div>
    </div>
  );
}
