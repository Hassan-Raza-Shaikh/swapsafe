import { fallback,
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

// Browser reads go through our same-origin /api/rpc proxy (fallback RPCs + short cache),
// batched into one HTTP request per tick; the public RPC is the last resort.
const transport =
  typeof window === "undefined"
    ? http(RPC_URL, { retryCount: 3 })
    : fallback([http("/api/rpc", { batch: { wait: 30 }, retryCount: 2 }), http(RPC_URL, { retryCount: 2 })]);
export const publicClient = createPublicClient({ chain, transport });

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

// ---- event logs ----
// The public Fuji RPC only allows 100 blocks per eth_getLogs, so history comes from
// the Routescan (Snowtrace) indexer and the newest blocks from the RPC, merged by tx.
type Decoded = { name: string; args: Record<string, unknown>; tx: Hex; block: bigint; logIndex: number; time?: number };
const SPAN = BigInt("100");
const INDEXER = process.env.NEXT_PUBLIC_LOGS_API || "https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api";
type DealCache = { logs: Map<string, Decoded>; rpcFrom: bigint | null; indexerAt: number; busy: Promise<void> | null };
const caches = new Map<number, DealCache>();

const topicFor = (id: number) => `0x${BigInt(id).toString(16).padStart(64, "0")}` as Hex;

function add(c: DealCache, raw: { data: Hex; topics: Hex[]; blockNumber: bigint; transactionHash: Hex; logIndex: number; time?: number }) {
  try {
    const ev = decodeEventLog({ abi: swapSafeAbi, data: raw.data, topics: raw.topics as [Hex, ...Hex[]] });
    const key = `${raw.transactionHash}:${ev.eventName}`;
    const prev = c.logs.get(key);
    c.logs.set(key, {
      name: String(ev.eventName),
      args: ev.args as unknown as Record<string, unknown>,
      tx: raw.transactionHash,
      block: raw.blockNumber,
      logIndex: raw.logIndex,
      time: raw.time ?? prev?.time,
    });
  } catch {
    /* not a SwapSafe event */
  }
}

async function fromIndexer(c: DealCache, id: number) {
  if (Date.now() - c.indexerAt < 8000) return;
  c.indexerAt = Date.now();
  try {
    const u = `${INDEXER}?module=logs&action=getLogs&address=${SWAPSAFE_ADDRESS}&fromBlock=${DEPLOY_BLOCK.toString()}&toBlock=latest&topic1=${topicFor(id)}&page=1&offset=200`;
    const j = await fetch(u).then((r) => r.json());
    if (!Array.isArray(j.result)) return;
    for (const l of j.result)
      add(c, {
        data: l.data,
        topics: l.topics.filter(Boolean),
        blockNumber: BigInt(l.blockNumber),
        transactionHash: l.transactionHash,
        logIndex: parseInt(l.logIndex || "0x0", 16) || 0,
        time: parseInt(l.timeStamp, 16),
      });
  } catch {
    /* indexer down: RPC window still works */
  }
}

async function fromRpc(c: DealCache, id: number) {
  const latest = await publicClient.getBlockNumber();
  let from = c.rpcFrom ?? (latest > BigInt("499") ? latest - BigInt("499") : BigInt("0"));
  if (DEPLOY_BLOCK > from) from = DEPLOY_BLOCK;
  if (latest - from > BigInt("1000")) from = latest - BigInt("999"); // older blocks come from the indexer
  const ranges: [bigint, bigint][] = [];
  for (let st = from; st <= latest; st += SPAN) ranges.push([st, st + SPAN - BigInt("1") > latest ? latest : st + SPAN - BigInt("1")]);
  const res = await Promise.all(
    ranges.map(([a, b]) =>
      publicClient
        .request({
          method: "eth_getLogs",
          params: [{ address: SWAPSAFE_ADDRESS, fromBlock: `0x${a.toString(16)}`, toBlock: `0x${b.toString(16)}`, topics: [null, topicFor(id)] }],
        } as never)
        .then((x) => x as unknown as { data: Hex; topics: Hex[]; blockNumber: Hex; transactionHash: Hex; logIndex: Hex }[])
        .catch(() => null),
    ),
  );
  let ok = true;
  res.forEach((logs) => {
    if (!logs) return (ok = false);
    for (const l of logs) add(c, { data: l.data, topics: l.topics, blockNumber: BigInt(l.blockNumber), transactionHash: l.transactionHash, logIndex: Number(l.logIndex) });
  });
  if (ok) c.rpcFrom = latest + BigInt("1");
}

async function dealLogs(id: number) {
  let c = caches.get(id);
  if (!c) caches.set(id, (c = { logs: new Map(), rpcFrom: null, indexerAt: 0, busy: null }));
  const cc = c;
  if (!cc.busy) cc.busy = Promise.all([fromIndexer(cc, id), fromRpc(cc, id).catch(() => {})]).then(() => {}).finally(() => (cc.busy = null));
  await cc.busy;
  return [...cc.logs.values()];
}

const blockTimes = new Map<bigint, number>();
async function blockTime(n: bigint) {
  if (blockTimes.has(n)) return blockTimes.get(n)!;
  const b = await publicClient.getBlock({ blockNumber: n });
  blockTimes.set(n, Number(b.timestamp));
  return Number(b.timestamp);
}

let listCache: { at: number; p: Promise<DealView[]> } | null = null;

export function createLiveEngine(getSigner: () => Signer | null): Engine & { listDealsFresh(): Promise<DealView[]> } {
  const read = <T,>(functionName: string, args: unknown[] = []) =>
    publicClient.readContract({ address: SWAPSAFE_ADDRESS, abi: SWAPSAFE_ABI, functionName, args }) as Promise<T>;

  async function post(body: Record<string, unknown>) {
    const res = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    listCache = null;
    if (!res.ok) throw new TxError(j.error || `Bot error ${res.status}`, j.hash);
    return j as { hash?: Hex; reason?: string; skipped?: boolean; secret?: string; error?: string };
  }

  return {
    mode: "live",
    balance: (addr) => publicClient.getBalance({ address: addr }),
    fund: async (addr) => post({ action: "fund", address: addr }),

    listDeals() {
      // Several widgets poll the listing; share one RPC round-trip per 4 seconds.
      const now = Date.now();
      if (listCache && now - listCache.at < 4000) return listCache.p;
      const p = this.listDealsFresh();
      listCache = { at: now, p };
      p.catch(() => (listCache = null));
      return p;
    },
    async listDealsFresh() {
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
      const mine = await dealLogs(id);
      const evs: TLEvent[] = [];
      for (const d of mine) {
        const a = d.args;
        const e: TLEvent = { kind: (d.name === "DealCreated" ? "Created" : d.name === "DealCancelled" ? "Cancelled" : d.name) as TLKind, tx: d.tx, block: d.block, time: d.time };
        if (d.name === "Paid") (e.actor = a.buyer as Address), (e.amount = a.amount as bigint);
        if (d.name === "Shipped") e.detail = String(a.note ?? "");
        if (d.name === "Disputed") e.detail = String(a.reason ?? "");
        if (d.name === "Voted") (e.actor = a.juror as Address), (e.refund = Boolean(a.refund));
        if (d.name === "Released") (e.byTimeout = Boolean(a.byTimeout)), (e.amount = a.amount as bigint);
        if (d.name === "Refunded") e.amount = a.amount as bigint;
        if (d.name === "DealCreated") (e.actor = a.seller as Address), (e.amount = a.price as bigint);
        if (["Created", "Cancelled", "Paid", "Shipped", "Released", "Disputed", "Voted", "Refunded"].includes(e.kind)) evs.push(e);
      }
      evs.sort((x, y) => (x.block === y.block ? 0 : (x.block ?? BigInt(0)) < (y.block ?? BigInt(0)) ? -1 : 1));
      await Promise.all(evs.map(async (e) => (e.time ??= e.block ? await blockTime(e.block).catch(() => undefined) : undefined)));
      return evs;
    },

    async write(fn: WriteFn, args, value, onStage) {
      const s = getSigner();
      if (!s) throw new TxError("Get a test wallet first");
      // V2: listing locks a seller deposit, opening a dispute costs a small refundable fee.
      if (value === undefined && (fn === "createDeal" || fn === "createDealKind")) value = await read<bigint>("sellerDeposit", [args[2] as bigint]).catch(() => undefined);
      if (value === undefined && fn === "dispute") value = await read<bigint>("BUYER_DISPUTE_FEE", []).catch(() => BigInt("1000000000000000"));
      const params = {
        address: SWAPSAFE_ADDRESS,
        abi: SWAPSAFE_ABI,
        functionName: fn,
        args,
        value,
        account: s.account,
        chain,
      } as const;
      onStage?.("checking");
      try {
        await publicClient.simulateContract(params);
      } catch (e) {
        throw new TxError(revertReason(e));
      }
      let hash: Hex;
      onStage?.("signing");
      try {
        hash = await s.wallet.writeContract(params);
      } catch (e) {
        throw new TxError(revertReason(e));
      }
      onStage?.("sent", hash);
      const rc = await publicClient.waitForTransactionReceipt({ hash });
      onStage?.("confirmed", hash);
      listCache = null;
      if (rc.status !== "success") throw new TxError("Transaction reverted", hash);
      return hash;
    },

    async txInfo(hash) {
      try {
        const rc = await publicClient.getTransactionReceipt({ hash });
        const blk = await publicClient.getBlock({ blockNumber: rc.blockNumber }).catch(() => null);
        return {
          block: rc.blockNumber,
          gasUsed: rc.gasUsed,
          fee: rc.gasUsed * (rc.effectiveGasPrice ?? BigInt(0)),
          ok: rc.status === "success",
          from: rc.from,
          time: blk ? Number(blk.timestamp) : undefined,
        };
      } catch {
        return null;
      }
    },
    async chainHead() {
      const [block, escrow] = await Promise.all([publicClient.getBlockNumber(), publicClient.getBalance({ address: SWAPSAFE_ADDRESS })]);
      return { block, escrow };
    },

    async botShip(id) {
      return (await post({ action: "ship", dealId: id })).hash;
    },
    async botVote(id, index, reason) {
      return (await post({ action: "vote", dealId: id, index, reason })).hash;
    },
    async stats() {
      const [deals, jurors] = await Promise.all([
        read<bigint>("dealCount").then(Number),
        read<bigint>("jurorCount").then(Number).catch(() => 0),
      ]);
      const all = await this.listDeals().catch(() => [] as DealView[]);
      const locked = all.filter((d) => d.state === 1 || d.state === 2 || d.state === 4).reduce((a, d) => a + d.price, BigInt(0));
      const completed = all.filter((d) => d.state === 3 || d.state === 5).length;
      return { deals, jurors, locked, completed };
    },
    async restock() {
      await post({ action: "restock" }).catch(() => {});
    },
    async reveal(id) {
      const r = await post({ action: "reveal", dealId: id });
      if (!r.secret) throw new Error(r.error || "Not delivered yet");
      return r.secret as string;
    },
    async botCheat(id, kind): Promise<CheatResult> {
      const r = await post({ action: "cheat", dealId: id, kind });
      return { reason: r.reason || "Reverted", hash: r.hash };
    },
  };
}
