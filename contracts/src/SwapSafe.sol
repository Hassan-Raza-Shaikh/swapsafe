// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title SwapSafe V2: escrow for buying and selling digital goods with strangers
/// @notice The buyer's money is locked here, not with the seller. There is no withdraw function for
///         deal money: it only leaves when the buyer accepts, the check window times out, or a random
///         3-juror panel decides a dispute.
///
///         V2 closes the grey areas:
///         - Seller deposit (10% of price, min 0.001 AVAX) is locked at listing. A seller who loses a
///           dispute loses it: it pays the jurors and the rest goes to the buyer.
///         - Buyer dispute fee (0.001 AVAX) is paid when disputing. Refunded if the buyer wins; if the
///           buyer loses it pays the jurors. Fake disputes cost money.
///         - Jurors stake 0.005 AVAX and are paid only when they vote with the majority.
///         - Account listings (kind = 1) have a 7-day hold: no early accept, so a seller who
///           recovers the account during the hold can still be disputed.
///         - 1.5% protocol fee on successful sales only (never on refunds).
contract SwapSafe is ReentrancyGuard {
    enum State { Listed, Paid, Shipped, Released, Disputed, Refunded, Cancelled }

    struct Deal {
        address seller;
        address buyer; // 0 until paid
        uint96 price; // wei
        uint40 inspectWindow; // seconds
        uint40 shippedAt;
        State state;
        string title;
        string termsURI; // JSON: description + condition checklist
        uint8 votesRefund;
        uint8 votesRelease;
    }

    struct Rep {
        uint32 completed;
        uint32 disputesWon;
        uint32 disputesLost;
    }

    uint256 public constant JUROR_STAKE = 0.005 ether;
    uint256 public constant BUYER_DISPUTE_FEE = 0.001 ether;
    uint256 public constant JUROR_REWARD = 0.001 ether; // paid by the losing side, split by majority jurors
    uint256 public constant SELLER_DEPOSIT_BPS = 1000; // 10%
    uint256 public constant MIN_SELLER_DEPOSIT = 0.001 ether;
    uint256 public constant PROTOCOL_FEE_BPS = 150; // 1.5%
    uint40 public constant ACCOUNT_HOLD = 7 days;
    uint8 public constant KIND_CODE = 0;
    uint8 public constant KIND_ACCOUNT = 1;

    address public immutable treasury;
    uint256 public protocolRevenue; // fees earned, withdrawable by treasury
    uint256 public totalProtocolRevenue; // lifetime, for the "business model" stat

    Deal[] private _deals;
    mapping(address => Rep) private _rep;
    mapping(uint256 => uint8) public kindOf;
    mapping(uint256 => uint256) public depositOf; // seller deposit locked for this deal

    address[] public jurorList;
    mapping(address => bool) public isJuror;
    mapping(address => uint256) public jurorStake;
    mapping(address => uint256) public activeCases;

    mapping(uint256 => address[3]) private _jurors;
    mapping(uint256 => mapping(address => uint8)) private _voteOf; // 0 none, 1 refund, 2 release

    /// @dev Wei owed to users (prices, deposits, dispute fees). Never touched by fees or juror pay.
    uint256 public lockedInDeals;
    uint256 public totalJurorStake;

    // ----- Events (frontend timeline is built from these) -----
    event DealCreated(uint256 indexed dealId, address indexed seller, uint96 price, string title);
    event DealCancelled(uint256 indexed dealId);
    event Paid(uint256 indexed dealId, address indexed buyer, uint96 amount);
    event Shipped(uint256 indexed dealId, string note);
    event Released(uint256 indexed dealId, address indexed seller, uint96 amount, bool byTimeout);
    event Disputed(uint256 indexed dealId, string reason, address[3] jurors);
    event Voted(uint256 indexed dealId, address indexed juror, bool refund);
    event Refunded(uint256 indexed dealId, address indexed buyer, uint96 amount);
    // V2
    event DepositLocked(uint256 indexed dealId, address indexed seller, uint256 amount, uint8 kind);
    event DepositReturned(uint256 indexed dealId, address indexed seller, uint256 amount);
    event DepositSlashed(uint256 indexed dealId, address indexed seller, uint256 toBuyer, uint256 toJurors);
    event DisputeFeePaid(uint256 indexed dealId, address indexed buyer, uint256 amount);
    event DisputeFeeRefunded(uint256 indexed dealId, address indexed buyer, uint256 amount);
    event DisputeFeeForfeited(uint256 indexed dealId, address indexed buyer, uint256 amount);
    event ProtocolFee(uint256 indexed dealId, uint256 amount);
    event JurorRegistered(address indexed juror, uint256 stake);
    event JurorLeft(address indexed juror, uint256 stake);
    event JurorPaid(uint256 indexed dealId, address indexed juror, uint256 amount);

    constructor() payable {
        treasury = msg.sender;
    }

    receive() external payable {}

    // ===================== Listing and escrow =====================

    /// @notice List a code-type item (gift card, game code, skin). Send sellerDeposit(price) as msg.value.
    function createDeal(string calldata title, string calldata termsURI, uint96 price, uint40 inspectWindow)
        external
        payable
        returns (uint256)
    {
        return _create(title, termsURI, price, inspectWindow, KIND_CODE);
    }

    /// @notice List with a kind. KIND_ACCOUNT forces a 7-day hold. Send sellerDeposit(price) as msg.value.
    function createDealKind(string calldata title, string calldata termsURI, uint96 price, uint40 inspectWindow, uint8 kind)
        external
        payable
        returns (uint256)
    {
        return _create(title, termsURI, price, inspectWindow, kind);
    }

    function cancel(uint256 dealId) external nonReentrant {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.seller, "Only seller");
        require(d.state == State.Listed, "Not listed");
        d.state = State.Cancelled;
        emit DealCancelled(dealId);
        _returnDeposit(dealId, d.seller);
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

    /// @param note For digital goods: "sealed:0x<keccak256(code)>" so the jury can check the code later.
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
        require(kindOf[dealId] != KIND_ACCOUNT, "Account hold: 7 days");
        _rep[d.seller].completed++;
        _release(dealId, d, false);
    }

    function claimAfterTimeout(uint256 dealId) external nonReentrant {
        Deal storage d = _deal(dealId);
        require(d.state == State.Shipped, "Not shipped");
        require(block.timestamp > uint256(d.shippedAt) + d.inspectWindow, "Inspection window open");
        _rep[d.seller].completed++;
        _release(dealId, d, true);
    }

    /// @notice Buyer disputes inside the window. Send BUYER_DISPUTE_FEE as msg.value (refunded if you win).
    function dispute(uint256 dealId, string calldata reason) external payable {
        Deal storage d = _deal(dealId);
        require(msg.sender == d.buyer, "Only buyer");
        require(d.state == State.Shipped, "Not shipped");
        require(block.timestamp <= uint256(d.shippedAt) + d.inspectWindow, "Inspection window closed");
        require(msg.value == BUYER_DISPUTE_FEE, "Dispute fee is 0.001 AVAX");

        address[3] memory picked = _pickJurors(dealId, d.buyer, d.seller);
        _jurors[dealId] = picked;
        for (uint256 i; i < 3; i++) activeCases[picked[i]]++;
        lockedInDeals += msg.value;
        d.state = State.Disputed;
        emit DisputeFeePaid(dealId, msg.sender, msg.value);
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

    /// @notice Take your stake back. Not allowed while you sit on an open case.
    function leaveJury() external nonReentrant {
        require(isJuror[msg.sender], "Not a juror");
        require(activeCases[msg.sender] == 0, "Open case");
        uint256 stake = jurorStake[msg.sender];
        isJuror[msg.sender] = false;
        jurorStake[msg.sender] = 0;
        totalJurorStake -= stake;
        uint256 n = jurorList.length;
        for (uint256 i; i < n; i++) {
            if (jurorList[i] == msg.sender) {
                jurorList[i] = jurorList[n - 1];
                jurorList.pop();
                break;
            }
        }
        emit JurorLeft(msg.sender, stake);
        _send(msg.sender, stake);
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
            _closeCase(js);
            _resolveRefund(dealId, d, js);
        } else if (d.votesRelease >= 2) {
            _closeCase(js);
            _rep[d.seller].disputesWon++;
            _rep[d.buyer].disputesLost++;
            // Buyer lost: dispute fee pays the majority jurors
            lockedInDeals -= BUYER_DISPUTE_FEE;
            emit DisputeFeeForfeited(dealId, d.buyer, BUYER_DISPUTE_FEE);
            uint256 leftover = _payJurors(dealId, js, 2, BUYER_DISPUTE_FEE);
            if (leftover > 0) _addRevenue(dealId, leftover);
            _release(dealId, d, false);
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

    function sellerDeposit(uint256 price) public pure returns (uint256) {
        uint256 dep = (price * SELLER_DEPOSIT_BPS) / 10_000;
        return dep < MIN_SELLER_DEPOSIT ? MIN_SELLER_DEPOSIT : dep;
    }

    function protocolFee(uint256 price) public pure returns (uint256) {
        return (price * PROTOCOL_FEE_BPS) / 10_000;
    }

    /// @notice Unix time after which the money can be released by timeout (0 if not shipped yet).
    function releaseAt(uint256 dealId) external view returns (uint256) {
        Deal storage d = _deal(dealId);
        if (d.shippedAt == 0) return 0;
        return uint256(d.shippedAt) + d.inspectWindow + 1;
    }

    // ===================== Treasury =====================

    function withdrawFees() external nonReentrant {
        require(msg.sender == treasury, "Only treasury");
        uint256 amt = protocolRevenue;
        protocolRevenue = 0;
        _send(treasury, amt);
    }

    // ===================== Internal =====================

    function _deal(uint256 dealId) internal view returns (Deal storage) {
        require(dealId < _deals.length, "No such deal");
        return _deals[dealId];
    }

    function _create(string calldata title, string calldata termsURI, uint96 price, uint40 inspectWindow, uint8 kind)
        internal
        returns (uint256 dealId)
    {
        require(price > 0, "Price must be > 0");
        require(inspectWindow > 0, "Window must be > 0");
        require(bytes(title).length > 0, "Title required");
        require(kind <= KIND_ACCOUNT, "Bad kind");
        uint256 dep = sellerDeposit(price);
        require(msg.value == dep, "Seller deposit required");
        if (kind == KIND_ACCOUNT && inspectWindow < ACCOUNT_HOLD) inspectWindow = ACCOUNT_HOLD;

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
        kindOf[dealId] = kind;
        depositOf[dealId] = dep;
        lockedInDeals += dep;
        emit DealCreated(dealId, msg.sender, price, title);
        emit DepositLocked(dealId, msg.sender, dep, kind);
    }

    /// @dev Pays the seller price minus 1.5%, and returns their deposit.
    function _release(uint256 dealId, Deal storage d, bool byTimeout) internal {
        d.state = State.Released;
        uint96 price = d.price;
        lockedInDeals -= price;
        uint256 fee = protocolFee(price);
        uint96 net = uint96(price - fee);
        _addRevenue(dealId, fee);
        emit Released(dealId, d.seller, net, byTimeout);
        _send(d.seller, net);
        _returnDeposit(dealId, d.seller);
    }

    /// @dev Seller lost: buyer gets price + dispute fee back; seller deposit pays the jurors, rest to buyer.
    function _resolveRefund(uint256 dealId, Deal storage d, address[3] memory js) internal {
        d.state = State.Refunded;
        uint96 price = d.price;
        uint256 dep = depositOf[dealId];
        depositOf[dealId] = 0;
        lockedInDeals -= uint256(price) + BUYER_DISPUTE_FEE + dep;
        _rep[d.buyer].disputesWon++;
        _rep[d.seller].disputesLost++;

        uint256 jurorPart = dep < JUROR_REWARD ? dep : JUROR_REWARD;
        uint256 leftover = _payJurors(dealId, js, 1, jurorPart);
        uint256 toBuyer = dep - jurorPart + leftover;
        emit DepositSlashed(dealId, d.seller, toBuyer, jurorPart - leftover);
        emit DisputeFeeRefunded(dealId, d.buyer, BUYER_DISPUTE_FEE);
        emit Refunded(dealId, d.buyer, price);
        _send(d.buyer, uint256(price) + BUYER_DISPUTE_FEE + toBuyer);
    }

    function _returnDeposit(uint256 dealId, address seller) internal {
        uint256 dep = depositOf[dealId];
        if (dep == 0) return;
        depositOf[dealId] = 0;
        lockedInDeals -= dep;
        emit DepositReturned(dealId, seller, dep);
        _send(seller, dep);
    }

    function _addRevenue(uint256 dealId, uint256 amt) internal {
        if (amt == 0) return;
        protocolRevenue += amt;
        totalProtocolRevenue += amt;
        emit ProtocolFee(dealId, amt);
    }

    function _closeCase(address[3] memory js) internal {
        for (uint256 i; i < 3; i++) {
            if (activeCases[js[i]] > 0) activeCases[js[i]]--;
        }
    }

    /// @dev Majority jurors split `pot`. Returns what could not be paid (a juror that rejects ETH).
    function _payJurors(uint256 dealId, address[3] memory js, uint8 side, uint256 pot) internal returns (uint256 unpaid) {
        address[3] memory winners;
        uint256 n;
        for (uint256 i; i < 3; i++) {
            if (_voteOf[dealId][js[i]] == side) winners[n++] = js[i];
        }
        if (n == 0 || pot == 0) return pot;
        uint256 each = pot / n;
        unpaid = pot - each * n;
        for (uint256 i; i < n; i++) {
            (bool ok,) = winners[i].call{value: each, gas: 30_000}("");
            if (ok) emit JurorPaid(dealId, winners[i], each);
            else unpaid += each;
        }
    }

    function _send(address to, uint256 amount) internal {
        if (amount == 0) return;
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
        for (uint256 k; k < n && found < 3; k++) {
            address j = jurorList[(start + k) % n];
            if (j == buyer || j == seller) continue;
            picked[found++] = j;
        }
    }
}
