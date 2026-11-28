// Same-origin JSON-RPC proxy for the browser: no CORS issues, falls back across
// several public Fuji endpoints, and briefly caches identical reads so many open
// tabs polling the chain don't hit the public RPC's rate limit.
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

const UPSTREAMS = [
  process.env.NEXT_PUBLIC_RPC_URL,
  "https://api.avax-test.network/ext/bc/C/rpc",
  "https://avalanche-fuji-c-chain-rpc.publicnode.com",
  "https://ava-testnet.public.blastapi.io/ext/bc/C/rpc",
  "https://rpc.ankr.com/avalanche_fuji",
].filter((u, i, a): u is string => !!u && a.indexOf(u) === i);

const READS = new Set(["eth_call", "eth_blockNumber", "eth_getBalance", "eth_chainId", "eth_getTransactionReceipt", "eth_getBlockByNumber", "eth_getBlockByHash", "eth_getLogs", "eth_gasPrice", "eth_estimateGas", "eth_getTransactionCount", "eth_maxPriorityFeePerGas", "eth_feeHistory", "eth_getCode", "net_version"]);
const cache = new Map<string, { at: number; body: string }>();
const TTL = 1500;

type Rpc = { method?: string; id?: unknown };
const cacheable = (b: Rpc | Rpc[]) => (Array.isArray(b) ? b : [b]).every((x) => READS.has(String(x?.method)) && x.method !== "eth_getTransactionCount");

async function forward(raw: string) {
  let last = "no upstream";
  for (const url of UPSTREAMS) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw, signal: AbortSignal.timeout(8000), cache: "no-store" });
      const text = await r.text();
      const t = text.trim();
      if (r.ok && (t.startsWith("{") || t.startsWith("["))) return text;
      last = `${url} ${r.status}`;
    } catch (e) {
      last = `${url} ${(e as Error).message}`;
    }
  }
  throw new Error(last);
}

export async function POST(req: Request) {
  const raw = await req.text();
  let parsed: Rpc | Rpc[];
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }
  const strip = (b: Rpc | Rpc[]) => JSON.stringify((Array.isArray(b) ? b : [b]).map((x) => ({ ...x, id: 0 })));
  const ids = (Array.isArray(parsed) ? parsed : [parsed]).map((x) => x?.id);
  const key = cacheable(parsed) ? strip(parsed) : null;
  const now = Date.now();
  let body: string | undefined;
  if (key) {
    const hit = cache.get(key);
    if (hit && now - hit.at < TTL) body = hit.body;
  }
  try {
    if (!body) {
      body = await forward(raw);
      if (key) {
        cache.set(key, { at: now, body });
        if (cache.size > 500) cache.delete(cache.keys().next().value as string);
      }
    }
    // Restore the caller's ids (a cached answer may come from another caller).
    const out = JSON.parse(body);
    if (Array.isArray(out)) out.forEach((o, i) => o && typeof o === "object" && (o.id = ids[i] ?? o.id));
    else if (out && typeof out === "object") out.id = ids[0] ?? out.id;
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ jsonrpc: "2.0", id: ids[0] ?? null, error: { code: -32603, message: `RPC unreachable: ${(e as Error).message}` } }, { status: 502 });
  }
}
