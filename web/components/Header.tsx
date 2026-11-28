"use client";
import Link from "next/link";
import Icon from "./Icon";
import { useApp } from "@/lib/app";
import { avax, short, Spinner } from "./ui";

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="rgb(var(--teal))" stroke="rgb(var(--ink))" strokeWidth="3" />
      <path d="M20 8.5l9 3.6v7.4c0 6-3.9 10.2-9 12-5.1-1.8-9-6-9-12v-7.4l9-3.6z" fill="rgb(var(--blush))" stroke="rgb(var(--ink))" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M15.6 20.2l3.2 3.2 5.8-6.2" fill="none" stroke="rgb(var(--ink))" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Header() {
  const { t, theme, setTheme, address, balance, funding, getStarted, engine, walletKind } = useApp();
  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-ink bg-canvas/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-3 min-[380px]:gap-3 min-[380px]:px-4 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Logo />
          <span className="anton text-[22px] leading-none min-[380px]:text-2xl sm:text-[28px]">{t("brand")}</span>
        </Link>
        <span className="chip chip-sm ml-1 hidden md:inline-flex">
          <span className="live-dot" style={engine.mode === "sim" ? { background: "rgb(var(--mustard))" } : undefined} />
          {engine.mode === "live" ? t("liveChip") : t("simChip")}
        </span>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Link href="/sell" className="btn btn-ghost hidden !py-1.5 text-sm sm:inline-flex">{t("sell")}</Link>
          <button
            type="button"
            role="switch"
            aria-checked={theme === "funny"}
            onClick={() => setTheme(theme === "funny" ? "serious" : "funny")}
            className={`btn !px-3 !py-1.5 text-sm ${theme === "funny" ? "btn-mustard" : "btn-blush"}`}
            title="Switch between the serious and the fun skin"
          >
            <Icon name="smile" size={18} />
            <span className="hidden sm:inline">{t("themeToggle")}</span>
          </button>
          {address ? (
            <a
              href={`/profile/${address}`}
              className="btn btn-dark !px-3 !py-1.5 text-sm"
              title={walletKind === "core" ? "Core wallet" : "Test wallet stored in this browser"}
            >
              {funding ? <Spinner /> : <span className="h-2.5 w-2.5 rounded-full bg-mint" />}
              <span className="mono">{short(address)}</span>
              {balance !== null && <span className="hidden text-canvas/70 sm:inline">{avax(balance, 3)}</span>}
            </a>
          ) : (
            <button className="btn btn-primary whitespace-nowrap !px-3 !py-1.5 text-sm min-[380px]:!px-4" onClick={() => getStarted()}>
              <span className="min-[380px]:hidden">Wallet</span>
              <span className="hidden min-[380px]:inline">{t("getWallet")}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
