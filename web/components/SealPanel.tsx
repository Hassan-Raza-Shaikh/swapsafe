"use client";
import { useEffect, useRef, useState } from "react";
import type { Hex } from "viem";
import { useApp } from "@/lib/app";
import { hashSecret, issuerCheck, issuerName, sealOf, secretInReason } from "@/lib/seal";
import Icon from "./Icon";
import { State, type DealView, type TLEvent } from "@/lib/types";
import { sleep, Spinner, TxLink } from "./ui";

const hhmm = (s: number) => new Date(s * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const mid = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;
const gap = (s: number) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;

export function useSeal(events: TLEvent[], deal: DealView | null) {
  const shipped = events.find((e) => e.kind === "Shipped");
  const seal = sealOf(shipped?.detail);
  const sealTime = shipped?.time ?? deal?.shippedAt ?? 0;
  return { seal, sealTime, shipped };
}

/** Evidence anyone can re-check: the opened code hashes to the on-chain seal, plus the issuer's redeem time. */
export function Evidence({ secret, seal, sealTime, dark = false, issuer = "Steam" }: { secret: string; seal: Hex; sealTime: number; dark?: boolean; issuer?: string }) {
  const fp = hashSecret(secret);
  const ok = fp.toLowerCase() === seal.toLowerCase();
  const iss = issuerCheck(sealTime);
  const before = iss.redeemedAt < sealTime;
  const row = `flex items-start gap-2 rounded-xl border-2 p-2 text-[13px] font-semibold ${dark ? "border-canvas/40" : "border-ink"}`;
  return (
    <div className="space-y-2">
      <div className={row}>
        <Icon name={ok ? "check" : "x"} size={18} className="mt-0.5" />
        <span>
          <b>Code matches the seal.</b> Hash of <code className="break-all font-mono">{secret}</code> is <code className="font-mono">{mid(fp)}</code>, the same fingerprint the seller locked on-chain at {hhmm(sealTime)}.{" "}
          {ok ? "So this is exactly what the seller delivered. Neither side can claim a different code." : "This is NOT what the seller sealed."}
        </span>
      </div>
      {ok && (
        <div className={row}>
          <Icon name="clock" size={18} className="mt-0.5" />
          <span>
            <b>{issuer[0].toUpperCase() + issuer.slice(1)} says: already redeemed at {hhmm(iss.redeemedAt)}</b>, that is {gap(Math.abs(sealTime - iss.redeemedAt))} {before ? "before" : "after"} the seal.{" "}
            <span className="opacity-70">(Simulated issuer lookup for the demo.)</span>
          </span>
        </div>
      )}
      {ok && (
        <div className={`rounded-xl border-2 p-2 text-[13px] font-bold ${dark ? "border-blush text-blush" : "border-ink bg-tomato"}`}>
          {before
            ? "Used before it was sealed means it was dead when the seller sent it. The seller lied, so the buyer should be refunded."
            : "Used after it was sealed means the buyer redeemed it. The buyer is lying, so the seller should be paid."}
        </div>
      )}
    </div>
  );
}

export default function SealPanel({
  deal,
  events,
  isBuyer,
  onProof,
}: {
  deal: DealView;
  events: TLEvent[];
  isBuyer: boolean;
  onProof: (reason: string) => void;
}) {
  const { engine, autopilot, progress } = useApp();
  const { seal, sealTime, shipped } = useSeal(events, deal);
  const [secret, setSecret] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const autoRan = useRef(false);
  const disputedReason = events.find((e) => e.kind === "Disputed")?.detail;
  const publicSecret = secretInReason(disputedReason);
  const isCode = deal.terms.delivery === "code" || /gift card|steam wallet/i.test(deal.title);
  const issuer = issuerName(deal.title);

  const open = async () => {
    setBusy(true);
    setErr(null);
    try {
      setSecret(await engine.reveal(deal.id));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const check = () => {
    if (!secret || !seal) return;
    setChecked(true);
    const iss = issuerCheck(sealTime);
    onProof(`Code «${secret}» matches the on-chain seal, but ${issuer} says it was already redeemed at ${hhmm(iss.redeemedAt)}, before it was sealed on-chain at ${hhmm(sealTime)}.`);
  };

  // Autopilot: after the cheat attempt, open the code and check it so the viewer sees the proof.
  useEffect(() => {
    if (!autopilot || !isBuyer || !seal || deal.state !== State.Shipped || !progress.cheated || autoRan.current) return;
    autoRan.current = true;
    (async () => {
      document.getElementById("seal-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      await sleep(1500);
      try {
        const s = await engine.reveal(deal.id);
        setSecret(s);
        await sleep(2500);
        setChecked(true);
        const iss = issuerCheck(sealTime);
        onProof(`Code «${s}» matches the on-chain seal, but ${issuer} says it was already redeemed at ${hhmm(iss.redeemedAt)}, before it was sealed on-chain at ${hhmm(sealTime)}.`);
      } catch (e) {
        setErr((e as Error).message);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autopilot, isBuyer, seal, deal.state, progress.cheated]);

  if (!seal || !shipped) return null;
  const fpOk = secret ? hashSecret(secret).toLowerCase() === seal.toLowerCase() : null;

  return (
    <div id="seal-panel" className="card card-mint scroll-mt-24 overflow-hidden p-5">
      <div className="dots pointer-events-none absolute inset-0 opacity-30" />
      <div className="relative space-y-3">
        <h3 className="anton flex items-center gap-2 text-3xl leading-none"><Icon name="seal" size={28} /> Sealed delivery</h3>
        <p className="text-[14px] font-semibold leading-snug">
          When the seller delivered, they put the code&apos;s <b>fingerprint</b> (a keccak256 hash) on-chain. Only the real code produces this fingerprint, and the block
          timestamp shows exactly when it was sent. So nobody can later change their story.
        </p>
        <div className="rounded-2xl border-[3px] border-ink bg-canvas p-3 text-[13px] font-semibold">
          <div className="eyebrow">Seal on-chain</div>
          <code className="block break-all font-mono text-[12px]">{seal}</code>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <span>Locked at {hhmm(sealTime)}{shipped.block ? ` in block #${shipped.block}` : ""}</span>
            <TxLink hash={shipped.tx} />
          </div>
        </div>

        {isBuyer && deal.state === State.Shipped && !secret && (
          <button className="btn btn-dark w-full" disabled={busy} onClick={open}>
            {busy ? <Spinner /> : <Icon name="mail" />} Open the {isCode ? "code" : "delivery"}
          </button>
        )}
        {secret && (
          <div className="space-y-2">
            <div className="rounded-2xl border-[3px] border-ink bg-white p-3">
              <div className="eyebrow">What the seller sent you</div>
              <code className="block break-all font-mono text-lg font-bold">{secret}</code>
            </div>
            {!checked && <div className={`rounded-2xl border-[3px] border-ink p-3 text-[14px] font-bold ${fpOk ? "bg-mint" : "bg-tomato"}`}>
              {fpOk
                ? "Fingerprint matches the seal. This is provably what the seller delivered, so neither of you can claim a different code later."
                : "Fingerprint does not match the seal. The seller sent something other than what they sealed."}
            </div>}
            {isCode && fpOk && !checked && deal.state === State.Shipped && (
              <button className="btn btn-primary w-full" onClick={check}>
                <Icon name="search" /> Check if it was already redeemed ({issuer})
              </button>
            )}
            {checked && <Evidence secret={secret} seal={seal} sealTime={sealTime} issuer={issuer} />}
            {checked && deal.state === State.Shipped && (
              <p className="text-[13px] font-bold">The proof is copied into the dispute box. Open the dispute and the jury sees the same check.</p>
            )}
          </div>
        )}
        {!isBuyer && !publicSecret && (
          <p className="text-[13px] font-semibold opacity-80">Only the buyer can open it. If there is a dispute, the code is published with it and anyone can check it against this seal.</p>
        )}
        {!secret && publicSecret && <Evidence secret={publicSecret} seal={seal} sealTime={sealTime} issuer={issuer} />}
        {!isCode && (
          <p className="text-[13px] font-semibold opacity-80">
            {deal.inspectWindow >= 604800
              ? "This is an account deal, so the contract holds the money for 7 days. A seller who recovers the account during that week still loses the dispute."
              : `Accounts and skins get a longer check window (${deal.terms.realWindow || "7 days"} in real use), so a seller who recovers the account later still loses the dispute.`}
          </p>
        )}
        {err && <p className="rounded-xl border-2 border-ink bg-tomato p-2 text-sm font-bold">{err}</p>}
      </div>
    </div>
  );
}
