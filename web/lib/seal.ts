// "Sealed envelope" delivery for digital goods.
// The seller puts keccak256(secret) on-chain when delivering (in the markShipped note).
// The buyer gets the secret. Anyone can hash it again and compare, so neither side
// can later claim a different code was sent or received.
import { keccak256, toBytes, type Hex } from "viem";

export const SEAL_RE = /sealed:(0x[0-9a-fA-F]{64})/;
export const sealOf = (note?: string): Hex | null => ((note || "").match(SEAL_RE)?.[1] as Hex) || null;
export const hashSecret = (secret: string): Hex => keccak256(toBytes(secret.trim()));
export const sealNote = (secret: string, what = "Code") => `sealed:${hashSecret(secret)} · ${what} delivered, sealed on-chain`;

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Deterministic demo secret for a deal (server seeds with a private key, sim with a constant). */
export function secretFor(seed: string, dealId: number, title: string): string {
  const h = keccak256(toBytes(`${seed}:${dealId}`));
  const chars = Array.from({ length: 15 }, (_, i) => ALPHA[parseInt(h.slice(2 + i * 2, 4 + i * 2), 16) % ALPHA.length]).join("");
  const g = (a: number) => chars.slice(a, a + 5);
  if (/youtube|family/i.test(title)) return `family invite: yt.example/join/${g(0)}${g(5)}`.toLowerCase();
  if (/canva|team seat/i.test(title)) return `team invite: canva.example/join/${g(0)}${g(5)}`.toLowerCase();
  if (/valorant|account|netflix/i.test(title)) return `login: player${parseInt(h.slice(40, 46), 16) % 9000 + 1000}@proton.me  pass: ${g(0)}-${g(5)}`;
  if (/cs2|skin|awp/i.test(title)) return `Steam trade offer #${(parseInt(h.slice(30, 40), 16) % 9_000_000_000) + 1_000_000_000}`;
  if (/pubg|uc\b/i.test(title)) return `UC-${g(0)}${g(5)}-${g(10)}`;
  if (/google play/i.test(title)) return `GPLAY-${g(0)}-${g(5)}-${g(10)}`;
  return `STEAM-${g(0)}-${g(5)}-${g(10)}`;
}

/** Who you'd ask "was this code already used, and when?" */
export function issuerName(title: string) {
  if (/google play/i.test(title)) return "Google Play";
  if (/pubg|uc\b/i.test(title)) return "the UC redeem site";
  return "Steam";
}

/** First code-looking thing in a dispute reason, for the jury's hash check. */
export function secretInReason(reason?: string): string | null {
  const m = (reason || "").match(/«([^»]+)»/);
  return m ? m[1] : null;
}

/**
 * Simulated issuer lookup (what a Steam/Daraz gift-card balance check would say).
 * Demo story: the card had already been redeemed 2h 13m BEFORE the seller sealed it.
 */
export function issuerCheck(sealTime: number) {
  return { balance: 0, redeemedAt: sealTime - 7980 };
}
