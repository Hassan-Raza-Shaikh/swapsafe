"use client";
import { useState } from "react";
import { useApp } from "@/lib/app";

const FAUCET = "https://core.app/tools/testnet-faucet/?subnet=c&token=c";

/** Shown only if auto-funding the test wallet failed: hand the judge a manual way forward. */
export default function FundBanner() {
  const { fundError, address, getStarted, funding } = useApp();
  const [copied, setCopied] = useState(false);
  if (!fundError || !address) return null;
  return (
    <div className="border-b-[3px] border-ink bg-tomato px-4 py-3 text-sm font-bold sm:px-8" role="alert">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2">
        <span>Couldn&apos;t top up your test wallet automatically ({fundError.slice(0, 80)}).</span>
        <a className="btn btn-dark !py-1 text-xs" href={FAUCET} target="_blank" rel="noreferrer">Get free test AVAX ↗</a>
        <button
          className="btn btn-ghost !py-1 text-xs"
          onClick={() => navigator.clipboard?.writeText(address).then(() => setCopied(true)).catch(() => {})}
        >
          {copied ? "Address copied ✓" : "Copy my wallet address"}
        </button>
        <button className="underline underline-offset-2" disabled={funding} onClick={() => getStarted()}>{funding ? "Trying…" : "Try again"}</button>
      </div>
    </div>
  );
}
