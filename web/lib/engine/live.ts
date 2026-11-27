import {
  createPublicClient,
  decodeEventLog,
  http,
  type Account,
  type Address,
  type Hex,
  type Log,
  type WalletClient,
} from "viem";
import { chain, RPC_URL, SWAPSAFE_ADDRESS, SWAPSAFE_ABI, DEPLOY_BLOCK } from "../config";
import { swapSafeAbi } from "../abi";
import { revertReason } from "./revert";
import {
  parseTerms,
  TxError,
  type CheatResult,
  type DealView,
  type Engine,
  type Rep,
  type TLEvent,
  type TLKind,
  type WriteFn,
} from "../types";

export const publicClient = createPublicClient({ chain, transport: http(RPC_URL, { batch: true }) });

export type Signer = { wallet: WalletClient; account: Account | Address };

type RawDeal = {
  seller: Address;
  buyer: Address;
  price: bigint;
  inspectWindow: number;
  shippedAt: number;
  state: number;
  title: string;
  termsURI: string;
  votesRefund: number;
  votesRelease: number;
};

function toView(id: number, r: RawDeal): DealView {
  return {
    id,
    seller: r.seller,
    buyer: r.buyer,
    price: BigInt(r.price),
    inspectWindow: Number(r.inspectWindow),
    shippedAt: Number(r.shippedAt),
    state: Number(r.state),
    title: r.title,
    termsURI: r.termsURI,
    terms: parseTerms(r.termsURI),
    votesRefund: Number(r.votesRefund),
    votesRelease: Number(r.votesRelease),
  };
}

// ---- event log cache (scanned once, then only new blocks) ----
type Decoded = { name: string; args: Record<string, unknown>; log: Log };
const CHUNK = BigInt("2000");
let scannedTo: bigint | null = null;
let decoded: Decoded[] = [];
let scanning: Promise<void> | null = null;
const blockTimes = new Map<bigint, number>();

async function scan() {
  const latest = await publicClient.getBlockNumber();
  let from: bigint;
  if (scannedTo === null) {
    const floor = latest > BigInt("40000") ? latest - BigInt("40000") : BigInt("0"); // ~22h of Fuji blocks
    from = DEPLOY_BLOCK > floor ? DEPLOY_BLOCK : floor;
  } else from = scannedTo + BigInt("1");
  if (from > latest) return;
  const ranges: [bigint, bigint][] = [];
  for (let s = from; s <= latest; s += CHUNK) ranges.push([s, s + CHUNK - BigInt("1") > latest ? latest : s + CHUNK - BigInt("1")]);
  const out: Decoded[] = [];
  for (let i = 0; i < ranges.length; i += 6) {
    const batch = await Promise.all(
      ranges.slice(i, i + 6).map(([a, b]) =>
        publicClient.getLogs({ address: SWAPSAFE_ADDRESS, fromBlock: a, toBlock: b }).catch(() => [] as Log[]),
      ),
    );
    for (const logs of batch)
      for (const log of logs) {
        try {
          const ev = decodeEventLog({ abi: swapSafeAbi, data: log.data, topics: log.topics });
          out.push({ name: ev.eventName, args: ev.args as unknown as Record<string, unknown>, log });
        } catch {
          /* not ours */
        }
      }
  }
  decoded = decoded.concat(out);
  scannedTo = latest;
}

async function ensureScanned() {
  if (!scanning) scanning = scan().finally(() => (scanning = null));
  return scanning;
}

async function blockTime(n: bigint) {
  if (blockTimes.has(n)) return blockTimes.get(n)!;
  const b = await publicClient.getBlock({ blockNumber: n });
  blockTimes.set(n, Number(b.timestamp));
  return Number(b.timestamp);
}

export function createLiveEngine(getSigner: () => Signer | null): Engine {
  const read = <T,>(functionName: string, args: unknown[] = []) =>
    publicClient.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName, args }) as Promise<T>;

  async function post(body: Record<string, unknown>) {
    const res = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new TxError(j.error || `Bot error ${res.status}`, j.hash);
    return j as { hash?: Hex; reason?: string; skipped?: boolean };
  }

  return {
    mode: "live",
    balance: (addr) => publicClient.getBalance({ address: addr }),
    fund: async (addr) => post({ action: "fund", address: addr }),

    async listDeals() {
      const count = Number(await read<bigint>("dealCount"));
      if (!count) return [];
      const ids = Array.from({ length: count }, (_, i) => i);
      let raws: (RawDeal | null)[];
      try {
        const res = await publicClient.multicall({
          contracts: ids.map((id) => ({
            address: SWAPSAFE_ADDRESS,
            abi: SWAPSAFE_ABI,
            functionName: "getDeal",
            args: [BigInt(id)],
          })),
        });
        raws = res.map((r) => (r.status === "success" ? (r.result as RawDeal) : null));
        if (raws.every((r) => !r)) throw new Error("multicall unavailable");
      } catch {
        raws = await Promise.all(ids.map((id) => read<RawDeal>("getDeal", [BigInt(id)]).catch(() => null)));
      }
      return raws
        .map((r, i) => (r ? toView(ids[i], r) : null))
        .filter((d): d is DealView => !!d);
    },
    async getDeal(id) {
      return toView(id, await read<RawDeal>("getDeal", [BigInt(id)]));
    },
    async jurorsOf(id) {
      const js = await read<readonly Address[]>("jurorsOf", [BigInt(id)]);
      return [...js];
    },
    async votesOf(id, jurors) {
      return Promise.all(jurors.map((j) => read<number>("voteOf", [BigInt(id), j]).then(Number)));
    },
    async reputation(addr) {
      const r = await read<Rep>("reputation", [addr]);
      return { completed: Number(r.completed), disputesWon: Number(r.disputesWon), disputesLost: Number(r.disputesLost) };
    },

    async timeline(id) {
      await ensureScanned();
      const mine = decoded.filter((d) => d.args.dealId !== undefined && Number(d.args.dealId) === id);
      const evs: TLEvent[] = [];
      for (const d of mine) {
        const a = d.args;
        const block = d.log.blockNumber ?? undefined;
        const e: TLEvent = { kind: (d.name === "DealCreated" ? "Created" : d.name === "DealCancelled" ? "Cancelled" : d.name) as TLKind, tx: d.log.transactionHash ?? undefined, block };
        if (d.name === "Paid") (e.actor = a.buyer as Address), (e.amount = a.amount as bigint);
        if (d.name === "Shipped") e.detail = String(a.note ?? "");
        if (d.name === "Disputed") e.detail = String(a.reason ?? "");
        if (d.name === "Voted") (e.actor = a.juror as Address), (e.refund = Boolean(a.refund));
        if (d.name === "Released") (e.byTimeout = Boolean(a.byTimeout)), (e.amount = a.amount as bigint);
        if (d.name === "Refunded") e.amount = a.amount as bigint;
        if (d.name === "DealCreated") (e.actor = a.seller as Address), (e.amount = a.price as bigint);
        evs.push(e);
      }
      evs.sort((x, y) => Number((x.block ?? BigInt(0)) - (y.block ?? BigInt(0))));
      await Promise.all(evs.map(async (e) => (e.time = e.block ? await blockTime(e.block).catch(() => undefined) : undefined)));
      return evs;
    },

    async write(fn: WriteFn, args, value) {
      const s = getSigner();
      if (!s) throw new TxError("Get a test wallet first");
      const params = {
        address: SWAPSAFE_ADDRESS,
        abi: SWAPSAFE_ABI,
        functionName: fn,
        args,
        value,
        account: s.account,
        chain,
      } as const;
      try {
        await publicClient.simulateContract(params);
      } catch (e) {
        throw new TxError(revertReason(e));
      }
      let hash: Hex;
      try {
        hash = await s.wallet.writeContract(params);
      } catch (e) {
        throw new TxError(revertReason(e));
      }
      const rc = await publicClient.waitForTransactionReceipt({ hash });
      if (rc.status !== "success") throw new TxError("Transaction reverted", hash);
      return hash;
    },

    async botShip(id) {
      return (await post({ action: "ship", dealId: id })).hash;
    },
    async botVote(id, index, reason) {
      return (await post({ action: "vote", dealId: id, index, reason })).hash;
    },
    async restock() {
      await post({ action: "restock" }).catch(() => {});
    },
    async botCheat(id, kind): Promise<CheatResult> {
      const r = await post({ action: "cheat", dealId: id, kind });
      return { reason: r.reason || "Reverted", hash: r.hash };
    },
  };
}
