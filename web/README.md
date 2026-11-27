# SwapSafe web

Next.js 14 (App Router) + viem + Tailwind. Styled with the BOTB poster system (Anton + Bricolage Grotesque, ink outlines, hard shadows).

```bash
npm install
cp .env.example .env.local   # optional; see below
npm run dev                  # http://localhost:3000
```

## Two modes

- **Live (Avalanche Fuji):** used when `../shared/deployments.json` has real addresses and `placeholder: false`. `npm run dev` / `npm run build` copy it into `lib/generated/` first (`scripts/sync-shared.mjs`), so the app can also be deployed on its own.
- **Simulator:** used while the contracts are not deployed, or with `?sim=1`. Same rules and revert messages as `SwapSafe.sol`, state kept in the browser. A yellow banner says so.

`?theme=funny` previews the Pakka Deal skin (also the "Fun mode" toggle in the header).

## How the demo works without a wallet

1. A burner key is created in `localStorage` (`lib/burner.ts`).
2. `/api/bot` `fund` calls `Faucet.dripTo(burner)` with a server key that pays gas, falling back to a direct transfer.
3. The buyer signs `pay`, `accept`, `dispute` in the browser with the burner key.
4. `/api/bot` plays the other side: `ship` (seller bot calls `markShipped`), `vote` (juror bots), `cheat` (seller bot calls `accept`, which reverts with `"Only buyer"`; sent with a fixed gas limit so the failed tx is visible on the explorer), `restock` (keeps two demo iPhones listed).

## Layout

```
app/                 pages + api/bot, api/scam-check (AI thread)
components/          DealScreen, JuryPanel, CheatPanel, HoldButton, MoneyFlow, Guide, ...
lib/engine/live.ts   viem reads/writes + event-log timeline
lib/engine/sim.ts    in-browser simulator
lib/theme.ts         every UI string, serious + funny skins
```

Note: Next's file tracer crashes on BigInt literals like `10n` in client code, so the code uses `BigInt("10")`.

## Recording the demo video

`node scripts/record-demo.cjs <url> demo.mp4` opens a fresh browser, clicks **Play it for me** and records the whole autopilot run (about a minute) to an MP4. Add `--phone` for a portrait phone recording or `--funny` for the Pakka Deal skin. Needs Playwright's Chromium and ffmpeg.
