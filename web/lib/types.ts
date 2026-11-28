import type { Address, Hex } from "viem";

export enum State {
  Listed,
  Paid,
  Shipped,
  Released,
  Disputed,
  Refunded,
  Cancelled,
}

export const STATE_KEYS = [
  "stateListed",
  "statePaid",
  "stateShipped",
  "stateReleased",
  "stateDisputed",
  "stateRefunded",
  "stateCancelled",
] as const;

export interface Terms {
  description: string;
  condition: string[];
  pricePKR?: number;
  emoji?: string;
  sellerAgeDays?: number;
  city?: string;
  kind?: "digital" | "physical";
  delivery?: "code" | "account" | "skin";
  realWindow?: string;
  art?: string;
  artLabel?: string;
  /** Seller history the listing claims (used for demo-bot listings, whose on-chain record includes judges' test disputes). */
  sellerRep?: { completed: number; disputesLost: number };
}

export interface DealView {
  id: number;
  seller: Address;
  buyer: Address;
  price: bigint;
  inspectWindow: number;
  shippedAt: number;
  state: State;
  title: string;
  termsURI: string;
  terms: Terms;
  votesRefund: number;
  votesRelease: number;
}

export interface Rep {
  completed: number;
  disputesWon: number;
  disputesLost: number;
}

export type TLKind =
  | "Created"
  | "Paid"
  | "Shipped"
  | "Released"
  | "Disputed"
  | "Voted"
  | "Refunded"
  | "Cancelled"
  | "Reverted";

export interface TLEvent {
  kind: TLKind;
  tx?: Hex;
  block?: bigint;
  time?: number; // unix seconds
  actor?: Address;
  detail?: string;
  refund?: boolean;
  byTimeout?: boolean;
  amount?: bigint;
}

export class TxError extends Error {
  reason: string;
  hash?: Hex;
  constructor(reason: string, hash?: Hex) {
    super(reason);
    this.reason = reason;
    this.hash = hash;
  }
}

export type WriteFn = "pay" | "accept" | "dispute" | "createDeal" | "createDealKind" | "cancel" | "claimAfterTimeout";

export type TxStage = "checking" | "signing" | "sent" | "confirmed";
export type StageFn = (stage: TxStage, hash?: Hex) => void;
export interface TxInfo {
  block: bigint;
  gasUsed: bigint;
  fee: bigint; // wei
  ok: boolean;
  from: Address;
  time?: number;
}

export interface CheatResult {
  reason: string;
  hash?: Hex; // a real reverted tx on the explorer, when available
}

export interface Engine {
  mode: "live" | "sim";
  balance(addr: Address): Promise<bigint>;
  fund(addr: Address): Promise<{ hash?: Hex; skipped?: boolean }>;
  listDeals(): Promise<DealView[]>;
  getDeal(id: number): Promise<DealView>;
  jurorsOf(id: number): Promise<Address[]>;
  votesOf(id: number, jurors: Address[]): Promise<number[]>; // 0 none, 1 refund, 2 release
  reputation(addr: Address): Promise<Rep>;
  timeline(id: number): Promise<TLEvent[]>;
  write(fn: WriteFn, args: unknown[], value?: bigint, onStage?: StageFn): Promise<Hex>;
  /** Receipt facts for a transaction, for the "watch the blockchain" panel. */
  txInfo(hash: Hex): Promise<TxInfo | null>;
  /** Latest block and how much AVAX the SwapSafe contract holds right now. */
  chainHead(): Promise<{ block: bigint; escrow: bigint }>;
  botShip(id: number): Promise<Hex | undefined>;
  botVote(id: number, index: number, reason: string): Promise<Hex | undefined>;
  botCheat(id: number, kind: "accept" | "claim"): Promise<CheatResult>;
  restock(): Promise<void>;
  /** The secret the seller delivered (gift card code, login, trade offer). Only after delivery. */
  reveal(id: number): Promise<string>;
  stats(): Promise<{ deals: number; jurors: number; locked: bigint; completed: number }>;
}

export function parseTerms(uri: string): Terms {
  const t = (uri || "").trim();
  if (t.startsWith("{")) {
    try {
      const j = JSON.parse(t);
      return {
        description: String(j.description ?? ""),
        condition: Array.isArray(j.condition) ? j.condition.map(String) : [],
        pricePKR: typeof j.pricePKR === "number" ? j.pricePKR : undefined,
        emoji: typeof j.emoji === "string" ? j.emoji : undefined,
        sellerAgeDays: typeof j.sellerAgeDays === "number" ? j.sellerAgeDays : undefined,
        city: typeof j.city === "string" ? j.city : undefined,
        kind: j.kind === "digital" ? "digital" : "physical",
        delivery: ["code", "account", "skin"].includes(j.delivery) ? j.delivery : undefined,
        realWindow: typeof j.realWindow === "string" ? j.realWindow : undefined,
        art: typeof j.art === "string" ? j.art : undefined,
        artLabel: typeof j.artLabel === "string" ? j.artLabel : undefined,
        sellerRep: j.sellerRep && typeof j.sellerRep.completed === "number" ? { completed: j.sellerRep.completed, disputesLost: Number(j.sellerRep.disputesLost) || 0 } : undefined,
      };
    } catch {
      /* fall through */
    }
  }
  return { description: t, condition: [], kind: "physical" };
}
