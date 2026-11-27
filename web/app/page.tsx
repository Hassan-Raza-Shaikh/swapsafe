"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/app";
import type { DealView } from "@/lib/types";
import DealCard from "@/components/DealCard";
import { Spinner } from "@/components/ui";
import { useDemoTargets } from "@/components/Guide";

export default function Home() {
  const { t, engine, getStarted, funding, fundError, address, progress, connectCore } = useApp();
  const [deals, setDeals] = useState<DealView[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [coreErr, setCoreErr] = useState<string | null>(null);
  const router = useRouter();
  const { scam } = useDemoTargets();

  useEffect(() => {
    let live = true;
    const load = () =>
      engine
        .listDeals()
        .then((d) => live && (setDeals(d), setErr(null)))
        .catch((e) => live && setErr(String(e?.shortMessage || e?.message || e)));
    load();
    const id = setInterval(load, 8000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);

  const start = async () => {
    await getStarted();
    if (scam) router.push(`/deal/${scam.id}`);
  };

  return (
    <div className="space-y-8">
      <section className="card relative overflow-hidden p-6 sm:p-10">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-bad/10 px-3 py-1 text-xs font-semibold text-bad">
            {t("statLabel")}
          </div>
          <p className="display mb-6 text-lg font-semibold leading-snug sm:text-xl">
            <span className="text-bad">34%</span> of Facebook Marketplace listings tested by TSB were scams. In Pakistan, only{" "}
            <span className="text-bad">457 of 77,000+</span> cybercrime complaints in early 2026 became registered cases.
          </p>
          <h1 className="display text-3xl font-bold leading-tight sm:text-5xl">{t("heroTitle")}</h1>
          <p className="mt-4 text-muted sm:text-lg">{t("heroSub")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button className="btn btn-primary text-base" onClick={start} disabled={funding}>
              {funding ? <><Spinner /> {t("funding")}</> : progress.wallet ? `${t("funded")} ✓ ${t("g_sawScam")} →` : t("tryBtn")}
            </button>
            {!address && (
              <button className="btn btn-ghost" onClick={() => connectCore().catch((e) => setCoreErr(e?.message || String(e)))}>{t("connectCore")}</button>
            )}
          </div>
          <p className="mt-3 text-sm text-muted">{t("tryHint")}</p>
          {coreErr && <p className="mt-2 text-sm text-bad">{coreErr}</p>}
          {fundError && <p className="mt-2 text-sm text-bad">Funding failed: {fundError}</p>}
          <p className="mt-4 text-xs text-muted">Sources: Sky News / TSB (Jan 2024); Express Tribune (Jun 2026).</p>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="display text-2xl font-bold">{t("listings")}</h2>
            <p className="text-sm text-muted">{t("listingsSub")}</p>
          </div>
        </div>
        {err && <p className="card p-4 text-sm text-bad">Could not reach Avalanche Fuji: {err}</p>}
        {!deals && !err && <div className="flex items-center gap-2 text-muted"><Spinner /> Loading…</div>}
        {deals && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {deals.map((d) => <DealCard key={d.id} deal={d} />)}
          </div>
        )}
      </section>
    </div>
  );
}

