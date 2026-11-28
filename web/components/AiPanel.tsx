"use client";
import { useApp } from "@/lib/app";
import Icon from "./Icon";
import type { ScamCheckResponse } from "@/lib/ai/types";
import { RiskBadge } from "./ui";

export default function AiPanel({ ai }: { ai: ScamCheckResponse | null }) {
  const { t, theme } = useApp();
  const fill = !ai ? "card-canvas" : ai.verdict === "safe" ? "card-mint" : ai.verdict === "caution" ? "card-mustard" : "card-tomato";
  const reasons = theme === "funny" && ai?.funnyReasons?.length ? ai.funnyReasons : ai?.reasons;
  return (
    <div className={`card overflow-hidden ${fill} ${ai?.verdict === "likely_scam" ? "pop" : ""}`}>
      <div className="dots pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="anton flex items-center gap-2 text-2xl">
            <Icon name="spark" size={22} /> {t("aiLabel")}
          </div>
          <RiskBadge verdict={ai?.verdict} score={ai?.score} loading={!ai} />
        </div>
        {!ai ? (
          <p className="mt-3 font-semibold">{t("aiChecking")}</p>
        ) : (
          <>
            <div className="mt-4">
              <div className="eyebrow mb-1 flex justify-between"><span>{t("riskMeter")}</span><span>{ai.score}/100</span></div>
              <div className="h-4 overflow-hidden rounded-full border-[3px] border-ink bg-canvas">
                <div className="h-full bg-ink transition-all duration-700" style={{ width: `${Math.max(3, ai.score)}%` }} />
              </div>
            </div>
            <ol className="mt-4 space-y-2">
              {reasons?.map((r, i) => (
                <li key={i} className="flex gap-3 text-[15px] font-semibold leading-snug">
                  <span className="num text-xl">0{i + 1}</span>
                  <span>{r}</span>
                </li>
              ))}
            </ol>
            {theme === "funny" && ai.funnyLine && (
              <p className="mt-4 rounded-2xl border-[3px] border-ink bg-blush p-3 font-bold">“{ai.funnyLine}” — {t("funnyLabel")}</p>
            )}
            <p className="mt-3 text-xs font-bold opacity-70">{ai.source === "ai" ? "Checked by Gemini AI" : "Checked by the rule engine (AI fallback)"}</p>
          </>
        )}
      </div>
    </div>
  );
}
