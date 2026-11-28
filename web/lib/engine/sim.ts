// In-browser simulator with the same rules and revert messages as SwapSafe.sol.
// Used only until real Fuji addresses exist (or with ?sim=1), so the demo never
// shows a blank page.
import { parseEther, type Address, type Hex } from "viem";
import { CATALOG, isLegitTitle } from "../catalog";
import { secretFor, sealNote } from "../seal";
import { safeGet, safeSet } from "../burner";
import { parseTerms, State, TxError, type DealView, type Engine, type Rep, type TLEvent, type WriteFn } from "../types";

const KEY = "swapsafe.sim.v4";
const SIM_SEED = "swapsafe-sim";
const SELLER_BOT = "0x8f3A21c9E4b07D5e6A1f92C3b8D04e7F15a6C2d9" as Address;
const FRESH_SELLER = "0xD4e61B07a9C3f25E8b10c7A4F3d9E2b58C06a1F7" as Address; // 1-day-old account
const JURORS = [
  "0x3C7e9B12a4F05d8E61c2A97f0B3d54E8a1F6c0B4",
  "0xA91d04F6c3E27b58D9e1F0a4C6b83D2e75f1A9C3",
  "0x5b2E8f71D0c4A93e6F18b2C7d05A4e9F3c61D8E2",
] as Address[];
const ZERO = "0x0000000000000000000000000000000000000000" as Address;

type SimDeal = Omit<DealView, "price" | "terms"> & { price: string };
type SimState = {
  me?: Address;
  balances: Record<string, string>;
  deals: SimDeal[];
  reps: Record<string, Rep>;
  votes: Record<string, number[]>;
  events: Record<string, (Omit<TLEvent, "amount" | "block"> & { amount?: string })[]>;
  jurors: Record<string, Address[]>;
};

const now = () => Math.floor(Date.now() / 1000);
const simBlock = () => BigInt(61749086 + Math.floor((Date.now() / 1000 - 1795800000) / 2));
const fakeHash = (): Hex =>
  ("0x" + Array.from({ length: 64 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("")) as Hex;
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lc = (a: string) => a.toLowerCase();

function seed(): SimState {
  const items = [CATALOG[0], CATALOG[2], CATALOG[1], CATALOG[3], CATALOG[0]];
  const deals: SimDeal[] = items.map((l, id) => ({
    id,
    seller: (l.terms.sellerAgeDays ?? 99) <= 1 ? FRESH_SELLER : SELLER_BOT,
    buyer: ZERO,
    price: parseEther(l.priceAvax).toString(),
    inspectWindow: 60,
    shippedAt: 0,
    state: State.Listed,
    title: l.title,
    termsURI: JSON.stringify(l.terms),
    votesRefund: 0,
    votesRelease: 0,
  }));
  const events: SimState["events"] = {};
  deals.forEach((d) => (events[d.id] = [{ kind: "Created", tx: fakeHash(), time: now() - 3600, actor: d.seller, amount: d.price }]));
  return { balances: {}, deals, reps: { [lc(SELLER_BOT)]: { completed: 7, disputesWon: 0, disputesLost: 0 } }, votes: {}, events, jurors: {} };
}

function load(): SimState {
  const raw = safeGet(KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      /* reseed */
    }
  }
  return seed();
}

export function resetSim() {
  safeSet(KEY, JSON.stringify(seed()));
}

export function createSimEngine(getMe: () => Address | null): Engine {
  let s = load();
  const save = () => safeSet(KEY, JSON.stringify(s));
  const view = (d: SimDeal): DealView => ({ ...d, price: BigInt(d.price), terms: parseTerms(d.termsURI) });
  const deal = (id: number) => {
    const d = s.deals[id];
    if (!d) throw new TxError("No such deal");
    return d;
  };
  const rep = (a: string) => (s.reps[lc(a)] ||= { completed: 0, disputesWon: 0, disputesLost: 0 });
  const bal = (a: string) => BigInt(s.balances[lc(a)] || "0");
  const addBal = (a: string, v: bigint) => (s.balances[lc(a)] = (bal(a) + v).toString());
  const log = (id: number, e: Omit<TLEvent, "amount"> & { amount?: bigint }) => {
    const h = fakeHash();
    (s.events[id] ||= []).push({ ...e, block: undefined, tx: h, time: now(), amount: e.amount?.toString() } as never);
    return h;
  };

  return {
    mode: "sim",
    async balance(a) {
      return bal(a);
    },
    async fund(a) {
      await delay(900);
      if (bal(a) >= parseEther("0.1")) return { skipped: true };
      addBal(a, parseEther("0.5"));
      save();
      return { hash: fakeHash() };
    },
    async listDeals() {
      s = load();
      return s.deals.map(view);
    },
    async getDeal(id) {
      s = load();
      return view(deal(id));
    },
    async jurorsOf(id) {
      return s.jurors[id] || [ZERO, ZERO, ZERO];
    },
    async votesOf(id) {
      return s.votes[id] || [0, 0, 0];
    },
    async reputation(a) {
      return { ...rep(a) };
    },
    async timeline(id) {
      s = load();
      return (s.events[id] || []).map((e) => ({ ...e, amount: e.amount ? BigInt(e.amount) : undefined }));
    },
    async write(fn: WriteFn, args, value, onStage) {
      const me = getMe();
      if (!me) throw new TxError("Get a test wallet first");
      onStage?.("checking");
      await delay(300);
      onStage?.("signing");
      await delay(300);
      onStage?.("sent");
      await delay(600);
      s = load();
      let h: Hex;
      if (fn === "createDeal") {
        const [title, termsURI, price, win] = args as [string, string, bigint, number];
        if (!title) throw new TxError("Title required");
        if (!price) throw new TxError("Price must be > 0");
        const id = s.deals.length;
        s.deals.push({ id, seller: me, buyer: ZERO, price: price.toString(), inspectWindow: Number(win), shippedAt: 0, state: State.Listed, title, termsURI, votesRefund: 0, votesRelease: 0 });
        h = log(id, { kind: "Created", actor: me, amount: price });
      } else {
        const id = Number(args[0]);
        const d = deal(id);
        const price = BigInt(d.price);
        if (fn === "pay") {
          if (d.state !== State.Listed) throw new TxError("Not for sale");
          if (lc(me) === lc(d.seller)) throw new TxError("Seller can't buy");
          if (value !== price) throw new TxError("Wrong amount");
          if (bal(me) < price) throw new TxError("Not enough test AVAX in wallet");
          addBal(me, -price);
          d.buyer = me;
          d.state = State.Paid;
          h = log(id, { kind: "Paid", actor: me, amount: price });
        } else if (fn === "accept") {
          if (lc(me) !== lc(d.buyer)) throw new TxError("Only buyer");
          if (d.state !== State.Shipped) throw new TxError("Not shipped");
          d.state = State.Released;
          rep(d.seller).completed++;
          h = log(id, { kind: "Released", amount: price, byTimeout: false });
        } else if (fn === "claimAfterTimeout") {
          if (d.state !== State.Shipped) throw new TxError("Not shipped");
          if (now() <= d.shippedAt + d.inspectWindow) throw new TxError("Inspection window open");
          d.state = State.Released;
          rep(d.seller).completed++;
          h = log(id, { kind: "Released", amount: price, byTimeout: true });
        } else if (fn === "dispute") {
          if (lc(me) !== lc(d.buyer)) throw new TxError("Only buyer");
          if (d.state !== State.Shipped) throw new TxError("Not shipped");
          if (now() > d.shippedAt + d.inspectWindow) throw new TxError("Inspection window closed");
          d.state = State.Disputed;
          s.jurors[id] = [...JURORS];
          s.votes[id] = [0, 0, 0];
          h = log(id, { kind: "Disputed", detail: String(args[1]) });
        } else {
          if (lc(me) !== lc(d.seller)) throw new TxError("Only seller");
          if (d.state !== State.Listed) throw new TxError("Not listed");
          d.state = State.Cancelled;
          h = log(id, { kind: "Cancelled" });
        }
      }
      save();
      onStage?.("confirmed", h);
      return h;
    },
    async txInfo(hash) {
      // Simulated receipt with realistic Fuji numbers (gas ~25 nAVAX, ~2 s blocks).
      const n = parseInt(hash.slice(2, 8), 16);
      return { block: simBlock() - BigInt(n % 5), gasUsed: BigInt(60000 + (n % 90000)), fee: BigInt(60000 + (n % 90000)) * BigInt(25e9), ok: true, from: ZERO, time: now() };
    },
    async chainHead() {
      s = load();
      const escrow = s.deals.filter((d) => [State.Paid, State.Shipped, State.Disputed].includes(d.state)).reduce((a, d) => a + BigInt(d.price), BigInt(0));
      return { block: simBlock(), escrow };
    },
    async botShip(id) {
      await delay(800);
      s = load();
      const d = deal(id);
      if (d.state !== State.Paid) return undefined;
      d.state = State.Shipped;
      d.shippedAt = now();
      const h = log(id, { kind: "Shipped", detail: sealNote(secretFor(SIM_SEED, id, d.title)) });
      save();
      return h;
    },
    async botVote(id, index, reason) {
      await delay(700);
      s = load();
      const d = deal(id);
      if (d.state !== State.Disputed) return undefined;
      const votes = (s.votes[id] ||= [0, 0, 0]);
      if (votes[index]) return undefined;
      const refund = /redeem|already used|before it was sealed|invalid|recover|brick|eent|fake|empty|not.*(same|working)/i.test(reason) || Math.random() < 0.5;
      votes[index] = refund ? 1 : 2;
      refund ? d.votesRefund++ : d.votesRelease++;
      const h = log(id, { kind: "Voted", actor: s.jurors[id][index], refund });
      const price = BigInt(d.price);
      if (d.votesRefund >= 2) {
        d.state = State.Refunded;
        addBal(d.buyer, price);
        rep(d.buyer).disputesWon++;
        rep(d.seller).disputesLost++;
        log(id, { kind: "Refunded", amount: price });
      } else if (d.votesRelease >= 2) {
        d.state = State.Released;
        rep(d.seller).disputesWon++;
        rep(d.buyer).disputesLost++;
        log(id, { kind: "Released", amount: price, byTimeout: false });
      }
      save();
      return h;
    },
    async stats() {
      s = load();
      const locked = s.deals.filter((d) => [State.Paid, State.Shipped, State.Disputed].includes(d.state)).reduce((a, d) => a + BigInt(d.price), BigInt(0));
      const completed = s.deals.filter((d) => d.state === State.Released || d.state === State.Refunded).length;
      return { deals: s.deals.length, jurors: 3, locked, completed };
    },
    async restock() {
      s = load();
      const open = s.deals.filter((d) => d.state === State.Listed && isLegitTitle(d.title)).length;
      if (open >= 1) return;
      const src = s.deals.find((d) => isLegitTitle(d.title));
      if (!src) return;
      const id = s.deals.length;
      s.deals.push({ ...src, id, buyer: ZERO, state: State.Listed, shippedAt: 0, votesRefund: 0, votesRelease: 0 });
      log(id, { kind: "Created", actor: src.seller, amount: BigInt(src.price) });
      save();
    },
    async reveal(id) {
      await delay(400);
      s = load();
      const d = deal(id);
      if (![State.Shipped, State.Disputed, State.Released, State.Refunded].includes(d.state)) throw new Error("Not delivered yet");
      return secretFor(SIM_SEED, id, d.title);
    },
    async botCheat(id, kind) {
      await delay(1000);
      const d = deal(id);
      if (kind === "accept") return { reason: "Only buyer" };
      if (d.state !== State.Shipped) return { reason: "Not shipped" };
      return { reason: now() <= d.shippedAt + d.inspectWindow ? "Inspection window open" : "Window over: anyone may release" };
    },
  };
}
