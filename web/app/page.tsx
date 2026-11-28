"use client";
import { PlayForMe } from "@/components/Autopilot";
import Icon, { type IconName } from "@/components/Icon";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/app";
import type { CopyKey } from "@/lib/theme";
import { State, type DealView } from "@/lib/types";
import DealCard from "@/components/DealCard";
import Reveal from "@/components/Reveal";
import ChainStrip from "@/components/ChainStrip";
import WhatIf from "@/components/WhatIf";
import ChatDemo from "@/components/ChatDemo";
import ProofPanel from "@/components/ProofPanel";
import { Spinner } from "@/components/ui";
import { useDemoTargets } from "@/components/Guide";

const STEP_FILLS = ["card-teal", "card-blush", "card-canvas", "card-ink"];

// The whole idea in three lines.
const SIMPLE: [string, string, string][] = [
  ["lock", "You pay the contract", "Not the seller. Your money waits in escrow on Avalanche."],
  ["seal", "The code arrives sealed", "Its fingerprint is locked on-chain, so nobody can later swap the story."],
  ["scale", "Dead code? Jury decides", "The seal plus the redeem time show who lied. The contract refunds you."],
];

export default function Home() {
  const { t, engine, getStarted, funding, address, progress, connectCore } = useApp();
  const [deals, setDeals] = useState<DealView[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [coreErr, setCoreErr] = useState<string | null>(null);
  const router = useRouter();
  const { scam } = useDemoTargets();

  useEffect(() => {
    let live = true;
    const load = () =>
      engine
        .listDeals()
        .then((d) => live && (setDeals(d), setErr(null)))
        .catch((e) => live && setErr(String(e?.shortMessage || e?.message || e)));
    load();
    const id = setInterval(load, 8000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [engine]);

  const start = async () => {
    await getStarted();
    if (scam) router.push(`/deal/${scam.id}`);
  };

  const lines = [t("heroQ1"), t("heroQ2"), t("heroQ3")];

  return (
    <div className="space-y-12">
      {/* HERO: one idea, two buttons. Details live further down, behind a click. */}
      <section className="flex min-h-[calc(100svh-120px)] flex-col justify-center pb-6">
        <h1 className="anton leading-[.9]" aria-label={lines.join(" ")}>
          {lines.map((l, i) => (
            <span key={i} className={`hero-line text-[clamp(3rem,8.4vw,7rem)] ${i === 2 ? "hero-accent" : ""}`} aria-hidden>
              <span className="rise" style={{ animationDelay: `${i * 0.12}s` }}>{l}</span>
            </span>
          ))}
        </h1>
        <p className="mt-6 max-w-3xl text-xl font-bold leading-snug sm:text-[26px]">{t("heroTitle")}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary !px-6 !py-3.5 text-lg" onClick={start} disabled={funding}>
            {funding ? <><Spinner /> {t("funding")}</> : progress.wallet ? <>{t("g_sawScam")} →</> : <>{t("tryBtn")} →</>}
          </button>
          <PlayForMe className="btn btn-ghost !py-3.5" />
        </div>
        <p className="mt-3 text-[15px] font-bold opacity-80">
          No wallet or crypto needed.
          {!address && (
            <>
              {" "}Have Core?{" "}
              <button className="underline underline-offset-2" onClick={() => connectCore().catch((e) => setCoreErr(e?.message || String(e)))}>
                {t("connectCore")}
              </button>
            </>
          )}
        </p>
        {coreErr && <p className="mt-2 text-sm font-bold text-bad">{coreErr}</p>}
        <a href="#how" className="scroll-cue mt-12 inline-flex items-center gap-2 self-start text-sm font-bold opacity-80 hover:opacity-100">
          ↓ Scroll to see how it works
        </a>
      </section>

      <Reveal as="section">
        <div id="how" className="scroll-mt-24" />
        <ol className="grid gap-4 sm:grid-cols-3">
          {SIMPLE.map(([icon, title, body], i) => (
            <li key={i} className={`card fade-up flex items-start gap-3 p-4 ${["card-teal", "card-blush", "card-mint"][i]}`} style={{ animationDelay: `${0.2 + i * 0.08}s` }}>
              <Icon name={icon as IconName} size={30} className="mt-0.5" />
              <span>
                <span className="anton block text-2xl leading-none">{title}</span>
                <span className="mt-1 block text-[15px] font-semibold leading-snug opacity-90">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Reveal>


      {/* LISTINGS */}
      <Reveal><ChainStrip /></Reveal>
      <Reveal><WhatIf /></Reveal>

      <Reveal as="section">
      <div id="listings" className="scroll-mt-24">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="anton text-4xl sm:text-5xl">{t("listings")}</h2>
            <p className="font-semibold opacity-80">{engine.mode === "live" ? t("listingsSub") : "Demo listings, simulated in your browser until the Fuji contracts are live."}</p>
          </div>
        </div>
        {err && <p className="card card-tomato p-4 text-sm font-bold">Could not reach Avalanche Fuji: {err}</p>}
        {!deals && !err && <div className="flex items-center gap-2 font-semibold"><Spinner /> Loading…</div>}
        {deals && (() => {
          // For sale first; then your own deals; then a few recent ones so the page stays short as judges buy.
          const me = address?.toLowerCase();
          // Digital goods only; the early physical-goods test listings stay on-chain but off this page.
          const digital = deals.filter((d) => d.terms.kind === "digital" || (me && d.buyer.toLowerCase() === me));
          const forSale = digital.filter((d) => d.state === State.Listed);
          const mine = digital.filter((d) => d.state !== State.Listed && me && d.buyer.toLowerCase() === me).sort((a, b) => b.id - a.id);
          const recent = digital.filter((d) => d.state !== State.Listed && d.state !== State.Cancelled && !mine.includes(d)).sort((a, b) => b.id - a.id).slice(0, 6);
          const grid = (ds: typeof deals) => (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {ds.map((d) => <DealCard key={d.id} deal={d} index={d.id} />)}
            </div>
          );
          return (
            <div className="space-y-8">
              {grid(forSale)}
              {mine.length > 0 && (
                <div>
                  <h3 className="anton mb-3 text-2xl">Your deals</h3>
                  {grid(mine)}
                </div>
              )}
              {recent.length > 0 && (
                <div>
                  <h3 className="anton mb-1 text-2xl">Recently settled on-chain</h3>
                  <p className="mb-3 text-sm font-semibold opacity-80">Other people&apos;s deals. Open one to see its public timeline.</p>
                  {grid(recent)}
                </div>
              )}
            </div>
          );
        })()}
      </div>
      </Reveal>

      {/* EVERYTHING ELSE, for people who want it */}
      <div className="space-y-12">
          <Reveal className="grid items-start gap-6 lg:grid-cols-2">
            <div className="card card-ink overflow-hidden p-5 sm:p-6">
              <div className="dots pointer-events-none absolute inset-0 opacity-20" />
              <div className="relative">
                <div className="eyebrow text-blush">{t("statLabel")}</div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="anton text-4xl leading-none text-blush">34%</div>
                    <p className="mt-1 text-sm font-semibold text-canvas/85">of Facebook Marketplace listings tested by TSB were scams.</p>
                  </div>
                  <div>
                    <div className="anton text-4xl leading-none text-mustard">457 of 77,000</div>
                    <p className="mt-1 text-sm font-semibold text-canvas/85">Pakistani cybercrime complaints (Jan to May 2026) that became registered cases.</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-canvas/80">Sources: Sky News / TSB (Jan 2024); Express Tribune (Jun 2026).</p>
                <p className="mt-4 font-semibold text-canvas">{t("heroSub")}</p>
              </div>
            </div>
            <ChatDemo />
          </Reveal>

          <Reveal as="section">
            <h2 className="anton mb-5 text-4xl">{t("howTitle")}</h2>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((n, i) => (
                <div key={n} className={`card overflow-hidden p-5 ${STEP_FILLS[i]}`}>
                  <div className={`${i % 2 ? "dots" : "stripes"} pointer-events-none absolute inset-0 opacity-50`} />
                  <div className="relative">
                    <span className="num text-4xl">0{n}</span>
                    <div className="anton mt-3 text-[27px] leading-[.95]">{t(`how${n}` as CopyKey)}</div>
                    <p className="mt-2 text-[15px] font-semibold leading-snug opacity-90">{t(`how${n}b` as CopyKey)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal><ProofPanel /></Reveal>

          <Reveal as="section">
            <h2 className="anton mb-5 text-4xl">{t("whyTitle")}</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {[1, 2, 3].map((n, i) => (
                <div key={n} className={`card overflow-hidden p-6 ${["card-mustard", "card-mint", "card-blush"][i]}`}>
                  <div className="dots pointer-events-none absolute inset-0 opacity-40" />
                  <div className="relative">
                    <span className="num text-3xl">0{n}</span>
                    <div className="anton mt-2 text-3xl leading-none">{t(`why${n}` as CopyKey)}</div>
                    <p className="mt-2 font-semibold leading-snug">{t(`why${n}b` as CopyKey)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
      </div>
    </div>
  );
}
