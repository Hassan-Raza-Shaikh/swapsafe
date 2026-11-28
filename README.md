# SwapSafe

**Buy gift cards, game items and accounts from strangers without getting scammed.**

> Every gift card and game account deal on Discord is a trust fall. SwapSafe removes the trust. The money waits in a smart contract, the code is sealed on-chain, and if anyone lies, the blockchain shows who.

Send a SwapSafe link in any Discord, Facebook or WhatsApp deal for a gift card, game skin, top-up or account. The buyer's money sits in a smart contract on Avalanche. When the seller delivers, the code's fingerprint (a hash) is sealed on-chain, so nobody can later change their story about what was sent. AI flags scammy listings before anyone pays, and if the code is dead, three random jurors check the proof, not a company.

> Docs: [video script](docs/VIDEO_SCRIPT.md) · [pitch outline](docs/PITCH.md)
>
> Built for **BASECAMP 2026** (GDGoC GIKI) on **Avalanche Fuji C-Chain**.

| | |
|---|---|
| **Live demo** | https://swapsafe-delta.vercel.app (no wallet needed: click "Try it in 60 seconds") |
| **Demo video (2:28, narrated)** | https://youtu.be/RB3aKF8yqGU (file: [media/submission/swapsafe-submission-video.mp4](media/submission/swapsafe-submission-video.mp4)) |
| **Raw autopilot run (81 s)** | [media/swapsafe-demo-fuji-digital.mp4](media/swapsafe-demo-fuji-digital.mp4) ("Play it for me", recorded 28 Nov) |
| **SwapSafe contract (Fuji)** | `0x9c8854A9D5081aBA19c593b484964Af55fEb53CB` · [view on explorer](https://testnet.snowtrace.io/address/0x9c8854A9D5081aBA19c593b484964Af55fEb53CB) |
| **SwapSafe V1 (first deploy, kept for history)** | [`0x3CD563eD28222c49512792E59A6814e05c5b221d`](https://testnet.snowtrace.io/address/0x3CD563eD28222c49512792E59A6814e05c5b221d) |
| **Faucet contract (Fuji)** | `0x6d04c8853234137de229698e326aecA917a3a273` · [view on explorer](https://testnet.snowtrace.io/address/0x6d04c8853234137de229698e326aecA917a3a273) |
| **Network** | Avalanche Fuji C-Chain, chainId `43113` |

---

## Try it in 60 seconds (for judges)

You do not need a wallet, AVAX, or any setup. Short on time? Click **▶ Play it for me** and the whole flow below runs by itself in about 45 seconds, with real transactions.

1. Open the live demo and click **Try it in 60 seconds**. A throwaway "burner" wallet is created in your browser and our Faucet contract sends it test AVAX (we pay the gas for that first drip).
2. Look at the listings. The **"Netflix Premium LIFETIME account, Rs 499"** listing gets a red AI warning with the reasons ("lifetime accounts are always shared or stolen", "asks you to pay outside the app", "brand-new seller").
3. Open a **Steam Wallet gift card, Rs 5,000** listing and press and hold **Pay into escrow**. Your test AVAX is now locked in the contract. Click the explorer link to see it on-chain.
4. A few seconds later the demo seller bot delivers the code and calls `markShipped()` with `keccak256(code)`. That hash is the **seal**, stored in a block with a timestamp.
5. Open the **seller cheat panel** and try to take the money early. The contract rejects it, and the app shows the exact `require()` line that blocked it.
6. Click **Open the code**. The app hashes it in your browser and shows it matches the seal. Click **check balance on Steam** (a simulated issuer lookup): it was redeemed 2 hours *before* the seal, so it was dead when the seller sent it.
7. Press and hold **"Code is dead!"** to open a dispute. The code goes on-chain with the dispute, so anyone can re-check it against the seal. Three random jurors see the evidence and vote, and the refund lands back in your wallet.
8. Open the seller's profile: the lost dispute is now on their record permanently.

**What's for sale:** Steam and Google Play gift cards, PUBG UC vouchers, a Valorant account, a CS2 skin, a Canva Pro team seat, a YouTube Premium family slot (the AI says "be careful": a new seller with a shared plan) and a "lifetime Netflix" scam. Each item card is drawn art, with no brand logos.

Every step is a real Fuji transaction with an explorer link. Along the way the app shows a **"where's the money"** strip (buyer → contract → seller), a short **"what just happened on-chain"** note after each step, and an end-of-demo recap listing every transaction. Listings restock automatically, so every judge gets a fresh gift card to buy. A live **Watch the blockchain** panel follows each transaction from signing to its block.

**No contracts reachable?** Add `?sim=1` to the URL (or run the app without deployed contracts) and the site runs an in-browser simulator with exactly the same rules. Add `?theme=funny` to see the **"Pakka Deal"** skin (Khala Shak, the Fraudia meter, the Panchayat jury).

---

## The problem

Online buying between strangers runs on trust, and in Pakistan that trust is broken.

- FIA received about **18,000 e-fraud applications** in a year. Cases grow 15 to 20% a year, but only **3 to 5% get registered**. ([Express Tribune, Jan 2025](https://tribune.com.pk/story/2523625/online-shopping-frauds-bedevil-buyers-1))
- More than **77,000 cybercrime complaints** were filed in the first five months of 2026, with online shopping scams among the most common. Only 457 became registered cases. ([Express Tribune, Jun 2026](https://tribune.com.pk/story/2615530/cybercrime-wave-exposes-online-security-gaps))
- **55% of Pakistanis** surveyed experienced a financial scam in the past year, and 44% of those scams started on social media. ([Daily Times, Jun 2026](https://dailytimes.com.pk/1505735/55-of-pakistanis-report-financial-scam-experiences/))
- Globally, TSB found **34% of Facebook Marketplace listings** it tested were scams. Meta's answer: "we don't facilitate payments or shipping." ([Sky News via Yahoo, Jan 2024](https://uk.news.yahoo.com/more-third-facebook-marketplace-ads-123800971.html)) About **13% of US adults** have fallen for a social-marketplace scam. ([Norton, 2026](https://us.norton.com/blog/research/marketplace-scam-statistics))

Digital goods are the worst case. Gift cards, game currency, skins and accounts are sold in Discord servers, Facebook groups and WhatsApp chats that never hold the money, delivery is instant and invisible, and afterwards it's one person's word against the other's: "the code was already used" versus "you used it yourself". So the buyer either pays first and hopes, or the seller sends the code first and hopes.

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

## Why blockchain, and not a normal escrow service?

"Daraz already has escrow" is true, but only inside Daraz. SwapSafe is built for the deals that happen everywhere else.

1. **Works where the scams are.** A SwapSafe deal is just a link. It works in any chat app, between any two people, with no marketplace in the middle. Company escrow only works inside that company's app.
2. **Nobody holds the money.** The contract does. No company can freeze it, lose it, go bankrupt with it, or run off with it. The rules (who gets paid, when) are public code that executes by itself.
3. **Reputation that can't be wiped.** Every completed deal and every lost dispute is written to the seller's wallet, across every platform. A scammer can't delete bad reviews by opening a new account, and a brand-new wallet starts with zero trust, which the AI check takes into account.
4. **Disputes by random, staked jurors.** Jurors put down a stake to join the pool and are picked at random for each dispute. The verdict pays out automatically. No support ticket, no "we'll get back to you in 5 to 7 working days".
5. **Nobody can change their story.** The delivered code's hash and its timestamp live in a block. The seller can't claim they sent a different code, and the buyer can't claim they received one.
6. **Honest sellers are protected too.** If the buyer goes silent after delivery, the money auto-releases to the seller when the check window ends. And if the buyer redeemed the code themselves, the timestamps show it and the jury pays the seller.

## How a deal works

```mermaid
stateDiagram-v2
    [*] --> Listed: seller createDeal()
    Listed --> Cancelled: seller cancel()
    Listed --> Paid: buyer pay() — money locked
    Paid --> Shipped: seller markShipped()
    Shipped --> Released: buyer accept()
    Shipped --> Released: window ends, claimAfterTimeout()
    Shipped --> Disputed: buyer dispute() — 3 jurors picked
    Disputed --> Refunded: 2 of 3 vote refund
    Disputed --> Released: 2 of 3 vote release
    Released --> [*]: seller paid, rep +1
    Refunded --> [*]: buyer refunded
```

1. **List.** The seller creates a listing with a title, price, what they promise ("unused, full Rs 5,000 balance, Pakistan region") and a check window. The AI scores it for scam signs before it goes live.
2. **Pay.** The buyer opens the link and pays into escrow. The money is locked in the contract, not sent to the seller.
3. **Deliver, sealed.** The seller sends the code (or login, or trade offer) to the buyer and calls `markShipped(dealId, "sealed:" + keccak256(code))`. The buyer's check window starts: 2 minutes in the demo; in real use 24 hours for gift cards, 7 days for accounts (so a seller who recovers the account later still loses), and the 8-day Steam trade hold for skins.
4. **Accept, time out, or dispute.**
   - Buyer accepts: the seller is paid.
   - Buyer stays silent past the window: anyone can trigger auto-release, and the seller is paid.
   - Buyer disputes inside the window: three registered jurors are picked at random.
5. **Jury.** Each juror votes refund or release. Two matching votes settle it, and the contract pays out immediately. Jurors on the winning side share a small fee.
6. **Reputation.** The seller's on-chain record updates: deals completed, disputes won, disputes lost.

### How we tell who lied: the sealed envelope

Digital deals usually end in "the code didn't work" versus "it worked, you used it". SwapSafe turns that into something anyone can check:

| Fact | Where it comes from | Who can fake it |
|---|---|---|
| **What** was delivered | `keccak256(code)` in the `Shipped` event. Only the real code hashes to it. | Nobody. The seller can't swap codes later; the buyer can't claim a different one. |
| **When** it was delivered | The block timestamp of that transaction | Nobody |
| **When** it was redeemed | The issuer (Steam, Google Play, Daraz) balance or redeem history. Simulated in the demo. | Not the buyer or the seller |

When the buyer disputes, the app puts the opened code into the dispute reason on-chain. Jurors (or anyone) hash it and compare with the seal, then compare the redeem time with the seal time:

- **Redeemed before the seal:** the code was dead when the seller sent it. The seller lied, so refund.
- **Redeemed after the seal:** the buyer used it. The buyer lied, so pay the seller.
- **Hash doesn't match:** the "proof" isn't what the seller sent, so the buyer's claim fails.

This needed no contract change: the seal rides in the existing `markShipped` note and the evidence in the `dispute` reason, both stored in events.

### Rules enforced by the contract

| Attempt | Result |
|---|---|
| Seller tries to take the money early | There is **no withdraw function**. `accept` by anyone but the buyer reverts with `"Only buyer"`. |
| Buyer pays the wrong amount | Reverts with `"Wrong amount"` |
| Seller tries to buy their own listing | Reverts with `"Seller can't buy"` |
| Someone who isn't an assigned juror votes | Reverts with `"Not a juror"` |
| A juror votes twice | Reverts with `"Already voted"` |
| Seller claims the money before the check window ends | Reverts with `"Inspection window open"` |

## AI scam check

Before anyone pays, each listing is scored 0 to 100 by an AI check (Google Gemini) running server-side. It returns a verdict (**safe**, **caution** or **likely scam**) and up to three plain-language reasons. Signals it looks for:

- Price far below market value
- Asking to pay outside escrow, by EasyPaisa/JazzCash, or "advance for discount"
- Urgency and pressure ("only today", "many buyers waiting")
- A new wallet with no completed deals, or a history of lost disputes
- Vague condition with no checklist

If the AI service is unavailable, a simple rule-based check takes over, so the warning never disappears.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[Next.js app<br/>viem / wagmi]
        BW[Burner wallet<br/>in localStorage]
        CORE[Core wallet<br/>optional]
    end
    subgraph Vercel
        SC[/api/scam-check<br/>Gemini + rule fallback/]
        BOT[/api/bot<br/>demo seller + juror bots/]
    end
    subgraph Fuji[Avalanche Fuji C-Chain]
        SS[SwapSafe.sol<br/>escrow + jury + reputation]
        FC[Faucet.sol<br/>test AVAX drip]
    end
    UI --> BW
    UI --> CORE
    UI -->|listing details| SC
    SC -->|score + reasons| UI
    BW -->|pay / accept / dispute| SS
    CORE -->|pay / accept / dispute| SS
    BW -->|drip| FC
    BOT -->|markShipped / vote| SS
    SS -->|events: timeline| UI
```

| Layer | Tech | What it does |
|---|---|---|
| Smart contracts | Solidity ^0.8.24, Foundry, OpenZeppelin 5.x | `SwapSafe.sol` holds escrow, juror selection and voting, and reputation in one contract (16 Foundry tests cover the happy path, timeout, both dispute outcomes and every revert message). `Faucet.sol` drips test AVAX to burner wallets (`drip()` for yourself, `dripTo(addr)` so a zero-balance burner can be funded), with a one-hour cooldown. |
| Chain | Avalanche Fuji C-Chain (43113) | Sub-second finality and low fees make a 60-second inspection window and live jury votes practical in a demo. |
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind, viem/wagmi | Listings, deal page with a live timeline built from contract events, jury view, seller profile. |
| AI | Google Gemini via a Next.js API route | Scam score and reasons. API key stays on the server. |
| Wallets | Burner wallet + injected (Core) | Judges can try everything with zero setup; real users can connect Core. |
| Demo bots | Next.js API route with server-side keys | Plays the seller (auto-ships a few seconds after payment) and three jurors (vote a few seconds apart) so a solo visitor can see the full flow. |
| Simulator | In-browser, same rules as the contract | Fallback when contracts are unreachable, or on demand with `?sim=1`. |

**Juror selection (hackathon version):** jurors are picked from the registered pool with `keccak256(blockhash(block.number - 1), dealId)`, skipping the buyer and seller. This is fine for a demo but predictable in principle; production uses Chainlink VRF (see roadmap).

## Repository layout

```
swapsafe/
  contracts/                # Foundry project
    src/SwapSafe.sol        # escrow + jury + reputation
    src/Faucet.sol          # drips test AVAX to burner wallets
    script/Deploy.s.sol     # deploys, seeds jurors + demo listings
    test/SwapSafe.t.sol
  web/                      # Next.js app (deployed on Vercel)
    app/                    # pages: /, /deal/[id], /sell, /dispute/[id], /profile/[address]
    app/api/scam-check/     # AI scam check
    app/api/bot/            # demo seller + juror bots
    lib/                    # config, burner wallet, theme copy
  shared/
    deployments.json        # deployed addresses
    abi/                    # contract ABIs
  docs/                     # this README, video script, pitch outline
```

## Run it yourself

### Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `cast`)
- Node.js 18+ and npm
- A Fuji wallet with test AVAX from the [Avalanche faucet](https://core.app/tools/testnet-faucet/)
- A Google Gemini API key (optional: the rule-based fallback works without it)

### 1. Contracts

```bash
cd contracts
forge build
forge test                         # 16 tests

# Deploy to Fuji: deploys SwapSafe + Faucet, funds and registers 3 juror bots,
# seeds 6 demo listings, writes addresses to ../shared/deployments.json.
# Put your testnet keys in ../.secrets/bots.env (git-ignored) and fund the
# deployer with ~1.5 Fuji AVAX first.
set -a; source ../.secrets/bots.env; set +a
forge script script/Deploy.s.sol --rpc-url fuji --broadcast
```

Verification commands (Routescan/Snowtrace, no API key needed) are in [`contracts/README.md`](contracts/README.md).

### 2. Web app

```bash
cd web
npm install
cp .env.example .env.local         # then fill in the values below
npm run dev                        # http://localhost:3000
```

`npm run dev` and `npm run build` first sync addresses and ABIs from `shared/`, so nothing needs to be copied by hand. With no deployed contracts the app runs the in-browser simulator.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | AI scam check (server-side only). Without it, the rule-based check is used. |
| `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, `SCAM_CHECK_MODE` | Optional tuning for the scam check |
| `BOT_SELLER_KEY` | Private key of the demo seller bot |
| `BOT_JUROR_KEYS` | Comma-separated keys of the 3 demo juror bots |
| `BOT_FUNDER_KEY` | Pays gas for `Faucet.dripTo` on new burner wallets (defaults to `BOT_SELLER_KEY`) |
| `NEXT_PUBLIC_RPC_URL` | Fuji RPC, defaults to the public endpoint |
| `NEXT_PUBLIC_SWAPSAFE_ADDRESS`, `NEXT_PUBLIC_FAUCET_ADDRESS`, `NEXT_PUBLIC_DEPLOY_BLOCK` | Optional overrides for the values in `shared/deployments.json` |

## Business model

- **1.5% fee per completed deal**, taken from escrow by the contract on release. Cheaper than losing a Rs 5,000 gift card to a dead code, and cheaper than card-based buyer protection.
- **Juror fee** comes out of that cut, so honest jurors earn for good verdicts.
- **Embeddable link and API** for classifieds sites, Instagram shops and WhatsApp sellers who want a "Pay with SwapSafe" button.

## Roadmap

- **Chainlink VRF** for juror selection that no one can predict or game.
- **Image AI**: detect stolen or stock photos and compare the delivered item against the listing photos.
- **Avalanche L1 with gasless wallets**, so buyers never see gas or seed phrases.
- **Stablecoin and PKR on-ramp**, once Pakistan's virtual asset regulator (PVARA) framework allows it.
- **Seller bond (live)**: sellers lock a 10% deposit that is slashed when they lose a dispute.
- **Real issuer checks**: verify gift card redeem times through issuer APIs instead of the simulated lookup.
- **Encrypted delivery**: encrypt the code to the buyer's wallet key so only they can open it, with the hash still public.
- **Juror reputation and slashing**: jurors who keep voting against the majority lose stake.

## Team

BASECAMP 2026 entry. `TEAM_NAMES_TBD`

## License

MIT
