# SwapSafe: 2-minute demo video script

**Length:** 2:00 (about 295 spoken words, roughly 150 per minute; trim scene 7 if you run long).
**Format:** screen recording of the live app (1920x1080, browser zoom 110 to 125% so text reads on a phone), voiceover recorded separately or live, captions burned in.
**Rule for the judge:** every claim on screen is backed by something they can click. Show the explorer at least twice.

## Before you record

- [ ] Fresh browser profile (or incognito) so "Try it in 60 seconds" creates a new burner wallet on camera.
- [ ] Faucet contract has enough AVAX for several drips. Seller bot and the 3 juror bots have gas.
- [ ] Seeded listings are live (they auto-restock, so an unsold iPhone should always be there).
- [ ] AI check results are cached for the seeded listings so the badges appear instantly.
- [ ] Inspection window on the seeded deals is 120 seconds, so dispute within 2 minutes of "Shipped".
- [ ] If Fuji misbehaves on recording day, `?sim=1` runs the same flow in the in-browser simulator. Prefer the real chain for the video; only use the simulator if you say so on screen.
- [ ] Open a second tab on the Fuji explorer at the SwapSafe contract address.
- [ ] Do one full dry run, then record. Record each scene as its own clip so a slow transaction can be cut.
- [ ] Hide bookmarks bar, notifications, and anything personal.

## Script

| Time | Scene | On screen (shot) | Voiceover | Caption / overlay |
|---|---|---|---|---|
| 0:00–0:10 | **1. Hook** | Landing page, problem banner fills the frame. Slow zoom on the stat. | "A third of the Facebook Marketplace listings one bank tested were scams. In Pakistan, only 3 to 5 percent of online fraud cases even get registered. If you buy from a stranger, you're on your own." | "34% of Marketplace listings tested were scams" · "Only 3–5% of e-fraud cases registered (FIA)" |
| 0:10–0:15 | **2. Intro** | Cursor clicks **Try it in 60 seconds**. Wallet chip appears with test AVAX. | "SwapSafe fixes that with one link. No wallet needed. This button just gave me a test wallet with free AVAX." | "No wallet. No setup." |
| 0:15–0:30 | **3. AI flags the fake PS5** | Listings grid. Red badge on "PS5 brand new Rs15,000". Hover or open it: score and 3 reasons. | "Before anyone pays, AI checks every listing. This PS5 is 'brand new' for fifteen thousand rupees and asks you to pay outside the app for a discount. Red flag, with the reasons spelled out." | Highlight each reason as it is read |
| 0:30–0:50 | **4. Buy the iPhone, money locked** | Open "iPhone 13, 128GB, battery 86%" (green badge). Press and hold **Pay into escrow**. The "where's the money" strip moves the coin from buyer to contract; the "what just happened on-chain" note appears. Timeline shows **Paid**. Click explorer link, show the tx in the explorer tab for 2 seconds. Back to app: seller bot marks **Shipped**. | "This iPhone looks legit, so I pay. But the money doesn't go to the seller. It's locked in a smart contract on Avalanche. Here's the transaction on-chain. The seller ships, and now I have a window to inspect what I got." | "Money locked in the contract, not with the seller" · "Inspection window: 2 min (real: 48 h)" |
| 0:50–1:20 | **5. "It's a brick!" → jury → refund** | Press and hold **It's a brick!**, type reason. Jury view: 3 juror avatars. Votes appear one by one: Refund, Refund. Verdict banner. Wallet balance ticks back up. | "The box arrives and it's a brick. I hit dispute. The contract picks three random jurors from a staked pool, not a support agent. Votes come in live. Two out of three say refund, and the contract pays me back automatically. No ticket, no waiting, nobody to beg." | "3 random jurors" · "2 of 3 votes → automatic refund" · Show balance before/after |
| 1:20–1:35 | **6. Seller tries to withdraw early** | Open the **seller cheat panel** on a paid deal and try to take the money. Red revert with the exact `require()` line from the contract that blocked it (zoom in on it). Then open the seller's profile: "Disputes lost: 1". Optional 2 s flash of the end-of-demo recap listing every transaction. | "Now let's play the scammer. Can the seller just take the money early? The contract says no. There is no withdraw button in the code. And that lost dispute is now on the seller's wallet forever. New account? New wallet, zero trust." | "Transaction reverted" · "Reputation can't be deleted" |
| 1:35–2:00 | **7. Why blockchain + business + roadmap** | Simple end slides (3 quick cards), or the landing page with overlays. End on logo + live URL + contract address. | "Why blockchain? OLX, Facebook and WhatsApp never hold your money, and company escrow only works inside one app. SwapSafe is a link that works in any chat, nobody holds the money but the contract, and reputation follows the wallet everywhere. We take 1 to 2 percent per deal. Next: Chainlink VRF for jurors, image AI, gasless wallets on an Avalanche L1, and a rupee on-ramp under PVARA. SwapSafe. Buy from strangers, without the scam." | Card 1: "Works in any chat · Nobody holds the money · Reputation you can't wipe" · Card 2: "1–2% fee per deal" · Card 3: "Roadmap: VRF · Image AI · Gasless L1 · PKR on-ramp" · End: https://swapsafe-delta.vercel.app + contract `0x3CD563eD28222c49512792E59A6814e05c5b221d` |

## Shot list (record in this order)

1. Landing page with stat banner (static, 5 s, for the zoom).
2. Click "Try it in 60 seconds", wallet funded.
3. Listings grid, then the PS5 listing detail with AI reasons.
4. iPhone listing → Pay into escrow → Paid on the timeline.
5. Explorer tab showing the pay transaction (value, to = SwapSafe contract).
6. Seller bot marks Shipped (wait in the app; cut the wait in editing).
7. "It's a brick!" → jury view → 2 votes → refund verdict → balance updated.
8. Seller cheat panel → try to take the money → revert with the `require()` line.
8b. End-of-demo recap screen with every tx (for a quick flash in scene 6 or 7).
9. Seller profile with the lost dispute.
10. Three end cards + final frame with URL and contract address.

## Editing notes

- Cut every transaction wait longer than 1 second; add a small "⏱ confirmed in ~1 s on Avalanche" note once, honestly, if it was fast.
- Keep the cursor visible and slow. Zoom in (2x crop) on badges, reasons, the revert message and the balance.
- Captions on throughout: many judges watch muted.
- Light background music at low volume, none under the voiceover peaks.
- If the funny "Pakka Deal" theme is chosen (`?theme=funny` or the header toggle), swap captions to the theme copy (Khala Shak, Fraudia meter, Panchayat, Imaandar Seller) but keep the voiceover the same; flip the theme toggle on screen for 2 seconds in scene 2 so judges know both exist.

## Backup plan if something breaks during recording

- Fuji slow: record the scene again later; never fake a transaction.
- AI endpoint down: the rule-based fallback still shows a warning. Say "AI check" anyway only if the fallback label is honest ("scam check").
- Jury bot doesn't vote: vote manually from the juror keys with `cast send <SwapSafe> "vote(uint256,bool)" <dealId> true` and record the jury view updating.
