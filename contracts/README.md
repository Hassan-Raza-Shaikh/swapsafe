# SwapSafe contracts (Foundry)

- `src/SwapSafe.sol`: escrow + random 3-juror disputes + wallet reputation. No withdraw function.
- `src/Faucet.sol`: drips test AVAX (`drip()` for self, `dripTo(addr)` for zero-balance burners), 1h cooldown.
- `test/SwapSafe.t.sol`: 16 tests (happy path, timeout, refund/release disputes, every demo revert message, faucet).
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
