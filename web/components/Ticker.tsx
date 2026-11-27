"use client";
import { useApp } from "@/lib/app";

function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-blush" fill="currentColor" aria-hidden>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z" />
    </svg>
  );
}

export default function Ticker() {
  const { t } = useApp();
  const items = t("ticker").split("|");
  const row = items.map((x, i) => (
    <span key={i} className="flex items-center">
      <span className="px-5">{x}</span>
      <Sparkle />
    </span>
  ));
  return (
    <div className="ticker-band" role="region" aria-label={items.join(". ")}>
      <div className="ticker anton text-[15px] leading-6 sm:text-lg" aria-hidden>
        {row}
        {row}
      </div>
    </div>
  );
}
