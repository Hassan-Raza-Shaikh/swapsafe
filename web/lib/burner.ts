import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import type { Hex } from "viem";

const KEY = "swapsafe.burner.v1";

function safeGet(k: string): string | null {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string) {
  try {
    window.localStorage.setItem(k, v);
  } catch {
    /* private mode: key lives in memory only */
  }
}

let memoryKey: Hex | null = null;

export function loadBurner() {
  const k = (safeGet(KEY) as Hex | null) || memoryKey;
  return k ? privateKeyToAccount(k) : null;
}

export function createBurner() {
  const existing = loadBurner();
  if (existing) return existing;
  const k = generatePrivateKey();
  memoryKey = k;
  safeSet(KEY, k);
  return privateKeyToAccount(k);
}

export function burnerKey(): Hex | null {
  return (safeGet(KEY) as Hex | null) || memoryKey;
}

export function resetBurner() {
  memoryKey = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export { safeGet, safeSet };
