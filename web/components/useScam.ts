"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app";
import { buildRequest, scamCheck } from "@/lib/scamCheck";
import type { ScamCheckResponse } from "@/lib/ai/types";
import type { DealView } from "@/lib/types";

export function useScam(deal?: DealView | null) {
  const { engine } = useApp();
  const [res, setRes] = useState<ScamCheckResponse | null>(null);
  const key = deal ? `${engine.mode}:${deal.id}:${deal.title}` : "";
  useEffect(() => {
    if (!deal) return;
    let live = true;
    (async () => {
      const rep = await engine.reputation(deal.seller).catch(() => undefined);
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
