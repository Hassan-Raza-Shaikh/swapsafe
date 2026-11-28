// Demo bots (server-side keys, Fuji only): fund burner wallets, seller ships,
// jurors vote, and the scammer seller tries to grab escrowed money.
import { NextResponse } from "next/server";
import { createPublicClient, createWalletClient, fallback, http, isAddress, parseEther, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { chain, RPC_URL, SWAPSAFE_ADDRESS, SWAPSAFE_ABI, FAUCET_ADDRESS, FAUCET_ABI, HAS_DEPLOYMENT } from "@/lib/config";
import { revertReason } from "@/lib/engine/revert";
import { CATALOG, isLegitTitle } from "@/lib/catalog";
import { secretFor, sealNote } from "@/lib/seal";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const RPCS = [RPC_URL, "https://api.avax-test.network/ext/bc/C/rpc", "https://avalanche-fuji-c-chain-rpc.publicnode.com"].filter((u, i, a) => a.indexOf(u) === i);
const rpc = () => fallback(RPCS.map((u) => http(u, { retryCount: 2 })));
const pub = createPublicClient({ chain, transport: rpc() });
const norm = (k?: string) => (k ? ((k.startsWith("0x") ? k : `0x${k}`) as Hex) : undefined);
const sellerKey = norm(process.env.BOT_SELLER_KEY?.trim());
const funderKey = norm(process.env.BOT_FUNDER_KEY?.trim()) || sellerKey;
const jurorKeys = (process.env.BOT_JUROR_KEYS || "").split(",").map((s) => norm(s.trim())).filter(Boolean) as Hex[];

function wallet(key: Hex) {
  const account = privateKeyToAccount(key);
  return { account, client: createWalletClient({ account, chain, transport: rpc() }) };
}

// One bot key = one nonce sequence. Restock, ship, fund and cheat can arrive at
// the same moment from different judges, so writes per key run one at a time
// (within this instance) and retry once if another instance took the nonce.
const locks = new Map<string, Promise<unknown>>();
function serial<T>(key: Hex, fn: () => Promise<T>): Promise<T> {
  const id = privateKeyToAccount(key).address;
  const run = (locks.get(id) || Promise.resolve()).then(() => retryNonce(fn));
  locks.set(id, run.catch(() => undefined));
  return run;
}
async function retryNonce<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (!/nonce|replacement|already known|underpriced/i.test(String((e as Error)?.message))) throw e;
    await new Promise((r) => setTimeout(r, 1500));
    return fn();
  }
}

// Demo secrets are derived from a server-only seed, so the code can be handed to the
// buyer after delivery while only its hash goes on-chain.
const secretSeed = () => `${sellerKey}:${SWAPSAFE_ADDRESS}`;

const recentFunds = new Map<string, number>();
let lastRestock = 0;

async function getDeal(id: number) {
  return (await pub.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "getDeal", args: [BigInt(id)] })) as {
    seller: Address;
    buyer: Address;
    state: number;
    shippedAt: number;
    inspectWindow: number;
    title: string;
  };
}

const NET_ERR = /HTTP request failed|fetch failed|timed? ?out|network|ECONN|socket/i;

const err = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!HAS_DEPLOYMENT) return err("Contracts not deployed yet", 503);
  let body: { action?: string; address?: string; dealId?: number; index?: number; reason?: string; kind?: string };
  try {
    body = await req.json();
  } catch {
    return err("Bad JSON");
  }
  try {
    switch (body.action) {
      case "fund": {
        const to = body.address;
        if (!to || !isAddress(to)) return err("Bad address");
        if (!funderKey) return err("Funder not configured", 503);
        const bal = await pub.getBalance({ address: to });
        if (bal >= parseEther("0.02")) return NextResponse.json({ skipped: true });
        const last = recentFunds.get(to.toLowerCase()) || 0;
        if (Date.now() - last < 60_000) return NextResponse.json({ skipped: true });
        recentFunds.set(to.toLowerCase(), Date.now());
        const { client } = wallet(funderKey);
        const hash = await serial(funderKey, async () => {
          let h: Hex;
          try {
            // Faucet.dripTo pays out test AVAX; our server pays the gas.
            h = await client.writeContract({ address: FAUCET_ADDRESS, abi: FAUCET_ABI, functionName: "dripTo", args: [to], chain });
          } catch {
            // Faucet cooldown/empty: fall back to a direct transfer from the funder.
            h = await client.sendTransaction({ to, value: parseEther("0.025"), chain });
          }
          await pub.waitForTransactionReceipt({ hash: h });
          return h;
        });
        return NextResponse.json({ hash });
      }
      case "ship": {
        if (!sellerKey) return err("Seller bot not configured", 503);
        const id = Number(body.dealId);
        const d = await getDeal(id);
        const { account, client } = wallet(sellerKey);
        if (d.seller.toLowerCase() !== account.address.toLowerCase()) return err("Not a bot listing");
        if (d.state !== 1) return NextResponse.json({ skipped: true });
        const secret = secretFor(secretSeed(), id, d.title);
        const what = /account|netflix|valorant/i.test(d.title) ? "Login" : /skin|cs2|awp/i.test(d.title) ? "Trade offer" : "Code";
        const hash = await serial(sellerKey, async () => {
          if ((await getDeal(id)).state !== 1) return undefined; // shipped by a parallel request
          const h = await client.writeContract({
            address: SWAPSAFE_ADDRESS,
            abi: SWAPSAFE_ABI,
            functionName: "markShipped",
            args: [BigInt(id), sealNote(secret, what)],
            chain,
          });
          await pub.waitForTransactionReceipt({ hash: h });
          return h;
        });
        if (!hash) return NextResponse.json({ skipped: true });
        return NextResponse.json({ hash });
      }
      case "reveal": {
        if (!sellerKey) return err("Seller bot not configured", 503);
        const id = Number(body.dealId);
        const d = await getDeal(id);
        if (d.seller.toLowerCase() !== privateKeyToAccount(sellerKey).address.toLowerCase()) return err("Not a bot listing");
        if (![2, 3, 4, 5].includes(d.state)) return err("Not delivered yet");
        return NextResponse.json({ secret: secretFor(secretSeed(), id, d.title) });
      }
      case "vote": {
        const id = Number(body.dealId);
        const idx = Number(body.index);
        const jurors = (await pub.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "jurorsOf", args: [BigInt(id)] })) as Address[];
        const target = jurors[idx]?.toLowerCase();
        const key = jurorKeys.find((k) => privateKeyToAccount(k).address.toLowerCase() === target);
        if (!key) return err("Juror bot key not found", 503);
        const d = await getDeal(id);
        if (d.state !== 4) return NextResponse.json({ skipped: true });
        const voted = Number(await pub.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "voteOf", args: [BigInt(id), jurors[idx]] }));
        if (voted) return NextResponse.json({ skipped: true });
        const refund = /redeem|already used|before it was sealed|invalid|recover|brick|eent|fake|empty|scam|not.*(same|working)/i.test(body.reason || "") || Math.random() < 0.5;
        const { client } = wallet(key);
        const hash = await serial(key, async () => {
          const h = await client.writeContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "vote", args: [BigInt(id), refund], chain });
          await pub.waitForTransactionReceipt({ hash: h });
          return h;
        });
        return NextResponse.json({ hash, refund });
      }
      case "restock": {
        // Keeps at least 2 buyable demo gift cards (and one of each catalog item) listed.
        if (!sellerKey) return err("Seller bot not configured", 503);
        const now = Date.now();
        if (now - lastRestock < 20_000) return NextResponse.json({ skipped: true });
        const { account, client } = wallet(sellerKey);
        const count = Number(await pub.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "dealCount" }));
        const from = Math.max(0, count - 40);
        const ids = Array.from({ length: count - from }, (_, i) => from + i);
        const deals = (await Promise.all(ids.map((i) => getDeal(i)))).filter((d) => d.seller.toLowerCase() === account.address.toLowerCase());
        const openLegit = deals.filter((d) => d.state === 0 && isLegitTitle(d.title)).length;
        const missing = CATALOG.find((c) => c.role !== "legit" && !deals.some((d) => d.title === c.title));
        const item = openLegit < 2 ? CATALOG[0] : missing;
        if (!item) return NextResponse.json({ skipped: true, open: openLegit });
        lastRestock = now;
        const price = parseEther(item.priceAvax);
        // V2: the seller locks a deposit (10%, min 0.001) that is slashed if they lose a dispute.
        const deposit = (await pub.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: "sellerDeposit", args: [price] })) as bigint;
        // Accounts use the account kind: the contract holds the money 7 days (recovery window).
        const isAccount = item.terms.delivery === "account";
        const hash = await serial(sellerKey, async () => {
          const h = await client.writeContract({
            address: SWAPSAFE_ADDRESS,
            abi: SWAPSAFE_ABI,
            functionName: isAccount ? "createDealKind" : "createDeal",
            args: isAccount ? [item.title, JSON.stringify(item.terms), price, item.window, 1] : [item.title, JSON.stringify(item.terms), price, item.window],
            value: deposit,
            chain,
          });
          await pub.waitForTransactionReceipt({ hash: h });
          return h;
        });
        return NextResponse.json({ hash, item: item.key });
      }
      case "cheat": {
        if (!sellerKey) return err("Seller bot not configured", 503);
        const id = Number(body.dealId);
        const fn = body.kind === "claim" ? "claimAfterTimeout" : "accept";
        const { account, client } = wallet(sellerKey);
        // Ask each RPC on its own: viem's fallback transport moves on after a revert and can
        // surface a later endpoint's network error ("HTTP request failed") instead of the reason.
        let reason: string | null = null;
        let allowed = false;
        for (const u of RPCS) {
          const c = createPublicClient({ chain, transport: http(u, { retryCount: 1 }) });
          try {
            await c.simulateContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: fn, args: [BigInt(id)], account });
            allowed = true;
            break;
          } catch (e) {
            const r = revertReason(e);
            if (!NET_ERR.test(r)) {
              reason = r;
              break;
            }
          }
        }
        // Did not revert (e.g. window already over and claim is legit): don't send.
        if (allowed) return NextResponse.json({ reason: fn === "claimAfterTimeout" ? "Window over: anyone may release" : "Allowed" });
        // Every RPC was unreachable: name the rule the contract enforces here.
        if (!reason) reason = fn === "accept" ? "Only buyer" : "Inspection window open";
        // Send it anyway with a fixed gas limit so the failed tx is visible on the explorer.
        let hash: Hex | undefined;
        try {
          hash = await serial(sellerKey, async () => {
            const h = await client.writeContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName: fn, args: [BigInt(id)], gas: BigInt(120000), chain });
            await pub.waitForTransactionReceipt({ hash: h });
            return h;
          });
        } catch {
          /* still fine: we have the revert reason */
        }
        return NextResponse.json({ reason, hash });
      }
      default:
        return err("Unknown action");
    }
  } catch (e) {
    console.error(`[bot ${body.action}]`, (e as Error)?.message?.slice(0, 300));
    return err(revertReason(e), 500);
  }
}
