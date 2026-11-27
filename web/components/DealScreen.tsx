"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Address, Hex } from "viem";
import { useApp } from "@/lib/app";
import { State, STATE_KEYS, TxError, type DealView, type Rep, type TLEvent } from "@/lib/types";
import AiPanel from "./AiPanel";
import CheatPanel from "./CheatPanel";
import JuryPanel from "./JuryPanel";
import Timeline from "./Timeline";
import { AddrLink, avax, emojiFor, pkr, sleep, Spinner, TxLink } from "./ui";
import { useScam } from "./useScam";

const ZERO = "0x0000000000000000000000000000000000000000";
const lc = (a?: string) => (a || "").toLowerCase();

export default function DealScreen({ id, juryFocus = false }: { id: number; juryFocus?: boolean }) {
  const { t, engine, address, getStarted, mark, refreshBalance, balance, funding } = useApp();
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
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [notFound, setNotFound] = useState(false);
  const botRan = useRef<Record<string, boolean>>({});
  const ai = useScam(deal);

  useEffect(() => setReason(t("disputeReasonDefault")), [t]);

  const load = useCallback(async () => {
    try {
      const d = await engine.getDeal(id);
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
    if (deal.state === State.Paid && !botRan.current[k]) {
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

  const run = async (label: string, fn: () => Promise<Hex>) => {
    setBusy(label);
    setError(null);
    try {
      const h = await fn();
      setLastTx(h);
      await load();
      refreshBalance();
      return h;
    } catch (e) {
      const te = e instanceof TxError ? e : new TxError((e as Error).message);
      setError({ msg: te.reason, hash: te.hash });
    } finally {
      setBusy(null);
    }
  };

  const pay = async () => {
    if (!deal) return;
    if (!address) await getStarted();
    await run("pay", () => engine.write("pay", [BigInt(deal.id)], deal.price));
  };

  if (notFound) return <p className="card p-6">This deal does not exist. <Link className="text-brand underline" href="/">{t("backToListings")}</Link></p>;
  if (!deal) return <div className="flex items-center gap-2 text-muted"><Spinner /> Loading deal from Avalanche…</div>;

  const deadline = deal.shippedAt + deal.inspectWindow;
  const left = Math.max(0, deadline - now);
  const disputedReason = events.find((e) => e.kind === "Disputed")?.detail;
  const escrowed = deal.state === State.Paid || deal.state === State.Shipped || deal.state === State.Disputed;
  const showJury = deal.state === State.Disputed || votes.some(Boolean) || deal.state === State.Refunded;
  const lowBalance = balance !== null && balance < deal.price + BigInt("5000000000000000");

  const actionCard = (
    <div className="card space-y-3 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Status</span>
        <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-card">{t(STATE_KEYS[deal.state])}</span>
      </div>

      {deal.state === State.Listed && !isSeller && (
        <>
          {ai?.verdict === "likely_scam" && (
            <p className="rounded-xl bg-bad/10 p-3 text-sm text-bad">The AI thinks this is a scam. With SwapSafe you would still be protected, because the money stays in escrow, but most people should walk away here.</p>
          )}
          <button className={`btn w-full text-base ${ai?.verdict === "likely_scam" ? "btn-ghost" : "btn-primary"}`} onClick={pay} disabled={!!busy || funding}>
            {busy === "pay" || funding ? <Spinner /> : "🔒"} {t("payBtn")} · {avax(deal.price)}
          </button>
          <p className="text-xs text-muted">{t("payHint")}</p>
          {address && lowBalance && <button className="text-xs text-brand underline" onClick={() => getStarted()}>Top up test AVAX</button>}
        </>
      )}
      {deal.state === State.Listed && isSeller && (
        <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("cancel", () => engine.write("cancel", [BigInt(deal.id)]))}>Cancel listing</button>
      )}

      {deal.state === State.Paid && (
        <div className="rounded-xl bg-brand/10 p-3 text-sm">
          <div className="font-semibold">🔒 {avax(deal.price)} {t("sentToEscrow")}</div>
          <div className="mt-1 flex items-center gap-2 text-muted"><Spinner /> {t("packing")}</div>
        </div>
      )}

      {deal.state === State.Shipped && (
        <>
          <div className="rounded-xl bg-brand/10 p-3">
            <div className="text-xs text-muted">{t("timeLeft")}</div>
            <div className={`display text-3xl font-bold ${left < 15 ? "text-bad" : ""}`}>{`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand transition-all" style={{ width: `${(left / Math.max(1, deal.inspectWindow)) * 100}%` }} /></div>
          </div>
          {isBuyer && left > 0 && (
            <>
              <button className="btn btn-primary w-full" disabled={!!busy} onClick={() => run("accept", () => engine.write("accept", [BigInt(deal.id)]))}>
                {busy === "accept" ? <Spinner /> : "✅"} {t("acceptBtn")}
              </button>
              <div className="rounded-xl border border-bad/30 p-3">
                <textarea className="w-full resize-none rounded-lg border border-line bg-card p-2 text-sm" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                <button className="btn btn-bad mt-2 w-full text-base" disabled={!!busy || !reason.trim()} onClick={() => run("dispute", () => engine.write("dispute", [BigInt(deal.id), reason.trim()]))}>
                  {busy === "dispute" ? <Spinner /> : "🧱"} {t("disputeBtn")}
                </button>
              </div>
            </>
          )}
          {left === 0 && (
            <>
              <p className="text-sm text-muted">{t("windowOver")}</p>
              <button className="btn btn-ghost w-full" disabled={!!busy} onClick={() => run("claim", () => engine.write("claimAfterTimeout", [BigInt(deal.id)]))}>{t("releaseNow")}</button>
            </>
          )}
        </>
      )}

      {deal.state === State.Disputed && <div className="flex items-center gap-2 rounded-xl bg-warn/10 p-3 text-sm text-warn"><Spinner /> {t("juryWorking")}</div>}
      {deal.state === State.Refunded && <div className="pop rounded-xl bg-good/15 p-3 font-semibold text-good">💸 {t("refundedBanner")}</div>}
      {deal.state === State.Released && <div className="rounded-xl bg-good/10 p-3 font-semibold text-good">✅ {t("releasedBanner")}</div>}

      {lastTx && <div className="flex justify-between text-xs"><span className="text-muted">Your last transaction</span><TxLink hash={lastTx} /></div>}
      {error && (
        <div className="shake rounded-xl border border-bad/40 bg-bad/10 p-3 text-sm text-bad">
          <b>Reverted:</b> {error.msg} <TxLink hash={error.hash} />
        </div>
      )}
    </div>
  );

  const details = (
    <div className="card overflow-hidden">
      <div className="grid h-40 place-items-center bg-gradient-to-br from-line/40 to-line/80 text-7xl">{emojiFor(deal.title, deal.terms.emoji)}</div>
      <div className="space-y-3 p-5">
        <h1 className="display text-2xl font-bold leading-tight">{deal.title}</h1>
        <div className="flex flex-wrap items-baseline gap-x-3">
          {deal.terms.pricePKR ? <span className="display text-2xl font-bold">{pkr(deal.terms.pricePKR)}</span> : null}
          <span className="text-sm text-muted">{avax(deal.price)} on Fuji testnet</span>
        </div>
        {deal.terms.description && <p className="text-sm leading-relaxed">{deal.terms.description}</p>}
        {deal.terms.condition.length > 0 && (
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{t("conditionTitle")}</div>
            <ul className="space-y-1 text-sm">{deal.terms.condition.map((c, i) => <li key={i}>☑️ {c}</li>)}</ul>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
          <span className="text-muted">{t("sellerProfile")}:</span>
          <AddrLink address={deal.seller} />
          {rep && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${rep.disputesLost > 0 ? "bg-bad/10 text-bad" : rep.completed >= 3 ? "bg-good/10 text-good" : "bg-line text-muted"}`}>
              {rep.disputesLost > 0 ? t("flagged") : rep.completed >= 3 ? t("trusted") : t("newSeller")} · {rep.completed} done · {rep.disputesLost} lost
            </span>
          )}
          {deal.buyer !== ZERO && <><span className="text-muted">Buyer:</span><AddrLink address={deal.buyer} />{isBuyer && <span className="text-xs text-brand">({t("yourDeal")})</span>}</>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <Link href="/" className="text-sm text-muted hover:text-ink">← {t("backToListings")}</Link>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {juryFocus && showJury && jurors.length > 0 ? <JuryPanel deal={deal} jurors={jurors} votes={votes} reason={disputedReason} /> : details}
          <div className="md:hidden">{actionCard}</div>
          {!juryFocus && showJury && jurors.length > 0 && <JuryPanel deal={deal} jurors={jurors} votes={votes} reason={disputedReason} />}
          <Timeline events={[...events, ...extra].sort((a, b) => (a.time ?? 9e12) - (b.time ?? 9e12))} />
        </div>
        <div className="space-y-4">
          <div className="hidden md:block">{actionCard}</div>
          <AiPanel ai={ai} />
          {escrowed && <CheatPanel deal={deal} onResult={(r) => setExtra((x) => [...x, { kind: "Reverted", detail: r.reason, tx: r.hash, time: Math.floor(Date.now() / 1000) }])} />}
        </div>
      </div>
    </div>
  );
}
