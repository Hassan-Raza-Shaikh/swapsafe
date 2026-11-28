# SwapSafe: Team1 Pakistan Basecamp submission (ready to paste)

Form: https://hub.team1.network/events/team1-pakistan-basecamp-hackathon-y6tx/submit
Deadline: **Sat 28 Nov 2026, 11:59 PM PKT** (you can edit the submission until then).

How the form works: click **New project**, fill the fields below in order, press **Create project**, then submit that project to the event. Fields marked **required** must be filled to save; fields marked **for submissions** must be filled to submit.

Image files are in `swapsafe/media/submission/`.

---

**Hook:** Every gift card and game account deal on Discord is a trust fall. SwapSafe removes the trust. The money waits in a smart contract, the code is sealed on-chain, and if anyone lies, the blockchain shows who.

## Basics

**Project logo** (square): `media/submission/logo.png`

**Project name** (required)
```
SwapSafe
```

**Website**
```
https://swapsafe-delta.vercel.app
```

**Short description** (required, max 280 characters, this one is 253)
```
Pay a smart contract, not a stranger. SwapSafe is an escrow link for gift cards, game items and accounts sold in any chat. The code is sealed on-chain at delivery, AI flags scam listings, and random staked jurors settle disputes. Live on Avalanche Fuji.
```

**Full description** (for submissions, Markdown, max 20,000 characters). Paste everything inside the box:
````
**Buy gift cards, game items and accounts from strangers without getting scammed.**

**Try it (no wallet needed):** https://swapsafe-delta.vercel.app → click **Try it in 60 seconds**, or **▶ Play it for me** to watch the whole flow run by itself in about 45 seconds with real Fuji transactions.

## The problem

Online buying between strangers in Pakistan runs on trust, and that trust is broken.

- **55% of Pakistanis** surveyed experienced a financial scam in the past year, and 44% of those started on social media (Daily Times, Jun 2026).
- More than **77,000 cybercrime complaints** were filed in the first five months of 2026; only **457** became registered cases (Express Tribune, Jun 2026).
- TSB found **34% of Facebook Marketplace listings** it tested were scams. Meta's answer: "we don't facilitate payments" (Sky News, Jan 2024).

Digital goods are the worst case. Gift cards, game currency, skins and accounts are sold in Discord servers, Facebook groups and WhatsApp chats that never hold the money. Delivery is instant and leaves no trace, so every dispute becomes "the code was already used" versus "you used it yourself". Either the buyer pays first and hopes, or the seller sends the code first and hopes.

## The solution

A SwapSafe deal is just a link you can drop into any chat.

1. **You pay the contract, not the seller.** The buyer's AVAX is locked in the SwapSafe smart contract on Avalanche. There is no withdraw function: the seller cannot touch it.
2. **The code arrives sealed.** When the seller delivers, they call `markShipped` with `keccak256(code)`. What was sent, and when, is now fixed in a block. Nobody can swap the code or change their story later.
3. **AI scam check.** Every listing gets a 0 to 100 risk score with up to three plain reasons ("lifetime accounts are always shared or stolen", "asks you to pay outside the app", "brand-new seller") before anyone pays.
4. **Dead code? A random jury decides.** The buyer opens the code, the app checks it against the seal, and shows when it was redeemed. If it was redeemed *before* the seal, the seller lied. The buyer disputes, three staked jurors picked at random check the proof and vote, and the contract refunds the buyer by itself.
5. **Honest sellers are protected too.** If the buyer stays silent, the money auto-releases to the seller when the check window ends. If the buyer redeemed the code after the seal, the jury pays the seller.
6. **Reputation that can't be wiped.** Completed deals and lost disputes are written to the seller's wallet, across every platform.

## But what if…?

| Question | Answer | Status |
|---|---|---|
| Why not just use JazzCash, EasyPaisa or Daraz? | Wallet apps move money, they don't hold it until the code works, and Daraz escrow only works inside Daraz. With SwapSafe no company holds the money: nobody can run off with it, freeze it or lose it, and it works in any chat as a link. | Works today |
| The buyer says "the code didn't work" but actually used it? | The seal proves exactly which code was sent and when. A redeem *after* the seal means the buyer used it, and the jury pays the seller. Opening a dispute costs the buyer 0.001 AVAX, refunded only if they win. | Works today |
| The seller sends a code that's already used? | A redeem *before* the seal means it was dead when sent. The seller loses the deal and the buyer is refunded. The lost dispute stays on the seller's wallet permanently, and the seller loses the 10% deposit they locked when listing. | Works today |
| The seller takes the account back later? | The contract holds account deals for 7 days and nobody can release them early. A takeback inside that week means a dispute, with the seal as proof. | Works today |
| Can't the seller bribe the jurors? | Jurors are picked at random per dispute from a staked pool, so nobody knows who will judge, and they're paid only when they vote with the majority. The evidence (seal + redeem time) is public, so a bribed vote stands out. | Works today · Chainlink VRF on the roadmap |
| Normal people don't have crypto. | To try it, they don't need any: the site creates and funds a wallet automatically. For real money: pay in rupees via JazzCash/EasyPaisa, converted to a rupee stablecoin behind the scenes. | Roadmap |
| Isn't the code public on a blockchain? | No. Only its fingerprint (a hash) goes on-chain, and you can't recover the code from it. The code is published only during a dispute, when it's already dead. | Works today |
| How does SwapSafe make money? | A 1.5% fee per completed deal, taken from escrow by the contract. | Works today |

## Why it needs a blockchain

| Company escrow | SwapSafe |
|---|---|
| Only works inside one app | A link that works in any chat |
| The company holds your money | The contract holds it; nobody can freeze it or run off with it |
| Your word against theirs | The delivered code's hash and timestamp live in a block |
| A support agent decides disputes | Random staked jurors; the verdict executes itself |
| Reviews disappear with a new account | Reputation lives on the wallet, permanently |

## What's built on Avalanche

- **`SwapSafe.sol`** on Fuji C-Chain: escrow, sealed delivery, random juror selection and voting, timeouts and on-chain reputation, all in one contract (21 Foundry tests). V2 adds a 10% seller deposit, a 0.001 AVAX refundable dispute fee, juror pay for majority votes, a 7-day hold on account deals and a 1.5% protocol fee, all enforced on-chain (verified source on Routescan).
- **`Faucet.sol`** on Fuji: funds a fresh in-browser burner wallet with test AVAX so judges can try everything with zero setup.
- Every step of the demo is a real Fuji transaction with a Snowtrace link. A live **"Watch the blockchain"** panel follows each transaction from signing to its block, and a **"Where's the money?"** strip shows buyer → contract → seller.
- Avalanche's ~1-2 second blocks and low fees are what make a short check window and a live jury vote usable.

**Contracts (Avalanche Fuji, chainId 43113)**
- SwapSafe: [`0x9c8854A9D5081aBA19c593b484964Af55fEb53CB`](https://testnet.snowtrace.io/address/0x9c8854A9D5081aBA19c593b484964Af55fEb53CB)
- Faucet: [`0x6d04c8853234137de229698e326aecA917a3a273`](https://testnet.snowtrace.io/address/0x6d04c8853234137de229698e326aecA917a3a273)

## Try it in 60 seconds

1. Open https://swapsafe-delta.vercel.app and click **Try it in 60 seconds**. A burner wallet is created and our Faucet contract sends it test AVAX.
2. Spot the scam: the "Netflix Premium LIFETIME account, Rs 499" listing gets a red **Likely scam** warning with reasons.
3. Buy the Steam Wallet gift card: press and hold **Pay into escrow**. The money is now locked in the contract.
4. The demo seller bot delivers the code and seals its hash on-chain.
5. Play the scammer: try to withdraw the money early. The contract rejects it with `revert("Only buyer")`, and the app shows the exact `require` line.
6. Open the code: it matches the seal, but the (simulated) Steam lookup shows it was redeemed 2 hours *before* delivery. Press **"Code is dead!"** to dispute.
7. Three random jurors vote and the refund lands back in your wallet. The seller's lost dispute is now on their record for good.

## Business model

A 1.5% fee per completed deal, taken from escrow by the contract (live on Fuji). A "Pay with SwapSafe" button and API for Discord servers, Instagram shops, WhatsApp sellers and classifieds sites. We start with gift cards and game items, the most scammed categories, in university buy/sell groups.

## What's next

Chainlink VRF for juror selection, juror slashing, real issuer balance APIs (Steam, Google Play), image AI for stolen listing photos, gasless seedless wallets on an Avalanche L1, and a stablecoin / PKR on-ramp once PVARA allows.

**Repo:** https://github.com/Hassan-Raza-Shaikh/swapsafe
````

**Project stage** (required): `Testnet / beta`

**Launch date**: leave empty (not on mainnet).

**Country**: Pakistan (already selected).

**Categories**: click **Consumer**, **DeFi** and **Gaming**.

---

## How it's made

**Tech stack** (for submissions). Click these chips: `Solidity`, `TypeScript`, `React`, `Next.js`, `Foundry`, `wagmi`, `viem`. Then type and add: `Avalanche C-Chain`, `Tailwind CSS`, `OpenZeppelin`, `Google Gemini`, `Vercel`.

**How it's made** (for submissions, Markdown, max 10,000 characters):
````
## Architecture

Browser (Next.js app + burner wallet or Core) → SwapSafe and Faucet contracts on Avalanche Fuji C-Chain. Two server-side API routes on Vercel: an AI scam check and demo bots. There is no database: every listing, deal state, timeline entry and reputation number is read straight from the contract and its events.

## Smart contracts (Solidity ^0.8.24, Foundry, OpenZeppelin 5.x)

- **`SwapSafe.sol`** holds the whole deal lifecycle in one contract: `createDeal` → `pay` (money locked) → `markShipped` → `accept` / `claimAfterTimeout` / `dispute` → juror `vote` → refund or release. It also keeps the juror pool (jurors stake `0.005 AVAX` to join), seller deposits (10% of the price, locked at listing, slashed on a lost dispute), the 0.001 AVAX buyer dispute fee (refunded if the buyer wins), majority-only juror pay, a 7-day hold for account deals and the 1.5% fee and per-wallet reputation (deals done, disputes won and lost).
- Every cheat path reverts with a readable message: `"Only buyer"`, `"Wrong amount"`, `"Seller can't buy"`, `"Not a juror"`, `"Already voted"`, `"Inspection window open"`. There is no admin withdraw.
- **`Faucet.sol`** drips test AVAX to burner wallets (`dripTo(addr)` lets the server fund a zero-balance burner), with a cooldown.
- 21 Foundry tests cover the happy path, timeout, both dispute outcomes, deposits, fees, the account hold and every revert. `Deploy.s.sol` deploys both contracts, funds and registers three juror bots, and seeds the demo listings.

## The "hacky" part: proving who lied without changing the contract

Digital-goods disputes are "the code didn't work" versus "you used it". We turned that into something anyone can check, using only events the contract already emits:

- At delivery the seller calls `markShipped(dealId, "sealed:" + keccak256(code))`. The hash proves *what* was sent; the block timestamp proves *when*.
- When the buyer disputes, the app puts the opened code into the on-chain `dispute` reason. Jurors (or anyone) hash it and compare with the seal, then compare the redeem time with the seal time.
- Redeemed before the seal → the seller sent a dead code → refund. Redeemed after → the buyer used it → pay the seller. Hash mismatch → the buyer's "proof" isn't what was sent.

## Frontend (Next.js 14 App Router, TypeScript, Tailwind, viem / wagmi)

- Listings, deal page, dispute/jury view and seller profile. The deal timeline is built live from contract events, with a Snowtrace link on every step.
- **Zero-setup onboarding:** an in-browser burner wallet (localStorage) funded by our Faucet contract, so judges never install anything. Core wallet is supported for real users.
- **"Watch the blockchain" panel:** follows each transaction through signing → network → block, with block number, gas and explorer link. A failed cheat attempt shows the exact `require` line that blocked it.
- **Autopilot ("Play it for me")** runs the full 7-step demo with real transactions in about 45 seconds.
- **Reliable reads:** browser RPC calls go through a same-origin proxy with batching and fallback Fuji endpoints, so public-RPC rate limits don't break the demo.
- **Simulator fallback:** `?sim=1` runs the same rules in the browser if the chain is unreachable. `?theme=funny` switches to a local "Pakka Deal" skin.

## AI scam check (Google Gemini)

A server-side API route sends the listing (title, price, description, seller's on-chain history) to Gemini and gets back a 0 to 100 score, a verdict and up to three plain-language reasons. Signals: price far below market, paying outside escrow (EasyPaisa/JazzCash), urgency, brand-new wallet, past lost disputes. If the AI is unavailable, a rule-based engine takes over so the warning never disappears. The API key never reaches the browser.

## Demo bots

A Next.js API route with server-side test keys plays the seller (delivers and seals the code a few seconds after payment) and three jurors (vote a few seconds apart), so a solo judge can see the whole flow. Listings restock automatically so every judge gets a fresh gift card.
````

**Code repositories** (for submissions, must be public):
```
https://github.com/Hassan-Raza-Shaikh/swapsafe
```

**Deployed contract addresses** (click "Add address" twice):
```
0x9c8854A9D5081aBA19c593b484964Af55fEb53CB
```
```
0x6d04c8853234137de229698e326aecA917a3a273
```
(SwapSafe and Faucet, Avalanche Fuji C-Chain. If it asks for a network, pick Fuji / Avalanche C-Chain testnet.)

---

## Demo & media

**Demo and other links** (add each one):
```
https://swapsafe-delta.vercel.app
```
```
https://testnet.snowtrace.io/address/0x9c8854A9D5081aBA19c593b484964Af55fEb53CB
```

**Demo video** (YouTube, Loom or Vimeo): upload `media/submission/swapsafe-submission-video.mp4` (2:26, narrated and captioned, real Fuji deal on the V2 contract plus the real Routescan pages for the seal, the failed cheat, the dispute and the deciding vote) to YouTube as **Unlisted**, set `media/submission/youtube-thumbnail.png` as the thumbnail, and paste the link here. Title and description to paste are in `media/submission/YOUTUBE_UPLOAD.md`.

**Cover image** (16:9): `media/submission/cover-16x9.png`

**Screenshots** (up to 5, 16:9), in this order:
1. `screenshot-1-home.png`: home page
2. `screenshot-2-ai-scam-check.png`: AI flags the "Netflix lifetime" listing as a likely scam
3. `screenshot-3-cheat-blocked.png`: seller's early withdrawal blocked by the contract (`revert("Only buyer")`)
4. `screenshot-4-scam-stopped.png`: end-of-demo recap, every step a real Fuji transaction
5. `screenshot-5-how-it-works.png`: how it works and the live "What the blockchain is doing" strip

---

## Website & socials (optional)
- Other websites: `https://github.com/Hassan-Raza-Shaikh/swapsafe`
- Socials: skip unless you have an X/Twitter account for the project.

## Milestones (optional, click "Add milestone")
- **Chainlink VRF juror selection and juror slashing**: within 1 month
- **Real gift-card balance checks (Steam / Google Play) and image AI for stolen photos**: within 2 months
- **Gasless seedless wallets on an Avalanche L1, plus a stablecoin / PKR on-ramp once PVARA allows**: within 4 months

---

## Still needs you
0. **Top up the demo funder before judges try it.** The wallet that auto-funds judges (`0xAB530Fd5a5c67F248b59B2200de1894627bDa3Df`) has about 0.025 test AVAX left, enough for one more judge. Paste that address into the official Fuji faucet (https://core.app/tools/testnet-faucet/?subnet=c&token=c) a couple of times. The juror bots have about 0.008 AVAX each, which is fine for now.
1. **Make the repo public.** The form says code repositories must be public. Run:
   `gh repo edit Hassan-Raza-Shaikh/swapsafe --visibility public --accept-visibility-change-consequences`
2. **Upload the demo video** to YouTube (Unlisted) and paste the link.
3. **Invite teammates** to the project after you create it (the hub says teammates join by invite).
4. Optional: the scam check is running on the rule-based fallback right now. Adding `GEMINI_API_KEY` in Vercel turns the real AI on.
5. Press **Create project**, then **Submit** to the event. I haven't submitted anything.
