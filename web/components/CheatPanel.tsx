"use client";
import { useState } from "react";
import { useApp } from "@/lib/app";
import type { CheatResult, DealView } from "@/lib/types";
import { Spinner, TxLink } from "./ui";

export default function CheatPanel({ deal, onResult }: { deal: DealView; onResult?: (r: CheatResult) => void }) {
  const { t, engine, mark, theme } = useApp();
  const [busy, setBusy] = useState<"accept" | "claim" | null>(null);
  const [res, setRes] = useState<CheatResult | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const go = async (kind: "accept" | "claim") => {
    setBusy(kind);
    setErr(null);
    setRes(null);
    try {
      const r = await engine.botCheat(deal.id, kind);
      setRes(r);
      mark("cheated");
      onResult?.(r);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="card card-blush overflow-hidden">
      <div className="stripes pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative space-y-3 p-5">
        <div className="anton flex items-center gap-2 text-2xl">
          <span aria-hidden>{theme === "funny" ? "🦹" : "🕵️"}</span> {t("sellerMode")}
        </div>
        <p className="text-[15px] font-semibold">{t("sellerModeHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-dark text-sm" disabled={!!busy} onClick={() => go("accept")}>
            {busy === "accept" ? <Spinner /> : "💰"} {t("withdrawEarly")}
          </button>
          <button className="btn btn-ghost text-sm" disabled={!!busy} onClick={() => go("claim")}>
            {busy === "claim" ? <Spinner /> : "⏱️"} {t("claimEarly")}
          </button>
        </div>
        {res && (
          <div className="shake rounded-2xl border-[3px] border-ink bg-tomato p-4">
            <div className="anton text-2xl">🚫 {t("blocked")}</div>
            <div className="mono mt-1 text-sm font-bold">revert(&quot;{res.reason}&quot;)</div>
            <p className="mt-1 text-[13px] font-semibold">{t("blockedSub")}</p>
            <div className="mt-1"><TxLink hash={res.hash} label="See the failed transaction" /></div>
          </div>
        )}
        {err && <p className="text-sm font-bold text-bad">{err}</p>}
      </div>
    </div>
  );
}
