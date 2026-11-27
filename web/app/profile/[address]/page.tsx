"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { useApp } from "@/lib/app";
import type { DealView, Rep } from "@/lib/types";
import DealCard from "@/components/DealCard";
import { AddrLink } from "@/components/ui";

export default function Profile({ params }: { params: { address: Address } }) {
  const { t, engine } = useApp();
  const [rep, setRep] = useState<Rep | null>(null);
  const [deals, setDeals] = useState<DealView[]>([]);
  const a = params.address;
  useEffect(() => {
    engine.reputation(a).then(setRep).catch(() => {});
    engine.listDeals().then((ds) => setDeals(ds.filter((d) => [d.seller, d.buyer].some((x) => x.toLowerCase() === a.toLowerCase())))).catch(() => {});
  }, [engine, a]);
  const badge = !rep ? null : rep.disputesLost > 0 ? t("flagged") : rep.completed >= 3 ? t("trusted") : t("newSeller");
  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-muted hover:text-ink">← {t("backToListings")}</Link>
      <div className="card p-6">
        <div className="text-sm text-muted">{t("profile")}</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="display mono text-xl font-bold break-all">{a}</h1>
          <AddrLink address={a} profile={false} />
        </div>
        {badge && <div className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${rep!.disputesLost > 0 ? "bg-bad/10 text-bad" : rep!.completed >= 3 ? "bg-good/10 text-good" : "bg-line text-muted"}`}>{badge}</div>}
        <div className="mt-5 grid grid-cols-3 gap-3">
          {([["completed", rep?.completed], ["disputesWon", rep?.disputesWon], ["disputesLost", rep?.disputesLost]] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-bg p-4 text-center">
              <div className="display text-3xl font-bold">{v ?? "–"}</div>
              <div className="text-xs text-muted">{t(k)}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-muted">Stored in the SwapSafe contract and tied to this wallet. It can't be deleted, and a new wallet starts at zero trust.</p>
      </div>
      {deals.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{deals.map((d) => <DealCard key={d.id} deal={d} />)}</div>}
    </div>
  );
}
