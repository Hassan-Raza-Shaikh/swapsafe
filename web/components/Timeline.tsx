"use client";
import { useApp } from "@/lib/app";
import Icon, { type IconName } from "./Icon";
import type { TLEvent } from "@/lib/types";
import { avax, short, TxLink } from "./ui";

const ICON: Record<string, IconName> = {
  Created: "file", Paid: "lock", Shipped: "seal", Released: "check", Disputed: "gavel", Voted: "scale", Refunded: "refund", Cancelled: "x", Reverted: "ban",
};

function label(e: TLEvent, t: ReturnType<typeof useApp>["t"]) {
  const amt = e.amount !== undefined ? avax(e.amount) : "";
  switch (e.kind) {
    case "Created": return `Listed for ${amt}`;
    case "Paid": return `${t("sentToEscrow")}: ${amt} from ${short(e.actor)}`;
    case "Shipped": {
      const m = (e.detail || "").match(/sealed:(0x[0-9a-fA-F]{64})/);
      return m ? `${t("shipNote")}. Seal ${m[1].slice(0, 10)}…${m[1].slice(-6)}` : `${t("shipNote")}: ${e.detail}`;
    }
    case "Disputed": return `Dispute opened: “${e.detail}”`;
    case "Voted": return `${t("juror")} ${short(e.actor)}: ${e.refund ? t("votedRefund") : t("votedRelease")}`;
    case "Refunded": return `${amt} sent back to the buyer by the contract`;
    case "Released": return `${amt} paid to the seller${e.byTimeout ? " (check window ended)" : ""}`;
    case "Cancelled": return "Listing cancelled";
    case "Reverted": return `Seller tried to take the money. Contract said: “${e.detail}”`;
  }
}

export default function Timeline({ events }: { events: TLEvent[] }) {
  const { t, engine } = useApp();
  return (
    <div className="card card-canvas p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="anton text-2xl">{t("timeline")}</h3>
        <span className="chip chip-sm bg-blush">{engine.mode === "live" ? "Avalanche Fuji" : "Simulated"}</span>
      </div>
      <p className="mt-1 text-[13px] font-semibold opacity-75">Every line is a transaction anyone can verify. Nobody can edit or delete them.</p>
      {events.length === 0 && <p className="mt-3 text-sm font-semibold">Reading events from Avalanche…</p>}
      <ol className="relative mt-4 space-y-4 border-l-[3px] border-ink pl-6">
        {events.map((e, i) => (
          <li key={i} className={`fade-up relative ${e.kind === "Reverted" ? "font-bold text-bad" : ""}`}>
            <span className={`absolute -left-[42px] grid h-8 w-8 place-items-center rounded-full border-[3px] border-ink text-sm ${e.kind === "Reverted" ? "bg-tomato" : e.kind === "Refunded" || e.kind === "Released" ? "bg-mint" : "bg-blush"}`}><Icon name={ICON[e.kind]} size={15} /></span>
            <div className="text-[15px] font-semibold leading-snug">{label(e, t)}</div>
            <div className="mt-0.5 flex gap-3">
              {e.time && <span className="text-xs font-semibold opacity-60">{new Date(e.time * 1000).toLocaleTimeString()}</span>}
              <TxLink hash={e.tx} label={e.kind === "Reverted" ? "Failed tx on explorer" : "Explorer"} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
