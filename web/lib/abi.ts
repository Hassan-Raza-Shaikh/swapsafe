import { parseAbi } from "viem";

// Mirrors the FROZEN interface in BUILD_SPEC.md. If the contracts thread
// publishes shared/abi/SwapSafe.json, config.ts prefers that file.
export const swapSafeAbi = parseAbi([
  "struct Deal { address seller; address buyer; uint96 price; uint40 inspectWindow; uint40 shippedAt; uint8 state; string title; string termsURI; uint8 votesRefund; uint8 votesRelease; }",
  "struct Rep { uint32 completed; uint32 disputesWon; uint32 disputesLost; }",
  "function createDeal(string title, string termsURI, uint96 price, uint40 inspectWindow) returns (uint256)",
  "function cancel(uint256 dealId)",
  "function pay(uint256 dealId) payable",
  "function markShipped(uint256 dealId, string note)",
  "function accept(uint256 dealId)",
  "function claimAfterTimeout(uint256 dealId)",
  "function dispute(uint256 dealId, string reason)",
  "function registerJuror() payable",
  "function jurorsOf(uint256 dealId) view returns (address[3])",
  "function vote(uint256 dealId, bool refund)",
  "function getDeal(uint256 dealId) view returns (Deal)",
  "function dealCount() view returns (uint256)",
  "function reputation(address who) view returns (Rep)",
  "function voteOf(uint256 dealId, address juror) view returns (uint8)",
  "function jurorCount() view returns (uint256)",
  "event DealCreated(uint256 indexed dealId, address indexed seller, uint96 price, string title)",
  "event DealCancelled(uint256 indexed dealId)",
  "event Paid(uint256 indexed dealId, address indexed buyer, uint96 amount)",
  "event Shipped(uint256 indexed dealId, string note)",
  "event Released(uint256 indexed dealId, address indexed seller, uint96 amount, bool byTimeout)",
  "event Disputed(uint256 indexed dealId, string reason, address[3] jurors)",
  "event Voted(uint256 indexed dealId, address indexed juror, bool refund)",
  "event Refunded(uint256 indexed dealId, address indexed buyer, uint96 amount)",
  "error Error(string)",
]);

export const faucetAbi = parseAbi(["function drip()", "function dripTo(address to)", "function canDrip(address who) view returns (bool)"]);
