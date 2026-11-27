"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Press-and-hold action bar (BOTB style). Irreversible money moves need a hold, not a tap. */
export default function HoldButton({
  eyebrow,
  label,
  onConfirm,
  disabled,
  busy,
  tone = "teal",
  ms = 900,
  hint,
}: {
  eyebrow: string;
  label: ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  busy?: boolean;
  tone?: "teal" | "tomato" | "ink";
  ms?: number;
  hint?: string;
}) {
  const [p, setP] = useState(0);
  const raf = useRef<number | null>(null);
  const start = useRef(0);
  const fired = useRef(false);
  const [nudge, setNudge] = useState(false);
  const nudgeT = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = () => {
    const wasHolding = raf.current !== null;
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    if (!fired.current) {
      setP(0);
      // A quick tap does nothing on purpose; say so instead of looking broken.
      if (wasHolding) {
        setNudge(true);
        if (nudgeT.current) clearTimeout(nudgeT.current);
        nudgeT.current = setTimeout(() => setNudge(false), 1800);
      }
    }
  };
  const tick = () => {
    const v = Math.min(1, (performance.now() - start.current) / ms);
    setP(v);
    if (v >= 1) {
      fired.current = true;
      raf.current = null;
      onConfirm();
      setTimeout(() => {
        fired.current = false;
        setP(0);
      }, 600);
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };
  const begin = () => {
    if (disabled || busy || raf.current) return;
    fired.current = false;
    setNudge(false);
    start.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const bg = tone === "teal" ? "bg-teal text-canvas" : tone === "tomato" ? "bg-tomato text-ink" : "bg-ink text-blush";
  const C = 2 * Math.PI * 26;
  const hintId = useId();
  return (
    <div>
      <button
        type="button"
        disabled={disabled || busy}
        onPointerDown={begin}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && (e.preventDefault(), begin())}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={`${eyebrow}: ${typeof label === "string" ? label : ""}`.replace(/: $/, "")}
        aria-describedby={hint ? hintId : undefined}
        className={`relative flex w-full select-none items-center justify-between gap-3 overflow-hidden rounded-[1.6rem] border-[3px] border-ink px-5 py-4 text-left shadow-hard transition-transform active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 ${bg}`}
        style={{ touchAction: "none" }}
      >
        <span className="absolute inset-y-0 left-0 bg-ink/35" style={{ width: `${p * 100}%` }} />
        <span className="relative min-w-0">
          <span className="eyebrow block opacity-85">{busy ? "Sending to Avalanche…" : nudge ? "Keep holding, don't just tap" : eyebrow}</span>
          <span className="anton block truncate text-[clamp(1.5rem,5vw,2.2rem)] leading-none">{label}</span>
        </span>
        <span className="relative grid h-16 w-16 shrink-0 place-items-center">
          <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
            <circle cx="30" cy="30" r="26" fill="rgb(var(--canvas))" stroke="rgb(var(--ink))" strokeWidth="3" />
            <circle cx="30" cy="30" r="26" fill="none" stroke="rgb(var(--ink))" strokeWidth="6" strokeDasharray={C} strokeDashoffset={C * (1 - p)} strokeLinecap="round" />
          </svg>
          {busy ? (
            <span className="relative inline-block h-6 w-6 animate-spin rounded-full border-[3px] border-ink border-t-transparent" />
          ) : (
            <svg viewBox="0 0 24 24" className="relative h-7 w-7 text-ink" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 11v4M8.5 8.5a5 5 0 017 0M6 6a8.5 8.5 0 0112 0M9 13a3 3 0 016 0v2a6 6 0 01-1 3.3M9 16a6 6 0 00.8 3" />
            </svg>
          )}
        </span>
      </button>
      {hint && <p id={hintId} className="mt-2 text-xs font-bold opacity-70">{hint}</p>}
    </div>
  );
}
