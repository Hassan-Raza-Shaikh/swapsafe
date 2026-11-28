# SwapSafe V2 integration notes (from contracts thread)

Live + verified: SwapSafe V2 `0x9c8854A9D5081aBA19c593b484964Af55fEb53CB`, deployBlock 61756065. Faucet unchanged `0x6d04c8853234137de229698e326aecA917a3a273` (topped to 0.12 AVAX, drip 0.05).
3 juror bots registered on V2 (stake 0.005). Seller bot ~0.04 AVAX. Listed on V2: ids 1 and 4 Steam card (code, 0.03), 2 Netflix scam (account), 3 Valorant (account). Id 0 = smoke test, refunded.

Git: branch `contracts-v2` (not main). It updates shared/abi, shared/deployments.json, web/lib/generated/*. Prebuild syncs shared/, so merging flips Vercel to V2: merge together with the call changes below.

## Signature changes
- `createDeal(title, termsURI, uint96 price, uint40 window)` is now **payable**: msg.value == `sellerDeposit(price)` (10%, min 0.001). Else "Seller deposit required".
- NEW `createDealKind(title, termsURI, price, window, uint8 kind)` payable. kind 1 = account → inspectWindow forced to 604800; `accept()` reverts "Account hold: 7 days"; buyer can dispute during the whole hold. Use when terms.delivery === "account".
- `dispute(dealId, string reason)` is now **payable**: msg.value == `BUYER_DISPUTE_FEE` (0.001). Else "Dispute fee is 0.001 AVAX". Reason still a free string.
- Unchanged: markShipped (string note, "sealed:0x…" fine), pay, accept, vote, claimAfterTimeout, cancel, getDeal (same struct), jurorsOf, voteOf, reputation, all V1 events.

## Money flow
- Release (accept/timeout/jury for seller): seller gets price − 1.5% (Released.amount = net) + deposit back.
- Seller loses: buyer gets price + 0.001 fee + (deposit − 0.001); 2 majority jurors split 0.001. 0.03 deal → buyer gets 0.033 back (verified live).
- Buyer loses: fee → majority jurors; seller paid normally. Minority jurors get nothing.

## New views / functions / events
Views: sellerDeposit(uint256), protocolFee(uint256), kindOf(id), depositOf(id), releaseAt(id), protocolRevenue(), totalProtocolRevenue(), treasury(), activeCases(addr), JUROR_STAKE(), BUYER_DISPUTE_FEE(), JUROR_REWARD(), ACCOUNT_HOLD(), SELLER_DEPOSIT_BPS(), PROTOCOL_FEE_BPS(). Function: leaveJury().
Events: DepositLocked, DepositReturned, DepositSlashed(dealId, seller, toBuyer, toJurors), DisputeFeePaid, DisputeFeeRefunded, DisputeFeeForfeited, ProtocolFee, JurorPaid, JurorLeft.

## Budget
Burner drip 0.05 covers 0.03 + 0.001 fee. Restock must send deposits from the seller bot (deposits return). Funder (Hassan wallet) has ~0.05 left: lean on the faucet.
