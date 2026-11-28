"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { useApp } from "@/lib/app";
import type { CheatResult, DealView } from "@/lib/types";
import { Spinner, TxLink } from "./ui";

const RULES: Record<string, string> = {
  "Only buyer": "function accept(uint256 dealId) external {\n  require(msg.sender == d.buyer, \"Only buyer\");\n  ...\n}\n// and there is no withdraw() function at all",
  "Inspection window open": "function claimAfterTimeout(uint256 dealId) external {\n  require(block.timestamp > d.shippedAt + d.inspectWindow,\n          \"Inspection window open\");\n  ...\n}",
  "Not shipped": "require(d.state == State.Shipped, \"Not shipped\");",
};

export default function CheatPanel({ deal, onResult, auto }: { deal: DealView; onResult?: (r: CheatResult) => void; auto?: boolean }) {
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

  // Autopilot: play the scammer once, a few seconds after the code is delivered.
  const box = useRef<HTMLDivElement>(null);
  const autoRan = useRef(false);
  useEffect(() => {
    // The deal page renders this panel twice (phone and desktop layouts); only the visible one acts.
    if (!auto || autoRan.current || !box.current?.offsetParent) return;
    const a = setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 1500);
    const b = setTimeout(() => {
      autoRan.current = true;
      go("accept");
    }, 3500);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  return (
    <div ref={box} className="card card-blush scroll-mt-24 overflow-hidden">
      <div className="stripes pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative space-y-3 p-5">
        <div className="anton flex items-center gap-2 text-2xl">
          <Icon name="mask" size={24} /> {t("sellerMode")}
        </div>
        <p className="text-[15px] font-semibold">{t("sellerModeHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-dark text-sm" disabled={!!busy} onClick={() => go("accept")}>
            {busy === "accept" ? <Spinner /> : <Icon name="wallet" />} {t("withdrawEarly")}
          </button>
          <button className="btn btn-ghost text-sm" disabled={!!busy} onClick={() => go("claim")}>
            {busy === "claim" ? <Spinner /> : <Icon name="timer" />} {t("claimEarly")}
          </button>
        </div>
        {res && (
          <div className="shake rounded-2xl border-[3px] border-ink bg-tomato p-4">
            <div className="anton flex items-center gap-2 text-2xl"><Icon name="ban" size={24} /> {t("blocked")}</div>
            <div className="mono mt-1 text-sm font-bold">revert(&quot;{res.reason}&quot;)</div>
            <p className="mt-1 text-[13px] font-semibold">{t("blockedSub")}</p>
            <div className="mt-3 rounded-xl border-[3px] border-ink bg-ink p-3 text-canvas">
              <div className="eyebrow text-blush">{t("ruleThatBlocked")}</div>
              <pre className="mono mt-1 overflow-x-auto whitespace-pre text-[12px] leading-relaxed">{RULES[res.reason] || RULES["Only buyer"]}</pre>
            </div>
            <div className="mt-1"><TxLink hash={res.hash} label="See the failed transaction" /></div>
          </div>
        )}
        {err && <p className="text-sm font-bold text-bad">{err}</p>}
      </div>
    </div>
  );
}
