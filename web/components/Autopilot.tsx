"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useApp, STEPS } from "@/lib/app";
import type { CopyKey } from "@/lib/theme";
import { useDemoTargets } from "./Guide";

/**
 * "Play it for me": walks the whole judge demo on its own (wallet, scam check,
 * pay, ship, cheat attempt, dispute, verdict). Route changes live here; the
 * in-deal actions live in DealScreen and CheatPanel, gated on `autopilot`.
 */
export default function Autopilot() {
  const { autopilot, setAutopilot, progress, getStarted, funding, fundError, t } = useApp();
  const { scam, legit } = useDemoTargets();
  const router = useRouter();
  const path = usePathname();
  const walletAsked = useRef(false);

  useEffect(() => {
    if (!autopilot) {
      walletAsked.current = false;
      return;
    }
    if (!progress.wallet) {
      if (!walletAsked.current && !funding) {
        walletAsked.current = true;
        getStarted();
      }
      return;
    }
    let to: string | null = null;
    let wait = 1500;
    if (!progress.sawScam && scam) to = `/deal/${scam.id}`;
    else if (progress.sawScam && !progress.paid && legit) {
      to = `/deal/${legit.id}`;
      wait = path === `/deal/${scam?.id}` ? 6500 : 1500; // let the viewer read the AI warning
    }
    if (!to || path === to) return;
    const id = setTimeout(() => router.push(to!), wait);
    return () => clearTimeout(id);
  }, [autopilot, progress, scam, legit, path, funding, getStarted, router]);

  useEffect(() => {
    if (autopilot && fundError) setAutopilot(false); // the funding banner takes over
  }, [autopilot, fundError, setAutopilot]);

  useEffect(() => {
    if (autopilot && progress.resolved) {
      const id = setTimeout(() => {
        setAutopilot(false);
        window.scrollTo({ top: 0, behavior: "smooth" }); // land on the recap
      }, 2000);
      return () => clearTimeout(id);
    }
  }, [autopilot, progress.resolved, setAutopilot]);

  if (!autopilot) return null;
  const cur = STEPS.find((s) => !progress[s]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[84px] z-50 flex justify-center px-3 lg:bottom-auto lg:top-3" role="status" aria-live="polite">
      <div className="pop pointer-events-auto flex max-w-xl items-center gap-3 rounded-full border-[3px] border-ink bg-ink py-1.5 pl-2 pr-1.5 text-canvas shadow-hard-sm">
        <span className="chip chip-sm shrink-0 bg-mustard text-ink">
          <span className="live-dot" style={{ background: "rgb(var(--tomato))" }} /> Autopilot
        </span>
        <span className="min-w-0 truncate text-[13px] font-bold">
          {cur ? `${STEPS.indexOf(cur) + 1}/${STEPS.length} · ${t(`g_${cur}` as CopyKey)}` : "Done"}
        </span>
        <button className="btn btn-ghost shrink-0 !px-3 !py-0.5 text-xs" onClick={() => setAutopilot(false)}>Stop</button>
      </div>
    </div>
  );
}

/** Button that resets the demo and starts the autopilot. */
export function PlayForMe({ className = "btn btn-ghost" }: { className?: string }) {
  const { autopilot, setAutopilot, resetProgress } = useApp();
  return (
    <button
      className={className}
      disabled={autopilot}
      onClick={() => {
        resetProgress();
        setAutopilot(true);
      }}
    >
      ▶ Play it for me
    </button>
  );
}
