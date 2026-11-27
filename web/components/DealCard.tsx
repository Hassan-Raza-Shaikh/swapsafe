"use client";
import Link from "next/link";
import { useApp } from "@/lib/app";
import { STATE_KEYS, State, type DealView } from "@/lib/types";
import { avax, emojiFor, pkr, RiskBadge } from "./ui";
import { useScam } from "./useScam";

export default function DealCard({ deal }: { deal: DealView }) {
  const { t } = useApp();
  const ai = useScam(deal);
  const sold = deal.state !== State.Listed;
  return (
    <Link href={`/deal/${deal.id}`} className={`card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg ${ai?.verdict === "likely_scam" ? "ring-1 ring-bad/40" : ""}`}>
      <div className="relative grid h-28 place-items-center bg-gradient-to-br from-line/40 to-line/80 text-6xl">
        {emojiFor(deal.title, deal.terms.emoji)}
        {sold && <span className="absolute right-3 top-3 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-medium text-card">{t(STATE_KEYS[deal.state])}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <div className="mb-1"><RiskBadge verdict={ai?.verdict} score={ai?.score} loading={!ai} /></div>
        <h3 className="font-semibold leading-snug">{deal.title}</h3>
        <p className="line-clamp-2 text-sm text-muted">{deal.terms.description}</p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            {deal.terms.pricePKR ? <div className="display text-lg font-bold">{pkr(deal.terms.pricePKR)}</div> : null}
            <div className="text-xs text-muted">{avax(deal.price)} on testnet</div>
          </div>
          <span className="text-sm font-semibold text-brand group-hover:underline">{t("view")} →</span>
        </div>
      </div>
    </Link>
  );
}
