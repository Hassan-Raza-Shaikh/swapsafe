"use client";
import { useApp } from "@/lib/app";
import type { ScamCheckResponse } from "@/lib/ai/types";
import { RiskBadge } from "./ui";

export default function AiPanel({ ai }: { ai: ScamCheckResponse | null }) {
  const { t, theme } = useApp();
  const tone = !ai ? "line" : ai.verdict === "safe" ? "good" : ai.verdict === "caution" ? "warn" : "bad";
  const reasons = theme === "funny" && ai?.funnyReasons?.length ? ai.funnyReasons : ai?.reasons;
  return (
    <div className={`card overflow-hidden ${ai?.verdict === "likely_scam" ? "pop ring-2 ring-bad/50" : ""}`}>
      <div className={`flex items-center justify-between gap-3 px-4 py-3 bg-${tone}/10`}>
        <div className="flex items-center gap-2 font-semibold">
          <span>{theme === "funny" ? "🧕" : "🤖"}</span> {t("aiLabel")}
        </div>
        <RiskBadge verdict={ai?.verdict} score={ai?.score} loading={!ai} />
      </div>
      <div className="p-4">
        {!ai ? (
          <p className="text-sm text-muted">{t("aiChecking")}</p>
        ) : (
          <>
            <div className="mb-3">
              <div className="mb-1 flex justify-between text-xs text-muted"><span>{t("riskMeter")}</span><span>{ai.score}/100</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-line">
                <div className={`h-full rounded-full bg-${tone} transition-all duration-700`} style={{ width: `${Math.max(4, ai.score)}%` }} />
              </div>
            </div>
            <ul className="space-y-1.5 text-sm">
              {reasons?.map((r, i) => (
                <li key={i} className="flex gap-2"><span className={`text-${tone}`}>•</span><span>{r}</span></li>
              ))}
            </ul>
            {theme === "funny" && ai.funnyLine && <p className="mt-3 rounded-xl bg-brand/10 p-3 text-sm italic">“{ai.funnyLine}” — {t("funnyLabel")}</p>}
            <p className="mt-3 text-xs text-muted">{ai.source === "ai" ? "Checked by Gemini" : "Checked by rule engine"}</p>
          </>
        )}
      </div>
    </div>
  );
}
