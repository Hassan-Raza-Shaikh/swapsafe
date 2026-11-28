"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Address, Hex } from "viem";
import { useApp } from "@/lib/app";
import type { CopyKey } from "@/lib/theme";
import { SELLER_BOT } from "@/lib/config";
import { State, STATE_KEYS, TxError, type DealView, type Rep, type StageFn, type TLEvent } from "@/lib/types";
import AiPanel from "./AiPanel";
import CheatPanel from "./CheatPanel";
import ChainPanel, { type Tracked } from "./ChainPanel";
import JuryPanel from "./JuryPanel";
import Timeline from "./Timeline";
import HoldButton from "./HoldButton";
import MoneyFlow from "./MoneyFlow";
import Recap from "./Recap";
import ShareBox from "./ShareBox";
import SealPanel, { useSeal } from "./SealPanel";
import { AddrLink, avax, pkr, sleep, Spinner, TxLink } from "./ui";
import ItemArt from "./ItemArt";
import Icon from "./Icon";
import { useScam } from "./useScam";
import { useDemoTargets } from "./Guide";

const ZERO = "0x0000000000000000000000000000000000000000";
const lc = (a?: string) => (a || "").toLowerCase();

export default function DealScreen({ id, juryFocus = false }: { id: number; juryFocus?: boolean }) {
  const { t, engine, address, getStarted, mark, refreshBalance, balance, funding, autopilot, progress } = useApp();
  const { legit } = useDemoTargets();
  const [deal, setDeal] = useState<DealView | null>(null);
  const [events, setEvents] = useState<TLEvent[]>([]);
  const [extra, setExtra] = useState<TLEvent[]>([]);
  const [jurors, setJurors] = useState<Address[]>([]);
  const [votes, setVotes] = useState<number[]>([0, 0, 0]);
  const [rep, setRep] = useState<Rep | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ msg: string; hash?: Hex } | null>(null);
  const [lastTx, setLastTx] = useState<Hex | null>(null);
  const [reason, setReason] = useState("");
  const [tracked, setTracked] = useState<Tracked | null>(null);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [notFound, setNotFound] = useState(false);
  const botRan = useRef<Record<string, boolean>>({});
  const ai = useScam(deal);
  const [proof, setProof] = useState<string | null>(null);
  const { seal, sealTime } = useSeal(events, deal);

  useEffect(() => setReason(t("disputeReasonDefault")), [t]);

  const engineRef = useRef(engine);
  engineRef.current = engine;
  const load = useCallback(async () => {
    try {
      const d = await engine.getDeal(id);
      if (engineRef.current !== engine) return; // engine switched (e.g. ?sim=1) while loading
      setDeal(d);
      if (d.state === State.Disputed || d.votesRefund + d.votesRelease > 0) {
        const js = await engine.jurorsOf(id);
        setJurors(js);
        if (js[0] && js[0] !== ZERO) setVotes(await engine.votesOf(id, js));
      }
      engine.reputation(d.seller).then(setRep).catch(() => {});
      engine.timeline(id).then(setEvents).catch(() => {});
    } catch (e) {
      if (/No such deal/i.test(String((e as Error)?.message))) setNotFound(true);
    }
  }, [engine, id]);

  useEffect(() => {
    load();
    const a = setInterval(load, 3000);
    const b = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [load]);

  useEffect(() => {
    if (ai?.verdict === "likely_scam") mark("sawScam");
  }, [ai, mark]);

  const isBuyer = !!address && lc(deal?.buyer) === lc(address);
  const isSeller = !!address && lc(deal?.seller) === lc(address);

  // progress + bots that the buyer's page drives (safe to re-run after refresh)
  useEffect(() => {
    if (!deal || !isBuyer) return;
    if (deal.state >= State.Paid) mark("paid");
    if (deal.state >= State.Shipped && deal.state !== State.Cancelled) mark("shipped");
    if (deal.state === State.Disputed || deal.state === State.Refunded || votes.some(Boolean)) mark("disputed");
    if (deal.state === State.Refunded || (deal.state === State.Released && votes.some(Boolean))) mark("resolved");

    const k = `${deal.id}:${deal.state}`;
    const botListing = engine.mode === "sim" || !SELLER_BOT || lc(deal.seller) === lc(SELLER_BOT);
    if (deal.state === State.Paid && botListing && !botRan.current[k]) {
      botRan.current[k] = true;
      (async () => {
        await sleep(5000);
        try {
          await engine.botShip(deal.id);
        } catch (e) {
          setError({ msg: `Seller bot: ${(e as Error).message}` });
        }
        load();
      })();
    }
    if (deal.state === State.Disputed && !botRan.current[k]) {
      botRan.current[k] = true;
      (async () => {
        const why = reason || events.find((e) => e.kind === "Disputed")?.detail || "";
        for (let i = 0; i < 3; i++) {
          await sleep(i === 0 ? 2500 : 3000);
          try {
            const cur = await engine.getDeal(deal.id);
            if (cur.state !== State.Disputed) break;
            await engine.botVote(deal.id, i, why);
          } catch (e) {
            setError({ msg: `Juror bot: ${(e as Error).message}` });
          }
          await load();
        }
        refreshBalance();
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deal?.state, isBuyer, votes.join()]);

  const run = async (label: string, fn: (st: StageFn) => Promise<Hex>) => {
    setBusy(label);
    setError(null);
    setTracked({ label, stage: "checking", t0: Date.now() });
    const st: StageFn = (stage, hash) =>
      setTracked((x) => (x ? { ...x, stage, hash: hash ?? x.hash, t1: stage === "confirmed" ? Date.now() : x.t1 } : x));
    try {
      const h = await fn(st);
      setLastTx(h);
      await load();
      refreshBalance();
      return h;
    } catch (e) {
      const te = e instanceof TxError ? e : new TxError((e as Error).message);
      setError({ msg: te.reason, hash: te.hash });
      setTracked((x) => (x ? { ...x, stage: "confirmed", error: te.reason, hash: te.hash ?? x.hash } : x));
    } finally {
      setBusy(null);
    }
  };

  const pay = async () => {
    if (!deal) return;
    if (!address) await getStarted();
    await run("pay", (st) => engine.write("pay", [BigInt(deal.id)], deal.price, st));
  };

  // Autopilot: pay, then (after the cheat attempt) dispute, with pauses so a viewer can follow.
  const autoDone = useRef<Record<string, boolean>>({});
  const scammyNow = ai?.verdict === "likely_scam";
  const leftNow = deal ? Math.max(0, deal.shippedAt + deal.inspectWindow - now) : 0;
  useEffect(() => {
    if (!autopilot || !deal || busy) return;
    let key = "";
    let act: (() => void) | null = null;
    let wait = 3000;
    if (deal.state === State.Listed && progress.wallet && progress.sawScam && !progress.paid && ai && !scammyNow && !isSeller) {
      key = `pay:${deal.id}`;
      act = pay;
    } else if (deal.state === State.Shipped && isBuyer && progress.cheated && leftNow > 5 && reason.trim() && (!seal || proof)) {
      key = `dispute:${deal.id}`;
      wait = 4500;
      act = () => run("dispute", (st) => engine.write("dispute", [BigInt(deal.id), reason.trim()], undefined, st));
    }
    if (!act || autoDone.current[key]) return;
    document.getElementById("deal-action")?.scrollIntoView({ behavior: "smooth", block: "center" });
    const id = setTimeout(() => {
      autoDone.current[key] = true;
      act!();
    }, wait);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autopilot, deal?.state, deal?.id, busy, ai, scammyNow, isBuyer, isSeller, progress, leftNow > 5, !!seal, proof]);

  // Autopilot on the scam listing: bring the AI warning into view.
  useEffect(() => {
    if (!autopilot || !scammyNow) return;
    const id = setTimeout(() => {
      const el = Array.from(document.querySelectorAll<HTMLElement>("[data-ai-panel]")).find((e) => e.offsetParent);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 1200);
    return () => clearTimeout(id);
  }, [autopilot, scammyNow]);

  if (notFound)
    return (
      <p className="card card-blush p-6 font-bold">
        This deal does not exist. <Link className="underline" href="/">{t("backToListings")}</Link>
      </p>
    );
  if (!deal) return <div className="flex items-center gap-2 font-semibold"><Spinner /> Loading deal from Avalanche…</div>;

  const deadline = deal.shippedAt + deal.inspectWindow;
  const left = Math.max(0, deadline - now);
  const disputedReason = events.find((e) => e.kind === "Disputed")?.detail;
  const escrowed = deal.state === State.Paid || deal.state === State.Shipped || deal.state === State.Disputed;
  const showJury = deal.state === State.Disputed || votes.some(Boolean) || deal.state === State.Refunded;
  const lowBalance = balance !== null && balance < deal.price + BigInt("5000000000000000");
  // V2: account deals are held 7 days so a seller who recovers the account still loses.
  const accountHold = deal.inspectWindow >= 604800;
  const clock = left >= 86400 ? `${Math.floor(left / 86400)}d ${Math.floor((left % 86400) / 3600)}h` : left >= 3600 ? `${Math.floor(left / 3600)}h ${Math.floor((left % 3600) / 60)}m` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const scammy = ai?.verdict === "likely_scam";

  const actionCard = (
    <div id="deal-action" className="card card-canvas scroll-mt-24 space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="anton text-2xl">{isBuyer ? t("yourDeal") : "Deal"}</span>
        <span className="chip chip-sm bg-ink text-blush">{t(STATE_KEYS[deal.state])}</span>
      </div>
      <MoneyFlow state={deal.state} price={deal.price} />
      <div key={deal.state} className="fade-up rounded-2xl border-[3px] border-dashed border-ink/60 p-3">
        <div className="eyebrow flex items-center gap-1 opacity-80"><Icon name="chain" size={14} /> {t("onchainLabel")}</div>
        <p className="mt-1 text-[14px] font-semibold leading-snug">{t(`oc_${State[deal.state]}` as CopyKey)}</p>
      </div>

      {deal.state === State.Listed && !isSeller && (
        <>
          {scammy && (
            <p className="rounded-2xl border-[3px] border-ink bg-tomato p-3 text-[15px] font-bold">
              The AI thinks this is a scam. Even here SwapSafe protects you, because the money only moves when you confirm. But most people should walk away.
            </p>
          )}
          <HoldButton
            tone={scammy ? "ink" : "teal"}
            eyebrow={t("holdToPay")}
            label={`${avax(deal.price)} → escrow`}
            busy={busy === "pay" || funding}
            disabled={!!busy}
            onConfirm={pay}
            hint={t("payHint")}
          />
          {address && lowBalance && (
            <button className="text-xs font-bold underline" onClick={() => getStarted()}>Wallet low? Top up test AVAX</button>
          )}
        </>
      )}
      {deal.state === State.Listed && isSeller && (
        <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("cancel", (st) => engine.write("cancel", [BigInt(deal.id)], undefined, st))}>Cancel listing</button>
      )}

      {!isBuyer && !isSeller && deal.state >= State.Paid && deal.state !== State.Cancelled && (
        <div className="rounded-2xl border-[3px] border-ink bg-mist p-3 text-[14px] font-bold">
          You are watching someone else&apos;s deal. Everything here is public on-chain, but only their buyer can act.
          {legit && legit.id !== deal.id && (
            <Link href={`/deal/${legit.id}`} className="btn btn-dark mt-2 !py-1 text-xs">Buy your own gift card →</Link>
          )}
        </div>
      )}
      {deal.state === State.Paid && (
        <div className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-blush p-3 font-bold">
          <Spinner /> {t("packing")}
        </div>
      )}

      {deal.state === State.Shipped && (
        <>
          <div className={`rounded-2xl border-[3px] border-ink p-3 ${left < 20 ? "bg-tomato" : "bg-mustard"}`}>
            <div className="eyebrow">{t("timeLeft")}</div>
            <div className="anton text-5xl leading-none">{clock}</div>
            <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-ink bg-canvas">
              <div className="h-full bg-ink transition-all duration-1000" style={{ width: `${(left / Math.max(1, deal.inspectWindow)) * 100}%` }} />
            </div>
            <p className="mt-2 text-[13px] font-bold">
              {accountHold
                ? "Account hold: the contract keeps the money for 7 days, so a seller who pulls the account back with a recovery email still loses. Nobody can release it early."
                : "If you do nothing, the contract pays the seller when this hits zero."}
            </p>
          </div>
          {isBuyer && left > 0 && (
            <>
              {!accountHold && <button className="btn btn-primary w-full" disabled={!!busy} onClick={() => run("accept", (st) => engine.write("accept", [BigInt(deal.id)], undefined, st))}>
                {busy === "accept" ? <Spinner /> : <Icon name="check" />} {t("acceptBtn")}
              </button>}
              <div className="rounded-2xl border-[3px] border-ink bg-blush p-3">
                <label className="eyebrow mb-1 block" htmlFor="reason">What's wrong?</label>
                <textarea id="reason" className="field resize-none" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                <div className="mt-3">
                  <HoldButton
                    tone="tomato"
                    eyebrow={t("holdToDispute")}
                    label={t("disputeBtn")}
                    busy={busy === "dispute"}
                    disabled={!!busy || !reason.trim()}
                    onConfirm={() => run("dispute", (st) => engine.write("dispute", [BigInt(deal.id), reason.trim()], undefined, st))}
                  />
                  <p className="mt-2 text-[12px] font-semibold opacity-80">Opening a dispute costs 0.001 AVAX. You get it back if the jury agrees with you, so spam disputes cost money and honest ones are free.</p>
                </div>
              </div>
            </>
          )}
          {left === 0 && (
            <>
              <p className="text-[15px] font-semibold">{t("windowOver")}</p>
              <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("claim", (st) => engine.write("claimAfterTimeout", [BigInt(deal.id)], undefined, st))}>{t("releaseNow")}</button>
            </>
          )}
        </>
      )}

      {deal.state === State.Disputed && (
        <div className="flex items-center gap-3 rounded-2xl border-[3px] border-ink bg-mustard p-3 font-bold"><Spinner /> {t("juryWorking")}</div>
      )}
      {deal.state === State.Refunded && <div className="pop rounded-2xl border-[3px] border-ink bg-mint p-4 text-lg font-bold"><Icon name="refund" className="mr-1 -mt-1" /> {t("refundedBanner")}</div>}
      {deal.state === State.Released && <div className="rounded-2xl border-[3px] border-ink bg-mint p-4 font-bold"><Icon name="check" className="mr-1 -mt-1" /> {t("releasedBanner")}</div>}

      {lastTx && (
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
          <span className="opacity-70">Your last transaction</span>
          <TxLink hash={lastTx} />
        </div>
      )}
      {error && (
        <div className="shake rounded-2xl border-[3px] border-ink bg-tomato p-3 text-sm font-bold">
          Blocked: {error.msg} <TxLink hash={error.hash} />
          {/not for sale/i.test(error.msg) && legit && legit.id !== deal.id && (
            <Link href={`/deal/${legit.id}`} className="btn btn-dark mt-2 !py-1 text-xs">Someone was faster. Open another gift card →</Link>
          )}
        </div>
      )}
    </div>
  );

  // Account age comes from the listing (as OLX shows it); a days-old account is never "trusted".
  const freshAccount = deal.terms.sellerAgeDays !== undefined && deal.terms.sellerAgeDays < 7;
  const details = (
    <div className="card card-blush overflow-hidden p-5 sm:p-6">
      <div className="stripes pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative">
        <div className="flex items-end gap-3">
          <ItemArt deal={deal} size={112} />
          <span className="num text-4xl">{String(deal.id + 1).padStart(2, "0")}</span>
          {scammy && <span className="stamp ml-auto bg-tomato">{t("risk_likely_scam")}</span>}
        </div>
        <h1 className="anton mt-5 text-[clamp(2.2rem,6vw,3.4rem)] leading-[.92]">{deal.title}</h1>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3">
          {deal.terms.pricePKR ? <span className="anton text-4xl">{pkr(deal.terms.pricePKR)}</span> : null}
          <span className="text-sm font-bold opacity-70">{avax(deal.price)} test money in escrow</span>
        </div>
        {deal.terms.description && <p className="mt-3 text-[16px] font-semibold leading-relaxed">{deal.terms.description}</p>}
        {deal.terms.condition.length > 0 && (
          <div className="mt-4">
            <div className="eyebrow mb-2">{t("conditionTitle")}</div>
            <div className="flex flex-wrap gap-2">{deal.terms.condition.map((c, i) => <span key={i} className="chip chip-sm normal-case"><Icon name="check" size={13} /> {c}</span>)}</div>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t-[3px] border-ink pt-4 text-sm font-semibold">
          <span>{t("sellerProfile")}:</span>
          <AddrLink address={deal.seller} />
          {rep && (
            <span className={`chip chip-sm ${rep.disputesLost > 0 ? "bg-tomato" : rep.completed >= 3 && !freshAccount ? "bg-mint" : "bg-canvas"}`}>
              {rep.disputesLost > 0 ? t("flagged") : rep.completed >= 3 && !freshAccount ? t("trusted") : t("newSeller")} · {rep.completed} done · {rep.disputesLost} lost
            </span>
          )}
          {rep && rep.disputesLost > 0 && (engine.mode === "sim" || (SELLER_BOT && lc(deal.seller) === lc(SELLER_BOT))) && (
            <span className="w-full text-xs font-semibold opacity-80">This is our demo seller bot. Every judge who proves a dead code adds a lost dispute to its record, on-chain and permanent. The scam check uses the history the listing states, so the demo stays readable.</span>
          )}
          {freshAccount && <span className="chip chip-sm bg-mustard">Listing account {deal.terms.sellerAgeDays === 0 ? "made today" : `${deal.terms.sellerAgeDays} day old`}</span>}
          {deal.buyer !== ZERO && (
            <>
              <span className="ml-2">Buyer:</span>
              <AddrLink address={deal.buyer} />
              {isBuyer && <span className="chip chip-sm bg-teal text-canvas">you</span>}
            </>
          )}
        </div>
      </div>
    </div>
  );

  const jury = showJury && jurors.length > 0 ? <JuryPanel deal={deal} jurors={jurors} votes={votes} reason={disputedReason} seal={seal} sealTime={sealTime} /> : null;
  const sealPanel = deal.state >= State.Shipped && deal.state !== State.Cancelled ? (
    <SealPanel deal={deal} events={events} isBuyer={isBuyer} onProof={(r) => { setReason(r); setProof(r); }} />
  ) : null;
  // The blocked cheat attempt is not an on-chain event; slot it in by time (chain events keep their order).
  const merged = extra.reduce((acc, x) => {
    const i = acc.findIndex((e) => (e.time ?? 0) > (x.time ?? 0));
    return i < 0 ? [...acc, x] : [...acc.slice(0, i), x, ...acc.slice(i)];
  }, events);
  const timeline = <Timeline events={merged} />;
  const chain = <ChainPanel deal={deal} tracked={tracked} events={merged} />;
  const cheat = escrowed ? (
    <CheatPanel deal={deal} auto={autopilot && isBuyer && deal.state === State.Shipped && !progress.cheated} onResult={(r) => setExtra((x) => [...x, { kind: "Reverted", detail: r.reason, tx: r.hash, time: Math.floor(Date.now() / 1000) }])} />
  ) : null;

  const recap = isBuyer && (deal.state === State.Refunded || deal.state === State.Released) ? <Recap deal={deal} events={[...events, ...extra]} /> : null;

  return (
    <div className="space-y-5">
      <Link href="/" className="btn btn-ghost !py-1.5 text-sm">← {t("backToListings")}</Link>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {recap && <div className="md:hidden">{recap}</div>}
          {juryFocus && jury ? jury : details}
          <div className="space-y-6 md:hidden">
            {actionCard}
            {sealPanel}
            {chain}
            <div data-ai-panel><AiPanel ai={ai} /></div>
            {cheat}
          </div>
          {!juryFocus && jury}
          {timeline}
        </div>
        <div className="space-y-6">
          {recap && <div className="hidden md:block">{recap}</div>}
          <div className="hidden md:block">{actionCard}</div>
          {sealPanel && <div className="hidden md:block">{sealPanel}</div>}
          <div className="hidden md:block">{chain}</div>
          <div data-ai-panel className="hidden md:block"><AiPanel ai={ai} /></div>
          <div className="hidden md:block">{cheat}</div>
          {deal.state === State.Listed && <ShareBox deal={deal} />}
        </div>
      </div>
    </div>
  );
}
