# SwapSafe: 2-minute demo video script

**Length:** 2:00 (about 300 spoken words; trim scene 6 if you run long). Shortcut: **▶ Play it for me** runs the whole flow by itself.
**Format:** screen recording of the live app (1920x1080, browser zoom 110 to 125% so text reads on a phone), voiceover recorded separately or live, captions burned in.
**Rule for the judge:** every claim on screen is backed by something they can click. Show the explorer at least twice.

## Before you record

- [ ] Fresh browser profile (or incognito) so "Try it in 60 seconds" creates a new burner wallet on camera.
- [ ] Faucet contract has enough AVAX for several drips. Seller bot and the 3 juror bots have gas.
- [ ] Seeded listings are live (they auto-restock, so an unsold Steam gift card should always be there).
- [ ] AI check results are cached for the seeded listings so the badges appear instantly.
- [ ] Check window on the seeded deals is 120 seconds, so dispute within 2 minutes of "Shipped".
- [ ] If Fuji misbehaves on recording day, `?sim=1` runs the same flow in the in-browser simulator. Prefer the real chain for the video; only use the simulator if you say so on screen.
- [ ] Open a second tab on the Fuji explorer at the SwapSafe contract address.
- [ ] Do one full dry run, then record. Record each scene as its own clip so a slow transaction can be cut.
- [ ] Hide bookmarks bar, notifications, and anything personal.

## Script

| Time | Scene | On screen (shot) | Voiceover | Caption / overlay |
|---|---|---|---|---|
| 0:00–0:10 | **1. Hook** | Landing page hero with the hook line. | "Every gift card and game account deal on Discord is a trust fall. SwapSafe removes the trust. The money waits in a smart contract, the code is sealed on-chain, and if anyone lies, the blockchain shows who." | "Trust fall → no trust needed" |
| 0:10–0:15 | **2. Intro** | Click **Try it in 60 seconds**. Wallet chip appears with test AVAX. | "SwapSafe fixes that with one link. No wallet needed. This button just gave me a test wallet with free AVAX." | "No wallet. No setup." |
| 0:15–0:27 | **3. AI flags the fake Netflix** | Open "Netflix Premium LIFETIME account, Rs 499". Red badge, score and reasons. | "Before anyone pays, AI checks every listing. A lifetime Netflix account for 499 rupees, pay on JazzCash first? Lifetime accounts are always stolen logins. Red flag, reasons spelled out." | Highlight each reason |
| 0:27–0:42 | **4. Buy the gift card, money locked** | Open "Steam Wallet gift card, Rs 5,000". Press and hold **Pay into escrow**. Money strip moves to the contract. Watch the blockchain panel: signed, sent, in block #. | "This Steam card looks legit, so I pay. The money goes into a smart contract on Avalanche, not to the seller. Here it is landing in a block." | "Money locked in the contract, not with the seller" |
| 0:42–0:57 | **5. Sealed delivery** | Seller bot delivers. Sealed delivery panel: seal hash, block, time. Timeline shows the seal. | "The seller delivers the code, and in the same transaction locks its fingerprint, a hash, on-chain with a timestamp. Only the real code matches that fingerprint. From here, nobody can change their story." | "keccak256(code) sealed on-chain" |
| 0:57–1:07 | **6. Seller tries to grab the money** | Seller cheat panel → revert "Only buyer" with the require() line. | "Can the seller just take the money now? The contract says no. There is no withdraw button." | "Transaction reverted" |
| 1:07–1:30 | **7. Open, check, prove** | Click **Open the code** → "Fingerprint matches the seal". Click **check balance on Steam** → "redeemed 2h 13m before the seal". Hold **Code is dead!**. | "I open the code. My browser hashes it: it matches the seal, so this is exactly what he sent. Steam says it was redeemed two hours before he sealed it. So it was dead when he sold it. That's not my word against his. That's proof." | "Matches the seal ✅" · "Redeemed BEFORE delivery → seller lied" |
| 1:30–1:45 | **8. Jury → refund** | Jury panel shows the same evidence. Votes: Refund, Refund. Verdict, balance up. Seller profile: disputes lost 1. | "Three random jurors from a staked pool see the same check. Two vote refund, and the contract pays me back by itself. And if I'd used the code myself, the timestamps would show that too, and the seller gets paid." | "2 of 3 votes → automatic refund" |
| 1:45–2:00 | **9. Why blockchain + business** | End cards, then logo + live URL + contract address. | "Discord and WhatsApp never hold your money. SwapSafe is a link that works in any chat, the contract holds the money, and the seal means nobody can lie about delivery. We take 1.5 percent per completed deal. SwapSafe. Buy codes from strangers, without the scam." | "Works in any chat · Nobody holds the money · Nobody can change their story" · https://swapsafe-delta.vercel.app |

## Shot list (record in this order)

1. Landing page with stat banner (static, 5 s, for the zoom).
2. Click "Try it in 60 seconds", wallet funded.
3. Netflix listing detail with AI reasons.
4. Steam gift card → Pay into escrow → Paid on the timeline.
5. Explorer tab showing the pay transaction (value, to = SwapSafe contract).
6. Seller bot delivers; Sealed delivery panel with the seal (cut the wait in editing).
7. Open the code → matches the seal → Steam check → "Code is dead!" → jury view → 2 votes → refund verdict.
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

## Answering the "but what if" questions (for Q&A or a 15-second insert)

Point the camera at the **But what if…?** section on the home page. Each card says whether it works today or is on the roadmap. The seller deposit, dispute fee, 7-day account hold and 1.5% fee are all live in the contract now. Only the PKR on-ramp and Chainlink VRF are roadmap.
