# scene id -> list of (spoken, caption)
S = {
"hook": [
 ("Every gift card and game account deal on Discord is a trust fall.", None),
 ("You pay a stranger. They send a code. If it's dead, it's your word against theirs.", None),
 ("SwapSafe removes the trust.", None)],
"intro": [
 ("SwapSafe is an escrow link for digital goods, built on Avalanche.", None),
 ("Gift cards, game accounts, skins and subscriptions.", None),
 ("Here's a real deal, running live on the Fuji testnet.", None)],
"scam": [
 ("One click gives you a test wallet with free avax. No extension, no setup.", "One click gives you a test wallet with free AVAX. No extension, no setup."),
 ("Before anyone pays, every listing gets a scam check.", None),
 ("A lifetime Netflix account for four hundred and ninety nine rupees? Flagged, with the reasons spelled out.", "A lifetime Netflix account for Rs 499? Flagged, with the reasons spelled out.")],
"pay": [
 ("This Steam gift card looks fine, so we pay.", None),
 ("The money doesn't go to the seller. It's locked in the SwapSafe contract.", None)],
"seal": [
 ("The seller delivers the code.", None),
 ("In the same transaction, its fingerprint, a ketchak hash, is sealed on-chain with a timestamp.", "In the same transaction, its fingerprint, a keccak256 hash, is sealed on-chain with a timestamp."),
 ("Here it is on the explorer. From this moment, nobody can change their story.", None)],
"cheat": [
 ("Can the seller just grab the money? He tries.", None),
 ("The contract rejects it, and the failed attempt stays on the chain for anyone to see.", None)],
"prove": [
 ("The buyer opens the code. It matches the seal, so it's exactly what was sent.", None),
 ("But Steam says it was redeemed two hours before the seal. It was dead on delivery.", None),
 ("So the buyer disputes, with that proof attached.", None)],
"jury": [
 ("Three jurors, picked at random from a staked pool, see the same evidence.", None),
 ("Two vote refund, and the contract pays the buyer back by itself.", None),
 ("The seller's deposit is slashed, and jurors who voted with the majority get paid.", None)],
"recap": [
 ("Every step you just saw is a real Avalanche transaction. No company held the money at any point.", None)],
"whatif": [
 ("But what if the buyer lies, and says a working code was dead?", None),
 ("The timestamps cut both ways. Redeemed after the seal means the buyer used it, and the seller gets paid.", None),
 ("Opening a dispute costs a small fee, refunded only if you win, so lying costs money.", None),
 ("Sellers lock a ten percent deposit when they list.", "Sellers lock a 10% deposit when they list."),
 ("And game accounts are held for seven days, because accounts can be taken back.", "And game accounts are held for 7 days, because accounts can be taken back.")],
"avax": [
 ("Why Avalanche? One deal is four to six transactions.", None),
 ("On Avalanche they confirm in under two seconds and cost a fraction of a cent.", None),
 ("So escrow on a five thousand rupee gift card actually makes sense.", "So escrow on a Rs 5,000 gift card actually makes sense.")],
"close": [
 ("SwapSafe earns one and a half percent on every completed deal.", "SwapSafe earns 1.5% on every completed deal."),
 ("It works as a link in any chat, nobody holds the money, and nobody can lie about delivery.", None),
 ("SwapSafe. Buy codes from strangers, without the trust fall.", None)],
}
ORDER = ["hook","intro","scam","pay","seal","cheat","prove","jury","recap","whatif","avax","close"]
