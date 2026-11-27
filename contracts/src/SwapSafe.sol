// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title SwapSafe: escrow for buying and selling with strangers
/// @notice The buyer's money is locked here, not with the seller. There is no withdraw function:
///         funds only leave when the buyer accepts, the inspection window times out, or a random
///         3-juror panel decides a dispute.
contract SwapSafe is ReentrancyGuard {
    enum State { Listed, Paid, Shipped, Released, Disputed, Refunded, Cancelled }

    struct Deal {
        address seller;
        address buyer; // 0 until paid
        uint96 price; // wei
        uint40 inspectWindow; // seconds (demo 60, real 172800)
        uint40 shippedAt;
        State state;
        string title;
        string termsURI; // JSON or text: description + condition checklist
        uint8 votesRefund;
        uint8 votesRelease;
    }

    struct Rep {
        uint32 completed;
        uint32 disputesWon;
        uint32 disputesLost;
    }

    uint256 public constant JUROR_STAKE = 0.01 ether;
    uint256 public constant DISPUTE_FEE = 0.002 ether; // split between the winning-side jurors

    Deal[] private _deals;
    mapping(address => Rep) private _rep;

    address[] public jurorList;
    mapping(address => bool) public isJuror;
    mapping(address => uint256) public jurorStake;

    mapping(uint256 => address[3]) private _jurors;
    mapping(uint256 => mapping(address => uint8)) private _voteOf; // 0 none, 1 refund, 2 release

    // ----- Events (frontend timeline is built from these) -----
    event DealCreated(uint256 indexed dealId, address indexed seller, uint96 price, string title);
    event DealCancelled(uint256 indexed dealId);
    event Paid(uint256 indexed dealId, address indexed buyer, uint96 amount);
    event Shipped(uint256 indexed dealId, string note);
    event Released(uint256 indexed dealId, address indexed seller, uint96 amount, bool byTimeout);
    event Disputed(uint256 indexed dealId, string reason, address[3] jurors);
    event Voted(uint256 indexed dealId, address indexed juror, bool refund);
    event Refunded(uint256 indexed dealId, address indexed buyer, uint96 amount);
    // Extra (not in frozen interface, additive only)
    event JurorRegistered(address indexed juror, uint256 stake);
    event JurorPaid(uint256 indexed dealId, address indexed juror, uint256 amount);
    event FeePoolFunded(address indexed from, uint256 amount);

    /// @dev Total wei owed to buyers/sellers of open deals. Everything above it (minus juror stakes) is the fee pool.
    uint256 public lockedInDeals;
    uint256 public totalJurorStake;

    constructor() payable {
        if (msg.value > 0) emit FeePoolFunded(msg.sender, msg.value);
    }

    receive() external payable {
        emit FeePoolFunded(msg.sender, msg.value);
    }

    // ===================== Listing and escrow =====================

    function createDeal(string calldata title, string calldata termsURI, uint96 price, uint40 inspectWindow)
        external
        returns (uint256 dealId)
    {
        require(price > 0, "Price must be > 0");
        require(inspectWindow > 0, "Window must be > 0");
        require(bytes(title).length > 0, "Title required");
        dealId = _deals.length;
        _deals.push(
            Deal({
                seller: msg.sender,
                buyer: address(0),
                price: price,
                inspectWindow: inspectWindow,
                shippedAt: 0,
                state: State.Listed,
                title: title,
                termsURI: termsURI,
                votesRefund: 0,
                votesRelease: 0
            })
        );
        emit DealCreated(dealId, msg.sender, price, title);
    }

    function cancel(uint256 dealId) external {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.seller, "Only seller");
        require(d.state == State.Listed, "Not listed");
        d.state = State.Cancelled;
        emit DealCancelled(dealId);
    }

    function pay(uint256 dealId) external payable {
        Deal storage d = _deal(dealId);
        require(d.state == State.Listed, "Not for sale");
        require(msg.sender != d.seller, "Seller can't buy");
        require(msg.value == d.price, "Wrong amount");
        d.buyer = msg.sender;
        d.state = State.Paid;
        lockedInDeals += msg.value;
        emit Paid(dealId, msg.sender, d.price);
    }

    function markShipped(uint256 dealId, string calldata note) external {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.seller, "Only seller");
        require(d.state == State.Paid, "Not paid");
        d.state = State.Shipped;
        d.shippedAt = uint40(block.timestamp);
        emit Shipped(dealId, note);
    }

    function accept(uint256 dealId) external nonReentrant {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.buyer, "Only buyer");
        require(d.state == State.Shipped, "Not shipped");
        _release(dealId, d, false);
    }

    function claimAfterTimeout(uint256 dealId) external nonReentrant {
        Deal storage d = _deal(dealId);
        require(d.state == State.Shipped, "Not shipped");
        require(block.timestamp > uint256(d.shippedAt) + d.inspectWindow, "Inspection window open");
        _release(dealId, d, true);
    }

    function dispute(uint256 dealId, string calldata reason) external {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.buyer, "Only buyer");
        require(d.state == State.Shipped, "Not shipped");
        require(block.timestamp <= uint256(d.shippedAt) + d.inspectWindow, "Inspection window closed");

        address[3] memory picked = _pickJurors(dealId, d.buyer, d.seller);
        _jurors[dealId] = picked;
        d.state = State.Disputed;
        emit Disputed(dealId, reason, picked);
    }

    // ===================== Jury =====================

    function registerJuror() external payable {
        require(!isJuror[msg.sender], "Already a juror");
        require(msg.value >= JUROR_STAKE, "Stake too low");
        isJuror[msg.sender] = true;
        jurorStake[msg.sender] = msg.value;
        totalJurorStake += msg.value;
        jurorList.push(msg.sender);
        emit JurorRegistered(msg.sender, msg.value);
    }

    function jurorsOf(uint256 dealId) external view returns (address[3] memory) {
        return _jurors[dealId];
    }

    function jurorCount() external view returns (uint256) {
        return jurorList.length;
    }

    /// @notice 0 = not voted, 1 = voted refund, 2 = voted release
    function voteOf(uint256 dealId, address juror) external view returns (uint8) {
        return _voteOf[dealId][juror];
    }

    function vote(uint256 dealId, bool refund) external nonReentrant {
        Deal storage d = _deal(dealId);
        address[3] memory js = _jurors[dealId];
        require(msg.sender == js[0] || msg.sender == js[1] || msg.sender == js[2], "Not a juror");
        require(_voteOf[dealId][msg.sender] == 0, "Already voted");
        require(d.state == State.Disputed, "Not disputed");

        _voteOf[dealId][msg.sender] = refund ? 1 : 2;
        if (refund) d.votesRefund++;
        else d.votesRelease++;
        emit Voted(dealId, msg.sender, refund);

        if (d.votesRefund >= 2) {
            _resolveRefund(dealId, d);
            _payJurors(dealId, js, 1);
        } else if (d.votesRelease >= 2) {
            _rep[d.seller].disputesWon++;
            _rep[d.buyer].disputesLost++;
            _release(dealId, d, false);
            _payJurors(dealId, js, 2);
        }
    }

    // ===================== Views =====================

    function getDeal(uint256 dealId) external view returns (Deal memory) {
        require(dealId < _deals.length, "No such deal");
        return _deals[dealId];
    }

    function dealCount() external view returns (uint256) {
        return _deals.length;
    }

    function reputation(address who) external view returns (Rep memory) {
        return _rep[who];
    }

    function feePool() public view returns (uint256) {
        uint256 reserved = lockedInDeals + totalJurorStake;
        uint256 bal = address(this).balance;
        return bal > reserved ? bal - reserved : 0;
    }

    // ===================== Internal =====================

    function _deal(uint256 dealId) internal view returns (Deal storage) {
        require(dealId < _deals.length, "No such deal");
        return _deals[dealId];
    }

    function _release(uint256 dealId, Deal storage d, bool byTimeout) internal {
        bool fromDispute = d.state == State.Disputed;
        d.state = State.Released;
        uint96 amount = d.price;
        lockedInDeals -= amount;
        if (!fromDispute) _rep[d.seller].completed++;
        _send(d.seller, amount);
        emit Released(dealId, d.seller, amount, byTimeout);
    }

    function _resolveRefund(uint256 dealId, Deal storage d) internal {
        d.state = State.Refunded;
        uint96 amount = d.price;
        lockedInDeals -= amount;
        _rep[d.buyer].disputesWon++;
        _rep[d.seller].disputesLost++;
        _send(d.buyer, amount);
        emit Refunded(dealId, d.buyer, amount);
    }

    /// @dev Winning-side jurors split DISPUTE_FEE from the fee pool. Never blocks resolution.
    function _payJurors(uint256 dealId, address[3] memory js, uint8 side) internal {
        address[3] memory winners;
        uint256 n;
        for (uint256 i; i < 3; i++) {
            if (_voteOf[dealId][js[i]] == side) winners[n++] = js[i];
        }
        if (n == 0 || feePool() < DISPUTE_FEE) return;
        uint256 each = DISPUTE_FEE / n;
        for (uint256 i; i < n; i++) {
            (bool ok,) = winners[i].call{value: each, gas: 30_000}("");
            if (ok) emit JurorPaid(dealId, winners[i], each);
        }
    }

    function _send(address to, uint256 amount) internal {
        (bool ok,) = to.call{value: amount}("");
        require(ok, "Transfer failed");
    }

    /// @dev Pseudo-random pick for the hackathon. Roadmap: Chainlink VRF.
    function _pickJurors(uint256 dealId, address buyer, address seller) internal view returns (address[3] memory picked) {
        uint256 n = jurorList.length;
        uint256 eligible;
        for (uint256 i; i < n; i++) {
            address j = jurorList[i];
            if (j != buyer && j != seller) eligible++;
        }
        require(eligible >= 3, "Not enough jurors");

        bytes32 seed = keccak256(abi.encodePacked(blockhash(block.number - 1), dealId));
        uint256 start = uint256(seed) % n;
        uint256 found;
        // Walk the list from a random start, skipping buyer/seller. Deterministic, always terminates.
        for (uint256 k; k < n && found < 3; k++) {
            address j = jurorList[(start + k) % n];
            if (j == buyer || j == seller) continue;
            picked[found++] = j;
        }
    }
}
