"use client";
import { useApp } from "@/lib/app";
import Icon from "./Icon";
import { State } from "@/lib/types";
import { avax } from "./ui";

/** Where is the money right now? Buyer -> Contract -> Seller, in one glance. */
export default function MoneyFlow({ state, price }: { state: State; price: bigint }) {
  const { theme } = useApp();
  const at =
    state === State.Listed || state === State.Cancelled || state === State.Refunded ? 0 : state === State.Released ? 2 : 1;
  const nodes = [
    { k: "Buyer", e: "user" as const, fill: "bg-blush" },
    { k: theme === "funny" ? "Tijori" : "Contract", e: "vault" as const, fill: "bg-teal text-canvas" },
    { k: "Seller", e: "store" as const, fill: "bg-mustard" },
  ];
  const note =
    state === State.Listed
      ? "Money is still in the buyer's wallet."
      : state === State.Refunded
        ? "Contract sent the money back to the buyer."
        : state === State.Released
          ? "Contract paid the seller."
          : state === State.Disputed
            ? "Frozen in the contract until the jury decides."
            : "Locked in the contract. Nobody can take it out early.";
  return (
    <div className="rounded-2xl border-[3px] border-ink bg-canvas p-3">
      <div className="eyebrow mb-2 opacity-80">Where's the money?</div>
      <div className="relative grid grid-cols-3 items-center">
        <div className="absolute left-[16%] right-[16%] top-[22px] h-[3px] bg-ink" />
        {nodes.map((n, i) => (
          <div key={n.k} className="relative flex flex-col items-center gap-1">
            <div className={`grid h-11 w-11 place-items-center rounded-full border-[3px] border-ink text-xl ${n.fill} ${i === at ? "shadow-hard-sm" : "opacity-50"}`}>
              <Icon name={n.e} size={22} />
            </div>
            <div className="anton text-sm">{n.k}</div>
            <span key={state} className={`rounded-full border-2 border-ink px-2 text-[11px] font-bold ${i === at ? "pop bg-mint" : "invisible"}`}>
              {avax(price)}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[13px] font-bold">{note}</p>
    </div>
  );
}
