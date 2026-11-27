// Copies ../shared (written by the contracts thread) into lib/generated so the
// web app can be deployed on its own. Safe to run when ../shared is missing.
import fs from "node:fs";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname);
const src = path.resolve(here, "../../shared");
const dst = path.resolve(here, "../lib/generated");
fs.mkdirSync(dst, { recursive: true });
for (const f of ["deployments.json", "abi/SwapSafe.json", "abi/Faucet.json"]) {
  const from = path.join(src, f);
  if (fs.existsSync(from)) {
    fs.copyFileSync(from, path.join(dst, path.basename(f)));
    console.log("synced", f);
  }
}
