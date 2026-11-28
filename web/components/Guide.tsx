"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApp, STEPS, type Step } from "@/lib/app";
import type { CopyKey } from "@/lib/theme";
import type { DealView } from "@/lib/types";
import { State } from "@/lib/types";
import { PlayForMe } from "./Autopilot";
import { isLegitTitle, isScamTitle } from "@/lib/catalog";

export function useDemoTargets() {
  const { engine, address } = useApp();
  const [deals, setDeals] = useState<DealView[]>([]);
  useEffect(() => {
    let live = true;
    const load = () => engine.listDeals().then((d) => live && setDeals(d)).catch(() => {});
    load();
    const id = setInterval(load, 10000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);
  // Newest open scam listing (older copies may be cancelled or sold).
  const scams = deals.filter((d) => isScamTitle(d.title) && d.terms.kind === "digital" && d.state !== State.Cancelled);
  const scam = scams.filter((d) => d.state === State.Listed).pop() || scams.pop();
  const buyable = deals.filter((d) => d.state === State.Listed && isLegitTitle(d.title) && d.terms.kind === "digital");
  // Spread judges over the open gift cards (by wallet) so two people rarely race for the same one.
  const pick = address ? parseInt(address.slice(-4), 16) % Math.max(1, buyable.length) : 0;
  const legit = buyable[pick] || buyable[0] || deals.find((d) => d.state === State.Listed && d.terms.kind === "digital" && !isScamTitle(d.title));
  const need = deals.length > 0 && buyable.length < 2;
  useEffect(() => {
    if (need) engine.restock().then(() => engine.listDeals().then(setDeals)).catch(() => {});
  }, [need, engine]);
  return { scam, legit };
}

export default function Guide() {
  const { t, progress, getStarted, funding, resetProgress, autopilot } = useApp();
  const path = usePathname();
  const { scam, legit } = useDemoTargets();
  const [open, setOpen] = useState(false);
  // Next step after the furthest one done (a judge may skip "spot the scam").
  const lastDone = STEPS.reduce((m, s, i) => (progress[s] ? i : m), -1);
  const current = STEPS.slice(lastDone + 1).find((s) => !progress[s]) ?? STEPS.find((s) => !progress[s]);
  const doneCount = STEPS.filter((s) => progress[s]).length;
  // Keep the landing screen clean: the coach appears once the visitor starts (or leaves the home page).
  const hidden = path === "/" && doneCount === 0 && !autopilot;

  const action = (s: Step) => {
    const cls = "btn btn-dark !px-3 !py-1 text-xs";
    if (s === "wallet")
      return (
        <button className={cls} disabled={funding} onClick={() => getStarted()}>
          {funding ? "…" : t("g_go")}
        </button>
      );
    if (s === "sawScam" && scam) return <Link className={cls} href={`/deal/${scam.id}`}>{t("g_go")}</Link>;
    if (s === "paid" && legit) return <Link className={cls} href={`/deal/${legit.id}`}>{t("g_go")}</Link>;
    return null;
  };

  const list = (
    <ol className="space-y-2">
      {STEPS.map((s, i) => {
        const done = progress[s];
        const cur = s === current;
        return (
          <li
            key={s}
            className={`flex items-center gap-3 rounded-2xl border-[3px] px-3 py-2 transition ${
              cur ? "border-ink bg-teal text-canvas shadow-hard-sm" : done ? "border-transparent opacity-60" : "border-transparent"
            }`}
          >
            <span className={`anton grid h-9 w-9 shrink-0 place-items-center rounded-full border-[3px] text-base ${done ? "border-ink bg-mint text-ink" : cur ? "border-canvas" : "border-ink/40"}`}>
              {done ? "✓" : String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className={`anton text-lg leading-tight ${done ? "line-through decoration-2" : ""}`}>{t(`g_${s}` as CopyKey)}</div>
              {cur && <div className="mt-0.5 text-[13px] font-semibold leading-snug opacity-90">{t(`g_${s}_h` as CopyKey)}</div>}
            </div>
            {cur && <div className="shrink-0">{action(s)}</div>}
          </li>
        );
      })}
    </ol>
  );

  if (hidden) return null;
  return (
    <>
      <aside className="hidden lg:block">
        <div className="card card-canvas sticky top-24 p-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="anton text-2xl">{t("guideTitle")}</h2>
            <span className="flex items-center gap-2">
              {doneCount > 0 && !autopilot && (
                <button className="text-xs font-bold underline underline-offset-2" onClick={resetProgress} title="Start the demo from step 1">↺ Restart</button>
              )}
              <span className="chip chip-sm bg-blush">{doneCount}/{STEPS.length}</span>
            </span>
          </div>
          <div className="mb-3 h-3 overflow-hidden rounded-full border-[3px] border-ink bg-canvas">
            <div className="h-full bg-teal transition-all duration-500" style={{ width: `${(doneCount / STEPS.length) * 100}%` }} />
          </div>
          {list}
          <PlayForMe className="btn btn-ghost mt-3 w-full !py-1.5 text-sm" />
          {!current && (
            <div className="pop mt-3 rounded-2xl border-[3px] border-ink bg-mint p-3 text-sm font-bold">
              {t("g_done")}
              <button className="mt-2 block underline underline-offset-2" onClick={resetProgress}>Run the demo again</button>
            </div>
          )}
        </div>
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-canvas p-3 lg:hidden">
        <div role="button" tabIndex={0} className="flex w-full cursor-pointer items-center gap-3 text-left" onClick={() => setOpen(!open)}>
          <span className="anton grid h-10 w-10 shrink-0 place-items-center rounded-full border-[3px] border-ink bg-teal text-canvas">{current ? String(STEPS.indexOf(current) + 1).padStart(2, "0") : "✓"}</span>
          <span className="min-w-0 flex-1">
            <span className="eyebrow block opacity-80">{t("guideTitle")} · {doneCount}/{STEPS.length}</span>
            <span className="anton block truncate text-lg leading-tight">{current ? t(`g_${current}` as CopyKey) : t("g_done")}</span>
          </span>
          {current && <span onClick={(e) => e.stopPropagation()}>{action(current)}</span>}
          <span className="text-lg font-bold">{open ? "▾" : "▴"}</span>
        </div>
        {open && (
          <div className="mt-3 max-h-[50vh] overflow-auto">
            {list}
            <PlayForMe className="btn btn-ghost mt-3 w-full !py-1.5 text-sm" />
            {doneCount > 0 && !autopilot && (
              <button className="mt-2 w-full text-sm font-bold underline underline-offset-2" onClick={resetProgress}>↺ Restart the demo from step 1</button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
