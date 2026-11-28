# SwapSafe contracts (Foundry)

**Live on Fuji (V2, verified):** SwapSafe [`0x9c8854A9D5081aBA19c593b484964Af55fEb53CB`](https://testnet.snowtrace.io/address/0x9c8854A9D5081aBA19c593b484964Af55fEb53CB) · Faucet [`0x6d04c8853234137de229698e326aecA917a3a273`](https://testnet.snowtrace.io/address/0x6d04c8853234137de229698e326aecA917a3a273) · V1 (history) `0x3CD563eD28222c49512792E59A6814e05c5b221d`

## V2 rules (how the grey areas are closed in code)

| Grey area | Rule in `SwapSafe.sol` |
|---|---|
| Seller sends a used/fake code | Seller locks a **deposit** (10% of price, min 0.001 AVAX) when listing. Loses a dispute: deposit pays the jurors (0.001) and the rest goes to the buyer. Wins or sells normally: deposit comes back. |
| Buyer lies "the code didn't work" | Disputing costs a **0.001 AVAX fee**. Buyer wins: refunded. Buyer loses: it pays the jurors. |
| Bribed / lazy jurors | Jurors **stake 0.005 AVAX**, are picked pseudo-randomly (skipping buyer and seller), and only **majority voters get paid**. Stake can only be withdrawn (`leaveJury`) with no open case. |
| Seller recovers a sold account | `createDealKind(..., kind=1)` = account: **7-day hold**, `accept()` reverts `"Account hold: 7 days"`, buyer can dispute during the whole hold. |
| Seller grabs money early | No withdraw function. `accept` by anyone but the buyer reverts `"Only buyer"`. |
| Business model | **1.5% protocol fee** on successful sales only (never on refunds), tracked in `totalProtocolRevenue`, withdrawable by the treasury. |

Live smoke test on Fuji (28 Nov): buyer paid 0.03, disputed with 0.001, 2 jurors voted refund, buyer received 0.033 back (price + fee + seller deposit minus juror reward), seller rep shows 1 dispute lost.

- `src/SwapSafe.sol`: escrow + random 3-juror disputes + wallet reputation. No withdraw function.
- `src/Faucet.sol`: drips test AVAX (`drip()` for self, `dripTo(addr)` for zero-balance burners), 1h cooldown.
- `test/SwapSafe.t.sol`: 21 tests (happy path, timeout, deposits, dispute fee, both dispute outcomes, account hold, juror pay/leave, every demo revert message, faucet).
- `script/DeployV2.s.sol` + `scripts/seed-v2.mjs`: the V2 deploy (reuses the Faucet) and listing seeder from `web/lib/catalog.ts`.
- `script/Deploy.s.sol`: deploys both, funds bots, registers 3 juror bots, seeds 6 listings (3x iPhone 13, 1 laptop, 2 scams; 120 s inspection window), writes `../shared/deployments.json`.

## Run

```bash
forge test
```

## Deploy to Fuji

Keys live in `../.secrets/bots.env` (testnet throwaways, git-ignored). Fund the `DEPLOYER_ADDRESS` in that file with ~1.5 Fuji AVAX first
(faucet fund 1, fee pool 0.02, bot gas/stakes ~0.25, deploy gas). Lower `FAUCET_FUND` if you have less.

```bash
set -a; source ../.secrets/bots.env; set +a
forge script script/Deploy.s.sol --rpc-url fuji --broadcast
# verify (Routescan / Snowtrace, no API key needed)
forge verify-contract <SWAPSAFE> src/SwapSafe.sol:SwapSafe --chain 43113 --verifier etherscan \
  --verifier-url https://api.routescan.io/v2/network/testnet/evm/43113/etherscan --etherscan-api-key verifyContract
forge verify-contract <FAUCET> src/Faucet.sol:Faucet --chain 43113 --verifier etherscan \
  --verifier-url https://api.routescan.io/v2/network/testnet/evm/43113/etherscan --etherscan-api-key verifyContract \
  --constructor-args $(cast abi-encode "constructor(uint256)" 250000000000000000)
```

After deploying, refresh ABIs: `node -e` copy of `out/<C>.sol/<C>.json` `.abi` into `../shared/abi/<C>.json` (already done for the current source).
