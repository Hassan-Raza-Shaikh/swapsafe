# SwapSafe: shared build spec (BASECAMP 2026)

Buy and sell with strangers without getting scammed. Escrow link that works in any chat (OLX, Facebook, WhatsApp), AI scam check on listings, disputes decided by random jurors, reputation tied to the wallet.
Pitch, evidence and demo script: https://claude.ai/artifact/LQGhsneLDUR4EZ5n1Hrerq (section "FINAL PICK: SwapSafe").

Deadline: submission Sat 28 Nov 2026, 10 AM PKT. Judging is ONLINE ONLY, so the live link must explain itself to a solo judge with no wallet.

## Stack

- Contracts: Solidity ^0.8.24, Foundry (forge/cast), OpenZeppelin 5.x. Network: Avalanche Fuji C-Chain (chainId 43113, RPC https://api.avax-test.network/ext/bc/C/rpc). Verify on the Fuji explorer.
- Frontend: Next.js 14 (App Router) + TypeScript + Tailwind + viem/wagmi. Deployed on Vercel.
- AI: Next.js API route calling Gemini (Google credits). Server-side key only.
- Payment asset: native test AVAX (simplest). No ERC-20 tonight.

## Folder layout (one repo, `swapsafe/`)

```
swapsafe/
  contracts/                # Foundry project
    src/SwapSafe.sol        # escrow + jury + reputation in ONE contract (fewer moving parts)
    src/Faucet.sol          # drips test AVAX to burner wallets
    script/Deploy.s.sol     # deploys both, seeds jurors + demo listings, writes addresses
    test/SwapSafe.t.sol
  web/                      # Next.js app
    app/                    # pages (see Screens)
    app/api/scam-check/route.ts
    app/api/bot/route.ts    # server-side bots: seller ships, jurors vote (demo only)
    lib/config.ts           # reads shared/deployments.json + ABI
    lib/burner.ts           # burner wallet create/load + faucet call
    lib/theme.ts            # "serious" | "funny" copy + style tokens
  shared/
    deployments.json        # { "chainId": 43113, "SwapSafe": "0x...", "Faucet": "0x..." }
    abi/SwapSafe.json       # copied from contracts/out after forge build
    abi/Faucet.json
  docs/README.md, docs/VIDEO_SCRIPT.md
```

The contract thread owns `contracts/` and writes `shared/`. The frontend thread only reads `shared/`. Until real addresses exist, the frontend uses the interface below and a placeholder address.

## Contract interface: SwapSafe.sol (FROZEN; change only by agreement)

```solidity
enum State { Listed, Paid, Shipped, Released, Disputed, Refunded, Cancelled }

struct Deal {
    address seller;
    address buyer;          // 0 until paid
    uint96  price;          // wei
    uint40  inspectWindow;  // seconds (demo 60, real 172800)
    uint40  shippedAt;
    State   state;
    string  title;
    string  termsURI;       // JSON or text: description + condition checklist
    uint8   votesRefund;
    uint8   votesRelease;
}

struct Rep { uint32 completed; uint32 disputesWon; uint32 disputesLost; }

// Listing and escrow
function createDeal(string title, string termsURI, uint96 price, uint40 inspectWindow) returns (uint256 dealId);
function cancel(uint256 dealId);                  // seller, only while Listed
function pay(uint256 dealId) payable;             // buyer, msg.value == price, Listed -> Paid
function markShipped(uint256 dealId, string note);// seller, Paid -> Shipped, sets shippedAt
function accept(uint256 dealId);                  // buyer, Shipped -> Released, pays seller
function claimAfterTimeout(uint256 dealId);       // anyone, Shipped and now > shippedAt + inspectWindow -> Released
function dispute(uint256 dealId, string reason);  // buyer, Shipped and inside window -> Disputed, picks 3 jurors

// Jury
function registerJuror() payable;                 // stake >= JUROR_STAKE (0.01 AVAX)
function jurorsOf(uint256 dealId) view returns (address[3] memory);
function vote(uint256 dealId, bool refund);       // assigned juror, once; 2 matching votes resolve
// resolve: refund -> buyer gets price, state Refunded; release -> seller gets price, state Released
// winning-side jurors split DISPUTE_FEE (paid from a small fee pool funded at deploy) — keep simple

// Views
function getDeal(uint256 dealId) view returns (Deal memory);
function dealCount() view returns (uint256);
function reputation(address who) view returns (Rep memory);

// Events (frontend timeline is built from these)
event DealCreated(uint256 indexed dealId, address indexed seller, uint96 price, string title);
event DealCancelled(uint256 indexed dealId);
event Paid(uint256 indexed dealId, address indexed buyer, uint96 amount);
event Shipped(uint256 indexed dealId, string note);
event Released(uint256 indexed dealId, address indexed seller, uint96 amount, bool byTimeout);
event Disputed(uint256 indexed dealId, string reason, address[3] jurors);
event Voted(uint256 indexed dealId, address indexed juror, bool refund);
event Refunded(uint256 indexed dealId, address indexed buyer, uint96 amount);
```

Rules that the demo shows off (must revert with these exact messages):
- Seller cannot take money early: there is NO withdraw function; `accept` by non-buyer reverts `"Only buyer"`.
- `pay` with wrong amount: `"Wrong amount"`. Paying own listing: `"Seller can't buy"`.
- `vote` by non-juror: `"Not a juror"`. Double vote: `"Already voted"`.
- `claimAfterTimeout` too early: `"Inspection window open"`.

Juror selection: tonight use `keccak256(blockhash(block.number-1), dealId)` over the registered juror list, skipping buyer and seller. Say "Chainlink VRF" in the roadmap; only swap in VRF if everything else is done.

Reputation: `accept`/timeout → seller.completed++. Dispute resolved → winner disputesWon++, loser disputesLost++.

Faucet.sol: `drip()` sends 0.5 test AVAX to msg.sender once per address per hour. Funded at deploy from the team wallet (get Fuji AVAX from the official faucet early; it can be slow).

Deploy script seeds: 3 juror bot wallets registered; 4 demo listings from a "seller bot" wallet (2 legit, e.g. "iPhone 13, 128GB, battery 86%"; 2 scammy, e.g. "PS5 brand new Rs15,000, pay outside app for discount").

## AI scam check: POST /api/scam-check

Request: `{ title, price, priceCurrency, description, sellerRep: { completed, disputesLost }, sellerAgeDays }`
Response: `{ score: 0-100, verdict: "safe" | "caution" | "likely_scam", reasons: string[] (max 3), funnyLine?: string }`
Gemini prompt returns strict JSON. Signals: price far below market, asks to pay outside escrow or by EasyPaisa/advance, urgency, new wallet with no deals, vague condition. `funnyLine` is only shown in funny theme (Khala Shak voice). Cache results per dealId. If the AI call fails, fall back to simple rules so the demo never breaks.

## Frontend screens

1. `/` Landing: problem banner with one stat, "Try it in 60 seconds" button (creates burner wallet + faucet drip), listings grid with AI badges.
2. `/deal/[id]` Listing + deal: details, AI verdict + reasons, "Pay into escrow", live timeline from events (Paid → Shipped → Accepted/Disputed → Resolved) with Fuji explorer links, buyer buttons (Accept / "It's a brick!" dispute).
3. `/sell` Create listing (title, price, condition checklist, inspection window) → AI check preview → createDeal.
4. `/dispute/[id]` Jury view: reason, 3 jurors, votes appearing live, verdict.
5. `/profile/[address]` Reputation + badges.
6. Seller-mode toggle on a deal: "Try to withdraw early" button that sends a tx that reverts and shows the reason.

Wallet: burner key in localStorage (wrapped in try/catch), plus "Connect Core" via wagmi injected connector. Demo bots run via `/api/bot` with server-side keys (seller bot auto-ships ~5 s after payment; juror bots vote ~3 s apart, refund if reason contains "brick", else majority random).

## Theme toggle (decide later)

`lib/theme.ts` exports two copy sets keyed by the same ids. Serious: "SwapSafe", "Scam risk: High", "Dispute jury", "Trusted seller". Funny ("Pakka Deal"): "Khala Shak says...", "Fraudia meter", "Panchayat", "Imaandar Seller ✅" / "Certified Fraudia 🧱". Default: serious. Toggle in the header. All UI text goes through theme keys, never hard-coded.

## Submission pack

- Live Vercel URL, verified Fuji contract addresses in README.
- 2-minute video: hook stat (10 s) → AI flags the fake PS5 (15 s) → buy iPhone, money locked (20 s) → "It's a brick!" → jury → refund (30 s) → seller withdraw attempt reverts (15 s) → why blockchain + business model (1-2% per deal) + roadmap (VRF, image AI, Avalanche L1 gasless wallets, PKR on-ramp under PVARA) (30 s).
- Evidence links: see the doc's FINAL PICK section.

## Build order / integration checkpoints (PKT)

- ~2:30 AM: contract interface compiles, ABI committed to `shared/abi`, placeholder addresses. Frontend builds against the ABI.
- ~4:30 AM: contracts deployed + verified on Fuji, `shared/deployments.json` filled, seeds done.
- ~6:30 AM: end-to-end happy path + dispute path working on the live URL.
- ~8:00 AM: theme decision, polish, record video.
- 9:30 AM: submit (buffer before 10 AM).
