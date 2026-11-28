"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { parseEther } from "viem";
import { useApp } from "@/lib/app";
import { scamCheck } from "@/lib/scamCheck";
import type { ScamCheckResponse } from "@/lib/ai/types";
import AiPanel from "@/components/AiPanel";
import { Spinner } from "@/components/ui";
import { TxError } from "@/lib/types";

export default function Sell() {
  const { t, engine, address, getStarted } = useApp();
  const router = useRouter();
  const [title, setTitle] = useState("Google Play gift card, Rs 3,000");
  const [pricePKR, setPricePKR] = useState(2800);
  const [priceAvax, setPriceAvax] = useState("0.01");
  const [description, setDescription] = useState("Unused Google Play code, Pakistan region. Code is sealed on-chain when I deliver, so you can check it before releasing the money.");
  const [condition, setCondition] = useState("Unused, full balance\nPakistan region\nCode sealed on-chain at delivery");
  const [windowSec, setWindowSec] = useState(120);
  const [ai, setAi] = useState<ScamCheckResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setAi(null);
    const h = setTimeout(async () => {
      const rep = address ? await engine.reputation(address).catch(() => undefined) : undefined;
      setAi(await scamCheck({ title, price: pricePKR, priceCurrency: "PKR", description: `${description}. ${condition.replace(/\n/g, ". ")}`, sellerRep: rep, sellerAgeDays: 0 }));
    }, 700);
    return () => clearTimeout(h);
  }, [title, pricePKR, description, condition, address, engine]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (!address) await getStarted();
      const terms = JSON.stringify({ kind: "digital", delivery: "code", description, condition: condition.split("\n").map((s) => s.trim()).filter(Boolean), pricePKR, sellerAgeDays: 0 });
      await engine.write("createDeal", [title, terms, parseEther(priceAvax || "0"), windowSec]);
      const ds = await engine.listDeals();
      const mine = ds.find((d) => d.title === title && d.seller.toLowerCase() === (address || "").toLowerCase());
      router.push(mine ? `/deal/${mine.id}` : "/");
    } catch (e) {
      setErr(e instanceof TxError ? e.reason : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = "field mt-1";
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="card card-canvas space-y-4 p-5 sm:p-6">
        <div>
          <h1 className="anton text-5xl leading-none">{t("sellTitle")}</h1>
          <p className="mt-2 font-semibold opacity-80">{t("sellSub")}</p>
        </div>
        <label className="block text-sm font-bold">Title<input className={field} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold">Price (Rs)<input type="number" className={field} value={pricePKR} onChange={(e) => setPricePKR(Number(e.target.value))} /></label>
          <label className="block text-sm font-bold">Escrow amount (test AVAX)<input className={field} value={priceAvax} onChange={(e) => setPriceAvax(e.target.value)} /></label>
        </div>
        <label className="block text-sm font-bold">Description<textarea rows={3} className={field} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <label className="block text-sm font-bold">Condition checklist (one per line)<textarea rows={3} className={field} value={condition} onChange={(e) => setCondition(e.target.value)} /></label>
        <label className="block text-sm font-bold">Buyer check window
          <select className={field} value={windowSec} onChange={(e) => setWindowSec(Number(e.target.value))}>
            <option value={60}>60 seconds (demo)</option>
            <option value={120}>2 minutes (demo)</option>
            <option value={172800}>48 hours (real life)</option>
          </select>
        </label>
        <button className="btn btn-primary w-full !py-3 text-lg" disabled={busy || !title} onClick={submit}>{busy ? <Spinner /> : "📝"} {t("createBtn")}</button>
        {err && <p className="text-sm font-bold text-bad">Reverted: {err}</p>}
      </div>
      <div><AiPanel ai={ai} /></div>
    </div>
  );
}
