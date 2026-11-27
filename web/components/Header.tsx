"use client";
import Link from "next/link";
import { useApp } from "@/lib/app";
import { addrUrl } from "@/lib/config";
import { avax, short, Spinner } from "./ui";

export default function Header() {
  const { t, theme, setTheme, address, balance, funding, getStarted, engine, walletKind } = useApp();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-lg text-white">{theme === "funny" ? "🤝" : "🛡️"}</span>
          <span className="display text-lg font-bold sm:text-xl">{t("brand")}</span>
        </Link>
        <span className="hidden text-sm text-muted md:inline">{t("tagline")}</span>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/sell" className="btn btn-ghost hidden !py-2 text-sm sm:inline-flex">{t("sell")}</Link>
          <label className="flex cursor-pointer select-none items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm" title="Switch between the serious and the funny skin">
            <input type="checkbox" className="accent-[rgb(var(--brand))]" checked={theme === "funny"} onChange={(e) => setTheme(e.target.checked ? "funny" : "serious")} />
            <span className="hidden sm:inline">{t("themeToggle")}</span><span className="sm:hidden">😄</span>
          </label>
          {address ? (
            <a
              href={engine.mode === "live" ? addrUrl(address) : `/profile/${address}`}
              target={engine.mode === "live" ? "_blank" : undefined}
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full bg-ink px-3 py-1.5 text-sm text-card"
              title={walletKind === "core" ? "Core wallet" : "Test wallet stored in this browser"}
            >
              {funding ? <Spinner /> : <span className="h-2 w-2 rounded-full bg-good" />}
              <span className="mono">{short(address)}</span>
              {balance !== null && <span className="hidden opacity-80 sm:inline">{avax(balance, 3)}</span>}
            </a>
          ) : (
            <button className="btn btn-primary !py-2 text-sm" onClick={() => getStarted()}>{t("getWallet")}</button>
          )}
        </div>
      </div>
    </header>
  );
}
