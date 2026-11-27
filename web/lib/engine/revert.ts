import { BaseError, ContractFunctionRevertedError } from "viem";

/** Pulls the human revert string ("Only buyer") out of a viem error. */
export function revertReason(err: unknown): string {
  if (err instanceof BaseError) {
    const rev = err.walk((e) => e instanceof ContractFunctionRevertedError);
    if (rev instanceof ContractFunctionRevertedError) {
      const arg = rev.data?.args?.[0];
      if (typeof arg === "string") return arg;
      if (rev.reason) return rev.reason;
    }
    const m = /reverted with (?:the following )?reason:?\s*\n?\s*(.+)/i.exec(err.message);
    if (m) return m[1].split("\n")[0].trim();
    if (/insufficient funds/i.test(err.message)) return "Not enough test AVAX in wallet";
    return err.shortMessage || err.message;
  }
  return err instanceof Error ? err.message : String(err);
}
