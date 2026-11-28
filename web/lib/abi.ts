import { parseAbi, type Abi } from "viem";
import generated from "./generated/SwapSafe.json";

// The V2 contract ABI, exported by the contracts thread (shared/abi/SwapSafe.json).
// V2 adds the seller deposit (payable createDeal / createDealKind), the buyer dispute
// fee (payable dispute), the 7-day account hold and the 1.5% protocol fee.
const raw = generated as unknown as Abi | { abi: Abi };
export const swapSafeAbi = (Array.isArray(raw) ? raw : (raw as { abi: Abi }).abi) as Abi;

export const faucetAbi = parseAbi(["function drip()", "function dripTo(address to)", "function canDrip(address who) view returns (bool)"]);
