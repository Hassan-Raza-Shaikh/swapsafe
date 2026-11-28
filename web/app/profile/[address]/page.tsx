"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { useApp } from "@/lib/app";
import type { DealView, Rep } from "@/lib/types";
import DealCard from "@/components/DealCard";
import { AddrLink } from "@/components/ui";

export default function Profile({ params }: { params: { address: Address } }) {
  const { t, engine, address: me, balance } = useApp();
  const [rep, setRep] = useState<Rep | null>(null);
  const [deals, setDeals] = useState<DealView[]>([]);
  const a = params.address;
  useEffect(() => {
    let live = true;
    engine.reputation(a).then((r) => live && setRep(r)).catch(() => {});
    engine.listDeals().then((ds) => live && setDeals(ds.filter((d) => (d.terms.kind === "digital" || d.buyer.toLowerCase() === a.toLowerCase()) && [d.seller, d.buyer].some((x) => x.toLowerCase() === a.toLowerCase())))).catch(() => {});
    return () => {
      live = false;
    };
  }, [engine, a]);
  const badge = !rep ? null : rep.disputesLost > 0 ? t("flagged") : rep.completed >= 3 ? t("trusted") : t("newSeller");
  return (
    <div className="space-y-6">
      <Link href="/" className="btn btn-ghost !py-1.5 text-sm">← {t("backToListings")}</Link>
      <div className="card card-canvas p-6">
        <div className="anton text-4xl">{t("profile")}</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="mono break-all text-base font-bold">{a}</h1>
          {engine.mode === "live" && <AddrLink address={a} profile={false} />}
        </div>
        {me && me.toLowerCase() === a.toLowerCase() && (
          <p className="mt-3 rounded-2xl border-[3px] border-ink bg-blush p-3 text-sm font-bold">
            This is your test wallet. Its key lives only in this browser{balance !== null ? `, balance ${(Number(balance) / 1e18).toFixed(3)} AVAX` : ""}.
          </p>
        )}
        {badge && <div className="mt-4"><span className={`stamp ${rep!.disputesLost > 0 ? "bg-tomato" : rep!.completed >= 3 ? "bg-mint" : "bg-blush"}`}>{badge}</span></div>}
        <div className="mt-5 grid grid-cols-3 gap-3">
          {([["completed", rep?.completed], ["disputesWon", rep?.disputesWon], ["disputesLost", rep?.disputesLost]] as const).map(([k, v]) => (
            <div key={k} className={`card !shadow-hard-sm p-4 text-center ${k === "completed" ? "card-mint" : k === "disputesWon" ? "card-blush" : v ? "card-tomato" : "card-mist"}`}>
              <div className="anton text-5xl">{v ?? "–"}</div>
              <div className="text-xs font-bold">{t(k)}</div>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm font-semibold opacity-80">Stored in the SwapSafe contract and tied to this wallet. It can't be deleted, and a new wallet starts at zero trust.</p>
      </div>
      {deals.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{deals.map((d, i) => <DealCard key={d.id} deal={d} index={i} />)}</div>}
    </div>
  );
}
