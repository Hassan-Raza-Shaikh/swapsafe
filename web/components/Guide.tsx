"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp, STEPS, type Step } from "@/lib/app";
import type { CopyKey } from "@/lib/theme";
import type { DealView } from "@/lib/types";
import { State } from "@/lib/types";

export function useDemoTargets() {
  const { engine } = useApp();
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
  const scam = deals.find((d) => /ps5/i.test(d.title));
  const buyable = deals.filter((d) => d.state === State.Listed && /iphone 13/i.test(d.title));
  const legit = buyable[0] || deals.find((d) => d.state === State.Listed && !/ps5|rs ?15/i.test(d.title));
  return { scam, legit };
}

export default function Guide() {
  const { t, progress, getStarted, funding } = useApp();
  const { scam, legit } = useDemoTargets();
  const [open, setOpen] = useState(false);
  const current = STEPS.find((s) => !progress[s]);
  const doneCount = STEPS.filter((s) => progress[s]).length;

  const action = (s: Step) => {
    if (s === "wallet")
      return (
        <button className="btn btn-primary !px-3 !py-1.5 text-xs" disabled={funding} onClick={() => getStarted()}>
          {funding ? "…" : t("g_go")}
        </button>
      );
    if (s === "sawScam" && scam) return <Link className="btn btn-primary !px-3 !py-1.5 text-xs" href={`/deal/${scam.id}`}>{t("g_go")}</Link>;
    if (s === "paid" && legit) return <Link className="btn btn-primary !px-3 !py-1.5 text-xs" href={`/deal/${legit.id}`}>{t("g_go")}</Link>;
    return null;
  };

  const list = (
    <ol className="space-y-1">
      {STEPS.map((s, i) => {
        const done = progress[s];
        const cur = s === current;
        return (
          <li key={s} className={`flex gap-3 rounded-xl p-2 ${cur ? "bg-brand/10" : ""}`}>
            <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? "bg-good text-white" : cur ? "bg-brand text-white" : "bg-line text-muted"}`}>
              {done ? "✓" : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className={`text-sm font-semibold ${done ? "text-muted line-through decoration-1" : ""}`}>{t(`g_${s}` as CopyKey)}</div>
              {cur && <div className="mt-0.5 text-xs text-muted">{t(`g_${s}_h` as CopyKey)}</div>}
            </div>
            {cur && <div className="shrink-0 self-center">{action(s)}</div>}
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <aside className="hidden lg:block">
        <div className="card sticky top-20 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="display text-lg font-bold">{t("guideTitle")}</h2>
            <span className="text-xs text-muted">{doneCount}/{STEPS.length}</span>
          </div>
          {list}
          {!current && <p className="mt-3 rounded-xl bg-good/10 p-3 text-sm text-good">{t("g_done")}</p>}
        </div>
      </aside>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card p-3 shadow-[0_-8px_24px_rgba(0,0,0,.06)] lg:hidden">
        <div role="button" tabIndex={0} className="flex w-full cursor-pointer items-center gap-3 text-left" onClick={() => setOpen(!open)}>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">{current ? STEPS.indexOf(current) + 1 : "✓"}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">{t("guideTitle")} · {doneCount}/{STEPS.length}</span>
            <span className="block truncate text-sm font-semibold">{current ? t(`g_${current}` as CopyKey) : t("g_done")}</span>
          </span>
          {current && <span onClick={(e) => e.stopPropagation()}>{action(current)}</span>}
          <span className="text-muted">{open ? "▾" : "▴"}</span>
        </div>
        {open && <div className="mt-3 max-h-[50vh] overflow-auto">{list}</div>}
      </div>
    </>
  );
}
