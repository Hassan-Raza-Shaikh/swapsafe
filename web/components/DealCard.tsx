"use client";
import Link from "next/link";
import { useApp } from "@/lib/app";
import { STATE_KEYS, State, type DealView } from "@/lib/types";
import { avax, emojiFor, pkr, RiskBadge } from "./ui";
import { useScam } from "./useScam";

const FILLS = ["card-blush", "card-canvas", "card-teal", "card-mist", "card-ink", "card-mint"];

export default function DealCard({ deal, index = 0 }: { deal: DealView; index?: number }) {
  const { t } = useApp();
  const ai = useScam(deal);
  const sold = deal.state !== State.Listed;
  const fill = FILLS[index % FILLS.length];
  const dark = fill === "card-teal" || fill === "card-ink";
  return (
    <Link
      href={`/deal/${deal.id}`}
      className={`card group fade-up flex flex-col overflow-hidden p-5 transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-.4deg] ${fill} ${sold ? "opacity-75" : ""}`}
      style={{ animationDelay: `${(index % 6) * 0.06}s` }}
    >
      <div className={`${index % 2 ? "dots" : "stripes"} pointer-events-none absolute inset-0 opacity-60`} />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-end gap-2.5">
          <div className="grid h-20 w-20 place-items-center rounded-2xl border-[3px] border-ink bg-white text-5xl">{emojiFor(deal.title, deal.terms.emoji)}</div>
          <span className="num text-2xl">{String(deal.id + 1).padStart(2, "0")}</span>
        </div>
        <div className="ml-auto flex flex-col items-end gap-2">
          <RiskBadge verdict={ai?.verdict} score={ai?.score} loading={!ai} />
          {sold && <span className="chip chip-sm bg-canvas">{t(STATE_KEYS[deal.state])}</span>}
        </div>
      </div>
      <div className="relative mt-4 flex flex-1 flex-col">
        <h3 className="anton text-[28px] leading-[.95]">{deal.title}</h3>
        <p className={`mt-2 line-clamp-2 text-[15px] font-semibold ${dark ? "opacity-80" : "opacity-75"}`}>{deal.terms.description}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            {deal.terms.pricePKR ? <div className="anton text-3xl leading-none">{pkr(deal.terms.pricePKR)}</div> : null}
            <div className="mt-1 text-xs font-bold opacity-70">{avax(deal.price)} test money</div>
          </div>
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] transition-transform duration-300 group-hover:translate-x-1 group-hover:-rotate-12 ${dark ? "border-canvas" : "border-ink"}`} aria-hidden>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
