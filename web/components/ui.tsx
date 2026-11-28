"use client";
import Link from "next/link";
import { formatEther, type Address } from "viem";
import { addrUrl, txUrl } from "@/lib/config";
import { useApp } from "@/lib/app";
import type { Verdict } from "@/lib/ai/types";
import type { CopyKey } from "@/lib/theme";

export const short = (a?: string) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const avax = (v: bigint, d = 3) => `${Number(formatEther(v)).toFixed(d).replace(/\.?0+$/, "")} AVAX`;
export const pkr = (n?: number) => (n ? `Rs ${n.toLocaleString("en-PK")}` : "");

export function TxLink({ hash, label = "View on explorer" }: { hash?: string; label?: string }) {
  const { engine } = useApp();
  if (!hash) return null;
  if (engine.mode === "sim")
    return <span className="whitespace-nowrap text-xs font-semibold opacity-60" title={`Simulated tx ${hash}`}>{label === "tx" ? "sim tx" : `tx ${short(hash)} (simulated)`}</span>;
  return (
    <a href={txUrl(hash)} target="_blank" rel="noreferrer" className="text-xs font-bold underline decoration-2 underline-offset-2 hover:text-teal">
      {label} ↗
    </a>
  );
}

export function AddrLink({ address, profile = true }: { address: Address; profile?: boolean }) {
  const { engine } = useApp();
  if (profile) return <Link href={`/profile/${address}`} className="mono text-sm font-bold underline decoration-2 underline-offset-2">{short(address)}</Link>;
  if (engine.mode === "sim") return <span className="mono text-sm">{short(address)}</span>;
  return <a href={addrUrl(address)} target="_blank" rel="noreferrer" className="mono text-sm font-bold underline decoration-2 underline-offset-2">{short(address)} ↗</a>;
}

export function RiskBadge({ verdict, score, loading }: { verdict?: Verdict; score?: number; loading?: boolean }) {
  const { t } = useApp();
  if (loading || !verdict)
    return <span className="chip chip-sm bg-canvas"><span className="pulse-dot h-2 w-2 rounded-full bg-ink" />AI checking</span>;
  const cls = verdict === "safe" ? "bg-mint" : verdict === "caution" ? "bg-mustard" : "bg-tomato";
  return (
    <span className={`chip chip-sm ${cls} text-ink`}>
      {t(`risk_${verdict}` as CopyKey)}
      {typeof score === "number" && <span className="opacity-60">{score}</span>}
    </span>
  );
}

export function Spinner() {
  return <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function emojiFor(title: string, fallback?: string) {
  if (fallback) return fallback;
  const t = title.toLowerCase();
  if (/gift ?card|steam wallet|google play/.test(t)) return "🎁";
  if (/netflix|spotify|subscription/.test(t)) return "📺";
  if (/skin|awp|cs2/.test(t)) return "🔫";
  if (/valorant|pubg|account/.test(t)) return "🎮";
  if (/iphone|samsung|phone|pixel|redmi/.test(t)) return "📱";
  if (/ps5|playstation|xbox|console/.test(t)) return "🎮";
  if (/macbook|laptop|dell|hp /.test(t)) return "💻";
  if (/honda|bike|cd70|motorcycle|yamaha/.test(t)) return "🏍️";
  if (/car|corolla|civic|suzuki/.test(t)) return "🚗";
  if (/watch/.test(t)) return "⌚";
  return "📦";
}
