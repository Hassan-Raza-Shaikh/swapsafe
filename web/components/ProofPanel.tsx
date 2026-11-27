"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/app";
import { addrUrl, FAUCET_ADDRESS, SWAPSAFE_ADDRESS } from "@/lib/config";
import { avax, short } from "./ui";

type Stats = { deals: number; jurors: number; locked: bigint; completed: number };

/** Live numbers read straight from the contract, plus where to verify it. */
export default function ProofPanel() {
  const { engine, t } = useApp();
  const [st, setSt] = useState<Stats | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => engine.stats().then((x) => live && setSt(x)).catch(() => {});
    load();
    const id = setInterval(load, 10000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);
  const tiles: [string, string, string][] = [
    ["Deals on-chain", st ? String(st.deals) : "–", "card-blush"],
    ["Locked in escrow now", st ? avax(st.locked) : "–", "card-mint"],
    ["Settled by the contract", st ? String(st.completed) : "–", "card-mustard"],
    ["Staked jurors", st ? String(st.jurors) : "–", "card-canvas"],
  ];
  return (
    <section>
      <h2 className="anton mb-2 text-4xl sm:text-5xl">{t("contractProof")}</h2>
      <p className="mb-5 max-w-2xl font-semibold opacity-80">
        These numbers are read live from the SwapSafe smart contract{engine.mode === "sim" ? " (simulated until the Fuji deploy lands)" : " on Avalanche Fuji"}. No database, no admin panel.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([k, v, f]) => (
          <div key={k} className={`card ${f} p-5 !shadow-hard-sm`}>
            <div className="anton text-4xl leading-none">{v}</div>
            <div className="mt-1 text-sm font-bold">{k}</div>
          </div>
        ))}
      </div>
      {engine.mode === "live" && (
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <a className="btn btn-ghost !py-1.5" href={addrUrl(SWAPSAFE_ADDRESS)} target="_blank" rel="noreferrer">SwapSafe {short(SWAPSAFE_ADDRESS)} ↗</a>
          <a className="btn btn-ghost !py-1.5" href={addrUrl(FAUCET_ADDRESS)} target="_blank" rel="noreferrer">Faucet {short(FAUCET_ADDRESS)} ↗</a>
        </div>
      )}
    </section>
  );
}
