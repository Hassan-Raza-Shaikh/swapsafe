"use client";
import { useApp } from "@/lib/app";
import { SWAPSAFE_ADDRESS, addrUrl } from "@/lib/config";

export default function Footer() {
  const { t, engine } = useApp();
  return (
    <footer className="border-t-[3px] border-ink bg-ink px-4 py-6 text-canvas sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="opacity-80">{t("footer")}</span>
        {engine.mode === "live" ? (
          <a className="font-bold text-blush underline-offset-2 hover:underline" href={addrUrl(SWAPSAFE_ADDRESS)} target="_blank" rel="noreferrer">
            SwapSafe contract ↗
          </a>
        ) : (
          <span className="opacity-80">Contracts: Solidity on Avalanche C-Chain (Fuji)</span>
        )}
      </div>
    </footer>
  );
}
