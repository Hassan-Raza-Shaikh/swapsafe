# SwapSafe: pitch and slide outline

**One-liner:** Send a SwapSafe link in any OLX, Facebook or WhatsApp chat. The money sits in a smart contract until the buyer confirms the item, AI flags scammy listings, and disputes go to random jurors, not a company.

**Tagline:** Buy from strangers, without the scam.

**Tracks:** Payments/Fintech (primary), AI & Agentic AI, SocialFi.

---

## Slide 1: Title
- **SwapSafe** logo + tagline "Buy from strangers, without the scam."
- Live URL, Fuji contract address, team names.
- Visual: a phone showing a Discord or WhatsApp chat with a "Pay with SwapSafe" link.

## Slide 2: The problem
- **55%** of Pakistanis surveyed faced a financial scam last year; 44% started on social media. (Daily Times, Jun 2026)
- **77,000+** cybercrime complaints in 5 months of 2026; only 457 became cases. (Express Tribune, Jun 2026)
- **34%** of Facebook Marketplace listings tested by TSB were scams. (Sky News, Jan 2024)
- The pattern everyone knows: "6000 UC for Rs 2,500, send EasyPaisa first", or a gift card code that turns out to be already redeemed, and then it's your word against theirs.
- Speaker line: "OLX, Facebook and WhatsApp never touch the money. So someone always has to trust a stranger first."

## Slide 3: The solution
Three things in one link:
1. **Escrow**: money locked in a smart contract until the buyer accepts, or auto-released to the seller if the buyer goes silent.
2. **AI scam check**: every listing gets a 0 to 100 risk score with plain reasons before anyone pays.
3. **Random jury**: disputes go to 3 staked jurors; the verdict pays out automatically.
Plus **reputation tied to the wallet** that no one can delete.

## Slide 4: Demo (how a deal works)
- Flow graphic: List → Pay (locked) → Deliver, sealed on-chain → Accept / Timeout / Dispute → Jury checks the seal → Paid or Refunded.
- Screenshots: red AI badge on the "lifetime Netflix", "Paid" timeline with explorer link, jury votes, "Transaction reverted" on early withdraw.
- Speaker line: "Try it yourself in 60 seconds, no wallet needed."

## Slide 5: Why blockchain (not just "Daraz has escrow")
| Company escrow | SwapSafe |
|---|---|
| Only inside one app | A link that works in any chat |
| Company holds your money | The contract holds it; nobody can freeze or run off with it |
| Reviews can be wiped with a new account | Reputation lives on the wallet, across platforms |
| Support agent decides disputes | Random staked jurors; verdict executes itself |
- Why Avalanche: ~1 s finality and low fees make a live jury and short inspection windows usable; Avalanche L1s allow gasless wallets later.

## Slide 6: Business model and market
- **1.5% fee per completed deal (V2)**, paid from escrow; jurors are paid from that fee.
- "Pay with SwapSafe" button / API for classifieds sites, Instagram shops and WhatsApp sellers.
- Go-to-market: start with gift cards, game currency and accounts (the most scammed digital categories), seed with student buy/sell groups at universities.
- Every used-goods deal between strangers is a potential customer; no government approval needed to start (test asset now, stablecoins and PKR on-ramp once PVARA allows).

## Slide 7: Roadmap and ask
- **Next:** Chainlink VRF juror selection, seller deposits and dispute fees (V2), real issuer redeem checks, encrypted delivery to the buyer's wallet, PKR on-ramp, juror slashing.
- **Then:** Avalanche L1 with gasless, seedless wallets; stablecoin + PKR on-ramp under PVARA.
- Close: live URL + QR code, contract address, "Buy from strangers, without the scam."

---

## 30-second spoken pitch (for the video end or a form field)

"Half of Pakistanis have been scammed, and most online scams start on social media, where the platform never touches the money. SwapSafe is an escrow link you can send in any chat. The buyer's money is locked in a smart contract on Avalanche, and the delivered code is sealed on-chain so nobody can lie about it. AI flags scammy listings before anyone pays, and if there's a dispute, three random jurors decide and the contract pays out automatically. Reputation stays on the seller's wallet forever. We charge 1.5 percent per completed deal. Buy from strangers, without the scam."

## Answers to likely judge questions

- **"Isn't this just escrow?"** Escrow that no company holds, that works outside any single marketplace, with a dispute system nobody controls. That is the part only a blockchain can do.
- **"What stops jurors colluding?"** They are picked at random per dispute (VRF in production), they stake to join, and the roadmap adds slashing for jurors who keep voting against the majority.
- **"Normal people don't have crypto."** That's why the demo uses a burner wallet with no setup; production uses gasless wallets on an Avalanche L1 and a PKR on-ramp once regulation allows.
- **"What if the buyer lies that the code didn't work?"** The seal proves which code was sent and when; a redeem after the seal means the buyer used it, and the seller gets paid. A buyer who loses disputes gets a permanent record too. Silence after delivery auto-pays the seller.
- **"Is blockhash randomness safe?"** Not for production; it's the hackathon version. Chainlink VRF is first on the roadmap.
