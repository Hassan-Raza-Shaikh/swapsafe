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
    <div className="card overflow-hidden border-dashed border-bad/50">
      <div className="flex items-center gap-2 bg-bad/10 px-4 py-3 font-semibold text-bad">
        <span>{theme === "funny" ? "🦹" : "🕵️"}</span> {t("sellerMode")}
      </div>
      <div className="space-y-3 p-4">
        <p className="text-sm text-muted">{t("sellerModeHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-dark text-sm" disabled={!!busy} onClick={() => go("accept")}>
            {busy === "accept" ? <Spinner /> : "💰"} {t("withdrawEarly")}
          </button>
          <button className="btn btn-ghost text-sm" disabled={!!busy} onClick={() => go("claim")}>
            {busy === "claim" ? <Spinner /> : "⏱️"} {t("claimEarly")}
          </button>
        </div>
        {res && (
          <div className="shake rounded-xl border border-bad/40 bg-bad/10 p-3">
            <div className="font-bold text-bad">🚫 {t("blocked")}</div>
            <div className="mono mt-1 text-sm">revert: “{res.reason}”</div>
            <p className="mt-1 text-xs text-muted">{t("blockedSub")}</p>
            <div className="mt-1"><TxLink hash={res.hash} label="See the failed transaction" /></div>
          </div>
        )}
        {err && <p className="text-sm text-bad">{err}</p>}
      </div>
    </div>
  );
}
