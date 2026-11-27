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
    return <span className="text-xs text-muted">tx {short(hash)} (simulated)</span>;
  return (
    <a href={txUrl(hash)} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand underline-offset-2 hover:underline">
      {label} ↗
    </a>
  );
}

export function AddrLink({ address, profile = true }: { address: Address; profile?: boolean }) {
  const { engine } = useApp();
  if (profile) return <Link href={`/profile/${address}`} className="mono text-sm text-brand hover:underline">{short(address)}</Link>;
  if (engine.mode === "sim") return <span className="mono text-sm">{short(address)}</span>;
  return <a href={addrUrl(address)} target="_blank" rel="noreferrer" className="mono text-sm text-brand hover:underline">{short(address)} ↗</a>;
}

export function RiskBadge({ verdict, score, loading }: { verdict?: Verdict; score?: number; loading?: boolean }) {
  const { t } = useApp();
  if (loading || !verdict)
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-line/60 px-2.5 py-1 text-xs font-semibold text-muted"><span className="pulse-dot h-2 w-2 rounded-full bg-muted" />AI</span>;
  const cls =
    verdict === "safe" ? "bg-good/10 text-good ring-good/30" : verdict === "caution" ? "bg-warn/10 text-warn ring-warn/30" : "bg-bad/10 text-bad ring-bad/30";
  const icon = verdict === "safe" ? "✓" : verdict === "caution" ? "!" : "⚠";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${cls}`}>
      {icon} {t(`risk_${verdict}` as CopyKey)}
      {typeof score === "number" && <span className="opacity-70">· {score}</span>}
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
  if (/iphone|samsung|phone|pixel|redmi/.test(t)) return "📱";
  if (/ps5|playstation|xbox|console/.test(t)) return "🎮";
  if (/macbook|laptop|dell|hp /.test(t)) return "💻";
  if (/honda|bike|cd70|motorcycle|yamaha/.test(t)) return "🏍️";
  if (/car|corolla|civic|suzuki/.test(t)) return "🚗";
  if (/watch/.test(t)) return "⌚";
  return "📦";
}
