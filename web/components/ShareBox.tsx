"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { useApp } from "@/lib/app";
import type { DealView } from "@/lib/types";
import { pkr } from "./ui";

/** The core pitch: a SwapSafe deal is just a link you drop into any chat. */
export default function ShareBox({ deal }: { deal: DealView }) {
  const { t } = useApp();
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setUrl(`${window.location.origin}/deal/${deal.id}`), [deal.id]);
  const text = `${deal.title}${deal.terms.pricePKR ? ` for ${pkr(deal.terms.pricePKR)}` : ""}. Pay through ${t("brand")} escrow, money is only released when you get the item: ${url}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className="card card-mustard overflow-hidden p-5">
      <div className="dots pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <div className="anton text-2xl">Send this link in any chat</div>
        <p className="mt-1 text-[14px] font-semibold">Discord, Facebook and WhatsApp don't hold money. This link brings escrow into the chat you already use.</p>
        <div className="mt-3 flex items-center gap-2 rounded-2xl border-[3px] border-ink bg-canvas p-2 pl-3">
          <span className="mono min-w-0 flex-1 truncate text-xs font-bold">{url}</span>
          <button className="btn btn-dark !px-3 !py-1 text-xs" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
        </div>
        <a className="btn btn-ghost mt-3 w-full text-sm" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
          <Icon name="chat" size={16} /> Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
