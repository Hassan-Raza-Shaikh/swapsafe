import type { Abi, Address } from "viem";
import { avalancheFuji } from "viem/chains";
import deployments from "./generated/deployments.json";
import { swapSafeAbi, faucetAbi } from "./abi";

type Deployments = {
  chainId: number;
  SwapSafe: string;
  Faucet: string;
  deployBlock?: number;
  sellerBot?: string;
  jurorBots?: string[];
};

const d = deployments as Deployments;
const ZERO = "0x0000000000000000000000000000000000000000";

export const chain = avalancheFuji;
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc";
export const EXPLORER = "https://testnet.snowtrace.io";

export const SWAPSAFE_ADDRESS = (process.env.NEXT_PUBLIC_SWAPSAFE_ADDRESS || d.SwapSafe || ZERO) as Address;
export const FAUCET_ADDRESS = (process.env.NEXT_PUBLIC_FAUCET_ADDRESS || d.Faucet || ZERO) as Address;
export const DEPLOY_BLOCK = BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK || d.deployBlock || 0);
export const SELLER_BOT = (d.sellerBot || "") as Address | "";
export const JUROR_BOTS = (d.jurorBots || []) as Address[];

// Live mode once a real address exists. ?sim=1 forces the in-browser simulator.
export const HAS_DEPLOYMENT = SWAPSAFE_ADDRESS.toLowerCase() !== ZERO && !(d as { placeholder?: boolean }).placeholder;

export const SWAPSAFE_ABI = swapSafeAbi as unknown as Abi;
export const FAUCET_ABI = faucetAbi as unknown as Abi;

export const txUrl = (h: string) => `${EXPLORER}/tx/${h}`;
export const addrUrl = (a: string) => `${EXPLORER}/address/${a}`;
