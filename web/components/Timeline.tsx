"use client";
import { useApp } from "@/lib/app";
import type { TLEvent } from "@/lib/types";
import { avax, short, TxLink } from "./ui";

const ICON: Record<string, string> = {
  Created: "📝", Paid: "🔒", Shipped: "📦", Released: "✅", Disputed: "🧱", Voted: "⚖️", Refunded: "💸", Cancelled: "✖️", Reverted: "🚫",
};

function label(e: TLEvent, t: ReturnType<typeof useApp>["t"]) {
  switch (e.kind) {
    case "Created": return `Listed for ${e.amount !== undefined ? avax(e.amount) : ""}`;
    case "Paid": return `${t("sentToEscrow")}: ${e.amount !== undefined ? avax(e.amount) : ""} from ${short(e.actor)}`;
    case "Shipped": return `${t("shipNote")}: ${e.detail}`;
    case "Disputed": return `Dispute opened: “${e.detail}”`;
    case "Voted": return `${t("juror")} ${short(e.actor)}: ${e.refund ? t("votedRefund") : t("votedRelease")}`;
    case "Refunded": return `${e.amount !== undefined ? avax(e.amount) : ""} refunded to buyer`;
    case "Released": return `${e.amount !== undefined ? avax(e.amount) : ""} paid to seller${e.byTimeout ? " (inspection window ended)" : ""}`;
    case "Cancelled": return "Listing cancelled";
    case "Reverted": return `Blocked: “${e.detail}”`;
  }
}

export default function Timeline({ events }: { events: TLEvent[] }) {
  const { t } = useApp();
  return (
    <div className="card p-4">
      <h3 className="display mb-3 font-bold">{t("timeline")}</h3>
      {events.length === 0 && <p className="text-sm text-muted">Reading events from Avalanche…</p>}
      <ol className="relative space-y-3 border-l border-line pl-5">
        {events.map((e, i) => (
          <li key={i} className={`pop relative ${e.kind === "Reverted" ? "text-bad" : ""}`}>
            <span className="absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full bg-card text-sm ring-1 ring-line">{ICON[e.kind]}</span>
            <div className="text-sm">{label(e, t)}</div>
            <div className="flex gap-3">
              {e.time && <span className="text-xs text-muted">{new Date(e.time * 1000).toLocaleTimeString()}</span>}
              <TxLink hash={e.tx} label={e.kind === "Reverted" ? "Failed tx on explorer" : "Explorer"} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
