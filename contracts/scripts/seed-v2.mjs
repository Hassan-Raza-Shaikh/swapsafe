// Seeds V2 listings from web/lib/catalog.ts using the seller bot key.
// usage: node scripts/seed-v2.mjs <rpc> <swapsafe> <catalog.json> key1,key2,...
// Needs env BOT_SELLER_KEY. Uses `cast` (Foundry). Account-type items use createDealKind(...,1) => 7-day hold.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const [rpc, swap, catalogPath, keys] = process.argv.slice(2);
const cat = JSON.parse(readFileSync(catalogPath, "utf8"));
const cast = (...a) => execFileSync("cast", a, { encoding: "utf8" }).trim();
for (const key of keys.split(",")) {
  const it = cat.find((c) => c.key === key);
  const wei = cast("to-wei", it.priceAvax);
  const dep = cast("call", swap, "sellerDeposit(uint256)(uint256)", wei, "--rpc-url", rpc).split(" ")[0];
  const kind = it.terms.delivery === "account" ? 1 : 0;
  cast("send", swap, "createDealKind(string,string,uint96,uint40,uint8)", it.title, JSON.stringify(it.terms), wei, String(it.window), String(kind),
    "--value", dep, "--private-key", process.env.BOT_SELLER_KEY, "--rpc-url", rpc);
  console.log(`listed ${key} price ${it.priceAvax} deposit ${dep} kind ${kind}`);
}
