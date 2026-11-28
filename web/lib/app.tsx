"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { fallback, createWalletClient, custom, http, type Address, type EIP1193Provider } from "viem";
import { chain, HAS_DEPLOYMENT, RPC_URL } from "./config";
import { COPY, type CopyKey, type ThemeName } from "./theme";
import { createBurner, loadBurner, safeGet, safeSet } from "./burner";
import { createLiveEngine, type Signer } from "./engine/live";
import { createSimEngine } from "./engine/sim";
import type { Engine } from "./types";

export type Step = "wallet" | "sawScam" | "paid" | "shipped" | "disputed" | "resolved" | "cheated";
export const STEPS: Step[] = ["wallet", "sawScam", "paid", "shipped", "cheated", "disputed", "resolved"];

type Ctx = {
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
  t: (k: CopyKey) => string;
  engine: Engine;
  address: Address | null;
  walletKind: "burner" | "core" | null;
  balance: bigint | null;
  funding: boolean;
  fundError: string | null;
  getStarted: () => Promise<Address>;
  connectCore: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  progress: Record<Step, boolean>;
  mark: (s: Step) => void;
  resetProgress: () => void;
  autopilot: boolean;
  setAutopilot: (on: boolean) => void;
};

const AppCtx = createContext<Ctx | null>(null);

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
    avalanche?: EIP1193Provider;
  }
}

const PKEY = "swapsafe.progress.v2";
const PROGRESS_TTL = 30 * 60 * 1000; // a visitor coming back later starts the demo fresh
const TKEY = "swapsafe.theme";
const AKEY = "swapsafe.autopilot";

export function AppProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>("serious");
  const [address, setAddress] = useState<Address | null>(null);
  const [walletKind, setWalletKind] = useState<"burner" | "core" | null>(null);
  const [balance, setBalance] = useState<bigint | null>(null);
  const [funding, setFunding] = useState(false);
  const [fundError, setFundError] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<Step, boolean>>(
    () => Object.fromEntries(STEPS.map((s) => [s, false])) as Record<Step, boolean>,
  );
  const [autopilot, setAutopilotState] = useState(false);
  const signer = useRef<Signer | null>(null);
  const addrRef = useRef<Address | null>(null);

  // Read ?sim=1 after mount so the first client render matches the server HTML.
  const [forceSim, setForceSim] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("sim") === "1") setForceSim(true);
  }, []);
  const engine = useMemo<Engine>(
    () =>
      HAS_DEPLOYMENT && !forceSim
        ? createLiveEngine(() => signer.current)
        : createSimEngine(() => addrRef.current),
    [forceSim],
  );

  // restore theme, progress, burner
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("theme");
    const saved = safeGet(TKEY);
    const th = q === "funny" || q === "serious" ? q : saved === "funny" ? "funny" : "serious";
    setThemeState(th);
    if (q === "funny" || q === "serious") safeSet(TKEY, q); // keep the skin across pages
    try {
      const p = JSON.parse(safeGet(PKEY) || "null");
      if (p && typeof p._at === "number" && Date.now() - p._at < PROGRESS_TTL) {
        delete p._at;
        setProgress((old) => ({ ...old, ...p }));
      }
    } catch {
      /* ignore */
    }
    const b = loadBurner();
    if (b) useBurner(b);
    if (safeGet(AKEY) === "1") setAutopilotState(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.dataset.skin = theme;
  }, [theme]);

  function useBurner(acc: ReturnType<typeof createBurner>) {
    signer.current = { wallet: createWalletClient({ account: acc, chain, transport: fallback([http("/api/rpc", { retryCount: 2 }), http(RPC_URL)]) }), account: acc };
    addrRef.current = acc.address;
    setAddress(acc.address);
    setWalletKind("burner");
  }

  const setTheme = (t: ThemeName) => {
    setThemeState(t);
    safeSet(TKEY, t);
  };

  const refreshBalance = useCallback(async () => {
    const a = addrRef.current;
    if (!a) return;
    try {
      setBalance(await engine.balance(a));
    } catch {
      /* rpc hiccup */
    }
  }, [engine]);

  useEffect(() => {
    if (!address) return;
    refreshBalance();
    const id = setInterval(refreshBalance, 6000);
    return () => clearInterval(id);
  }, [address, refreshBalance]);

  const mark = useCallback((s: Step) => {
    setProgress((old) => {
      if (old[s]) return old;
      const n = { ...old, [s]: true };
      safeSet(PKEY, JSON.stringify({ ...n, _at: Date.now() }));
      return n;
    });
  }, []);

  const setAutopilot = useCallback((on: boolean) => {
    setAutopilotState(on);
    safeSet(AKEY, on ? "1" : "0");
  }, []);

  const resetProgress = () => {
    const n = Object.fromEntries(STEPS.map((s) => [s, false])) as Record<Step, boolean>;
    setProgress(n);
    safeSet(PKEY, JSON.stringify(n));
  };

  const getStarted = async () => {
    let a = addrRef.current;
    if (!a) {
      const acc = createBurner();
      useBurner(acc);
      a = acc.address;
    }
    setFunding(true);
    setFundError(null);
    try {
      const bal = await engine.balance(a).catch(() => BigInt("0"));
      if (bal < BigInt("20000000000000000")) await engine.fund(a); // enough for a 0.01 AVAX demo deal, dispute fee and gas
      await refreshBalance();
      mark("wallet");
    } catch (e) {
      setFundError(e instanceof Error ? e.message : String(e));
    } finally {
      setFunding(false);
    }
    return a;
  };

  const connectCore = async () => {
    const provider = window.avalanche || window.ethereum;
    if (!provider) throw new Error("No Core or browser wallet found. Use the free test wallet instead.");
    const [acc] = (await provider.request({ method: "eth_requestAccounts" })) as Address[];
    const hex = `0x${chain.id.toString(16)}`;
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hex }] });
    } catch {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: hex,
            chainName: "Avalanche Fuji C-Chain",
            nativeCurrency: { name: "AVAX", symbol: "AVAX", decimals: 18 },
            rpcUrls: [RPC_URL],
            blockExplorerUrls: ["https://testnet.snowtrace.io"],
          },
        ],
      });
    }
    signer.current = { wallet: createWalletClient({ account: acc, chain, transport: custom(provider) }), account: acc };
    addrRef.current = acc;
    setAddress(acc);
    setWalletKind("core");
    mark("wallet");
  };

  const t = useCallback((k: CopyKey) => COPY[theme][k] ?? COPY.serious[k], [theme]);

  return (
    <AppCtx.Provider
      value={{ theme, setTheme, t, engine, address, walletKind, balance, funding, fundError, getStarted, connectCore, refreshBalance, progress, mark, resetProgress, autopilot, setAutopilot }}
    >
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
