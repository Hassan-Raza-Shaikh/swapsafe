# SwapSafe

**Buy and sell with strangers without getting scammed.**

Send a SwapSafe link in any OLX, Facebook or WhatsApp chat. The buyer's money sits in a smart contract on Avalanche until they confirm the item arrived as described. AI flags scammy listings before anyone pays, and if something goes wrong, three random jurors decide, not a company.

> Docs: [video script](docs/VIDEO_SCRIPT.md) · [pitch outline](docs/PITCH.md)
>
> Built for **BASECAMP 2026** (GDGoC GIKI) on **Avalanche Fuji C-Chain**.

| | |
|---|---|
| **Live demo** | https://swapsafe-delta.vercel.app (no wallet needed: click "Try it in 60 seconds") |
| **Demo video (2 min)** | `VIDEO_URL_TBD` |
| **SwapSafe contract (Fuji)** | `0x3CD563eD28222c49512792E59A6814e05c5b221d` · [view on explorer](https://testnet.snowtrace.io/address/0x3CD563eD28222c49512792E59A6814e05c5b221d) |
| **Faucet contract (Fuji)** | `0x6d04c8853234137de229698e326aecA917a3a273` · [view on explorer](https://testnet.snowtrace.io/address/0x6d04c8853234137de229698e326aecA917a3a273) |
| **Network** | Avalanche Fuji C-Chain, chainId `43113` |

---

## Try it in 60 seconds (for judges)

You do not need a wallet, AVAX, or any setup. Short on time? Click **▶ Play it for me** and the whole flow below runs by itself in about 45 seconds, with real transactions.

1. Open the live demo and click **Try it in 60 seconds**. A throwaway "burner" wallet is created in your browser and our Faucet contract sends it test AVAX (we pay the gas for that first drip).
2. Look at the listings. The **"PS5 brand new, Rs15,000"** listing gets a red AI warning with the reasons ("price far below market", "asks you to pay outside the app").
3. Open a **used iPhone 13** listing and press and hold **Pay into escrow**. Your test AVAX is now locked in the contract. Click the explorer link to see it on-chain.
4. A demo seller bot marks the phone as shipped a few seconds later.
5. Open the **seller cheat panel** and try to take the money early. The contract rejects it, and the app shows the exact `require()` line that blocked it.
6. Press and hold **"It's a brick!"** to open a dispute. Three randomly picked jurors vote live, and the refund lands back in your wallet.
7. Open the seller's profile: the lost dispute is now on their record permanently.

Every step is a real Fuji transaction with an explorer link. Along the way the app shows a **"where's the money"** strip (buyer → contract → seller), a short **"what just happened on-chain"** note after each step, and an end-of-demo recap listing every transaction. Listings restock automatically, so every judge gets a fresh iPhone to buy.

**No contracts reachable?** Add `?sim=1` to the URL (or run the app without deployed contracts) and the site runs an in-browser simulator with exactly the same rules. Add `?theme=funny` to see the **"Pakka Deal"** skin (Khala Shak, the Fraudia meter, the Panchayat jury).

---

## The problem

Online buying between strangers runs on trust, and in Pakistan that trust is broken.

- FIA received about **18,000 e-fraud applications** in a year. Cases grow 15 to 20% a year, but only **3 to 5% get registered**. ([Express Tribune, Jan 2025](https://tribune.com.pk/story/2523625/online-shopping-frauds-bedevil-buyers-1))
- More than **77,000 cybercrime complaints** were filed in the first five months of 2026, with online shopping scams among the most common. Only 457 became registered cases. ([Express Tribune, Jun 2026](https://tribune.com.pk/story/2615530/cybercrime-wave-exposes-online-security-gaps))
- **55% of Pakistanis** surveyed experienced a financial scam in the past year, and 44% of those scams started on social media. ([Daily Times, Jun 2026](https://dailytimes.com.pk/1505735/55-of-pakistanis-report-financial-scam-experiences/))
- The classic pattern: a WhatsApp group sells a Rs350,000 phone for Rs50,000, takes half upfront by EasyPaisa, then a fake courier asks for the rest. ([Loksujag](https://loksujag.com/story/online-frauds-gujran-wala-eng))
- Globally, TSB found **34% of Facebook Marketplace listings** it tested were scams. Meta's answer: "we don't facilitate payments or shipping." ([Sky News via Yahoo, Jan 2024](https://uk.news.yahoo.com/more-third-facebook-marketplace-ads-123800971.html)) About **13% of US adults** have fallen for a social-marketplace scam. ([Norton, 2026](https://us.norton.com/blog/research/marketplace-scam-statistics))

The places where people actually buy used goods (OLX, Facebook, Instagram, WhatsApp) never hold the money. So the buyer either pays first and hopes, or the seller ships first and hopes.

## Why blockchain, and not a normal escrow service?

"Daraz already has escrow" is true, but only inside Daraz. SwapSafe is built for the deals that happen everywhere else.

1. **Works where the scams are.** A SwapSafe deal is just a link. It works in any chat app, between any two people, with no marketplace in the middle. Company escrow only works inside that company's app.
2. **Nobody holds the money.** The contract does. No company can freeze it, lose it, go bankrupt with it, or run off with it. The rules (who gets paid, when) are public code that executes by itself.
3. **Reputation that can't be wiped.** Every completed deal and every lost dispute is written to the seller's wallet, across every platform. A scammer can't delete bad reviews by opening a new account, and a brand-new wallet starts with zero trust, which the AI check takes into account.
4. **Disputes by random, staked jurors.** Jurors put down a stake to join the pool and are picked at random for each dispute. The verdict pays out automatically. No support ticket, no "we'll get back to you in 5 to 7 working days".
5. **Honest sellers are protected too.** If the buyer goes silent after delivery, the money auto-releases to the seller when the inspection window ends. Neither side can hold the other hostage.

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

1. **List.** The seller creates a listing with a title, price, a condition checklist ("screen not cracked, battery above 85%") and an inspection window. The AI scores it for scam signs before it goes live.
2. **Pay.** The buyer opens the link and pays into escrow. The money is locked in the contract, not sent to the seller.
3. **Ship.** The seller marks the item as shipped. The buyer's inspection window starts (2 minutes in the demo, 48 hours in real use).
4. **Accept, time out, or dispute.**
   - Buyer accepts: the seller is paid.
   - Buyer stays silent past the window: anyone can trigger auto-release, and the seller is paid.
   - Buyer disputes inside the window: three registered jurors are picked at random.
5. **Jury.** Each juror votes refund or release. Two matching votes settle it, and the contract pays out immediately. Jurors on the winning side share a small fee.
6. **Reputation.** The seller's on-chain record updates: deals completed, disputes won, disputes lost.

### Rules enforced by the contract

| Attempt | Result |
|---|---|
| Seller tries to take the money early | There is **no withdraw function**. `accept` by anyone but the buyer reverts with `"Only buyer"`. |
| Buyer pays the wrong amount | Reverts with `"Wrong amount"` |
| Seller tries to buy their own listing | Reverts with `"Seller can't buy"` |
| Someone who isn't an assigned juror votes | Reverts with `"Not a juror"` |
| A juror votes twice | Reverts with `"Already voted"` |
| Seller claims the money before the window ends | Reverts with `"Inspection window open"` |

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

- **1 to 2% fee per completed deal**, paid from escrow. Cheaper than losing Rs50,000 to a fake courier, and cheaper than card-based buyer protection.
- **Juror fee** comes out of that cut, so honest jurors earn for good verdicts.
- **Embeddable link and API** for classifieds sites, Instagram shops and WhatsApp sellers who want a "Pay with SwapSafe" button.

## Roadmap

- **Chainlink VRF** for juror selection that no one can predict or game.
- **Image AI**: detect stolen or stock photos and compare the delivered item against the listing photos.
- **Avalanche L1 with gasless wallets**, so buyers never see gas or seed phrases.
- **Stablecoin and PKR on-ramp**, once Pakistan's virtual asset regulator (PVARA) framework allows it.
- **Courier integration**: auto-mark shipped from a tracking number.
- **Juror reputation and slashing**: jurors who keep voting against the majority lose stake.

## Team

BASECAMP 2026 entry. `TEAM_NAMES_TBD`

## License

MIT
