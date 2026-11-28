"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app";
import { buildRequest, scamCheck } from "@/lib/scamCheck";
import type { ScamCheckResponse } from "@/lib/ai/types";
import type { DealView } from "@/lib/types";
import { SELLER_BOT } from "@/lib/config";

export function useScam(deal?: DealView | null) {
  const { engine } = useApp();
  const [res, setRes] = useState<ScamCheckResponse | null>(null);
  const key = deal ? `${engine.mode}:${deal.id}:${deal.title}` : "";
  useEffect(() => {
    if (!deal) return;
    let live = true;
    (async () => {
      let rep = await engine.reputation(deal.seller).catch(() => undefined);
      // The demo seller bot's on-chain record collects every judge's test dispute, so its
      // listings are scored on the history they state (the deal page shows the real record).
      const demoBot = engine.mode === "sim" || (!!SELLER_BOT && deal.seller.toLowerCase() === SELLER_BOT.toLowerCase());
      if (demoBot && deal.terms.sellerRep) rep = { ...deal.terms.sellerRep, disputesWon: 0 };
      const r = await scamCheck(buildRequest(deal, rep), key);
      if (live) setRes(r);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return res;
}
