// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SwapSafe} from "../src/SwapSafe.sol";
import {Faucet} from "../src/Faucet.sol";

contract SwapSafeTest is Test {
    SwapSafe s;
    Faucet f;

    address treasury = makeAddr("treasury");
    address seller = makeAddr("seller");
    address buyer = makeAddr("buyer");
    address stranger = makeAddr("stranger");
    address[4] jurors;

    uint96 constant PRICE = 0.03 ether;
    uint40 constant WINDOW = 120;
    uint256 constant FEE = 0.001 ether; // buyer dispute fee
    uint256 constant STAKE = 0.005 ether;

    function setUp() public {
        vm.prank(treasury);
        s = new SwapSafe();
        f = new Faucet{value: 2 ether}(0.5 ether);
        vm.deal(seller, 1 ether);
        vm.deal(buyer, 1 ether);
        vm.deal(stranger, 1 ether);
        for (uint256 i; i < 4; i++) {
            jurors[i] = makeAddr(string.concat("juror", vm.toString(i)));
            vm.deal(jurors[i], 1 ether);
            vm.prank(jurors[i]);
            s.registerJuror{value: STAKE}();
        }
    }

    function dep() internal view returns (uint256) {
        return s.sellerDeposit(PRICE);
    }

    function _listed() internal returns (uint256 id) {
        uint256 d = s.sellerDeposit(PRICE);
        vm.prank(seller);
        id = s.createDeal{value: d}("Steam gift card Rs 5,000", '{"description":"ok"}', PRICE, WINDOW);
    }

    function _listedAccount() internal returns (uint256 id) {
        uint256 d = s.sellerDeposit(PRICE);
        vm.prank(seller);
        id = s.createDealKind{value: d}("Valorant account", "{}", PRICE, WINDOW, 1);
    }

    function _ship(uint256 id) internal {
        vm.prank(buyer);
        s.pay{value: PRICE}(id);
        vm.prank(seller);
        s.markShipped(id, "sealed:0x1234");
    }

    function _shipped() internal returns (uint256 id) {
        id = _listed();
        _ship(id);
    }

    function _disputed() internal returns (uint256 id, address[3] memory js) {
        id = _shipped();
        vm.prank(buyer);
        s.dispute{value: FEE}(id, unicode"code «ABCD-1234» says already redeemed");
        js = s.jurorsOf(id);
    }

    function _solvent() internal view {
        assertGe(address(s).balance, s.lockedInDeals() + s.totalJurorStake() + s.protocolRevenue());
    }

    // ---------- listing + deposit ----------

    function test_DepositMath() public view {
        assertEq(s.sellerDeposit(0.03 ether), 0.003 ether); // 10%
        assertEq(s.sellerDeposit(0.005 ether), 0.001 ether); // floor
        assertEq(s.protocolFee(1 ether), 0.015 ether); // 1.5%
    }

    function test_DepositRequired() public {
        vm.prank(seller);
        vm.expectRevert("Seller deposit required");
        s.createDeal("x", "", PRICE, WINDOW);
        uint256 d = dep();
        vm.prank(seller);
        vm.expectRevert("Bad kind");
        s.createDealKind{value: d}("x", "", PRICE, WINDOW, 2);
    }

    function test_CancelReturnsDeposit() public {
        uint256 id = _listed();
        uint256 before = seller.balance;
        vm.prank(buyer);
        vm.expectRevert("Only seller");
        s.cancel(id);
        vm.prank(seller);
        s.cancel(id);
        assertEq(seller.balance, before + dep());
        vm.prank(buyer);
        vm.expectRevert("Not for sale");
        s.pay{value: PRICE}(id);
        assertEq(s.lockedInDeals(), 0);
    }

    // ---------- happy path ----------

    function test_HappyPath_AcceptPaysNetAndDeposit() public {
        uint256 id = _shipped();
        uint256 before = seller.balance;
        vm.prank(buyer);
        s.accept(id);
        uint256 fee = s.protocolFee(PRICE);
        assertEq(seller.balance, before + PRICE - fee + dep());
        assertEq(s.protocolRevenue(), fee);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Released));
        assertEq(s.reputation(seller).completed, 1);
        assertEq(s.lockedInDeals(), 0);
        _solvent();

        vm.prank(stranger);
        vm.expectRevert("Only treasury");
        s.withdrawFees();
        vm.prank(treasury);
        s.withdrawFees();
        assertEq(treasury.balance, fee);
    }

    function test_Timeout() public {
        uint256 id = _shipped();
        vm.expectRevert("Inspection window open");
        s.claimAfterTimeout(id);
        assertEq(s.releaseAt(id), block.timestamp + WINDOW + 1);
        vm.warp(block.timestamp + WINDOW + 1);
        uint256 before = seller.balance;
        vm.prank(stranger);
        s.claimAfterTimeout(id);
        assertEq(seller.balance, before + PRICE - s.protocolFee(PRICE) + dep());
        assertEq(s.reputation(seller).completed, 1);
    }

    // ---------- account hold ----------

    function test_AccountHold7Days() public {
        uint256 id = _listedAccount();
        assertEq(s.getDeal(id).inspectWindow, 7 days);
        assertEq(s.kindOf(id), 1);
        _ship(id);
        vm.prank(buyer);
        vm.expectRevert("Account hold: 7 days");
        s.accept(id);
        vm.warp(block.timestamp + 6 days);
        vm.expectRevert("Inspection window open");
        s.claimAfterTimeout(id);
        // seller "recovers" the account on day 6: buyer can still dispute
        vm.prank(buyer);
        s.dispute{value: FEE}(id, "seller took the account back");
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Disputed));
    }

    function test_AccountReleasesAfterHold() public {
        uint256 id = _listedAccount();
        _ship(id);
        vm.warp(block.timestamp + 7 days + 1);
        s.claimAfterTimeout(id);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Released));
    }

    // ---------- revert messages the demo shows ----------

    function test_SellerCannotTakeMoneyEarly() public {
        uint256 id = _shipped();
        vm.prank(seller);
        vm.expectRevert("Only buyer");
        s.accept(id);
    }

    function test_WrongAmount() public {
        uint256 id = _listed();
        vm.prank(buyer);
        vm.expectRevert("Wrong amount");
        s.pay{value: PRICE - 1}(id);
    }

    function test_SellerCantBuy() public {
        uint256 id = _listed();
        vm.prank(seller);
        vm.expectRevert("Seller can't buy");
        s.pay{value: PRICE}(id);
    }

    function test_DisputeNeedsFee() public {
        uint256 id = _shipped();
        vm.prank(buyer);
        vm.expectRevert("Dispute fee is 0.001 AVAX");
        s.dispute(id, "brick");
    }

    function test_NotAJuror_AlreadyVoted() public {
        (uint256 id, address[3] memory js) = _disputed();
        vm.prank(stranger);
        vm.expectRevert("Not a juror");
        s.vote(id, true);
        vm.prank(js[0]);
        s.vote(id, true);
        vm.prank(js[0]);
        vm.expectRevert("Already voted");
        s.vote(id, true);
    }

    function test_DisputeAfterWindowFails() public {
        uint256 id = _shipped();
        vm.warp(block.timestamp + WINDOW + 1);
        vm.prank(buyer);
        vm.expectRevert("Inspection window closed");
        s.dispute{value: FEE}(id, "late");
    }

    // ---------- dispute paths ----------

    function test_SellerLies_LosesDeposit_BuyerMadeWhole() public {
        (uint256 id, address[3] memory js) = _disputed();
        assertTrue(js[0] != js[1] && js[1] != js[2] && js[0] != js[2]);
        uint256 b = buyer.balance;
        uint256 sb = seller.balance;
        uint256 j0 = js[0].balance;
        uint256 j1 = js[1].balance;
        vm.prank(js[0]);
        s.vote(id, true);
        vm.prank(js[1]);
        s.vote(id, false); // minority
        vm.prank(js[2]);
        s.vote(id, true);
        // buyer: price + dispute fee + (deposit - juror reward)
        assertEq(buyer.balance, b + PRICE + FEE + dep() - s.JUROR_REWARD());
        assertEq(seller.balance, sb); // deposit gone
        assertEq(js[0].balance, j0 + s.JUROR_REWARD() / 2); // majority paid
        assertEq(js[1].balance, j1); // minority paid nothing
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Refunded));
        assertEq(s.reputation(buyer).disputesWon, 1);
        assertEq(s.reputation(seller).disputesLost, 1);
        assertEq(s.protocolRevenue(), 0); // no fee on refunds
        assertEq(s.lockedInDeals(), 0);
        _solvent();
        vm.prank(js[1]);
        vm.expectRevert("Already voted");
        s.vote(id, true);
    }

    function test_BuyerLies_LosesFee_SellerPaid() public {
        (uint256 id, address[3] memory js) = _disputed();
        uint256 b = buyer.balance;
        uint256 sb = seller.balance;
        uint256 j0 = js[0].balance;
        vm.prank(js[0]);
        s.vote(id, false);
        vm.prank(js[1]);
        s.vote(id, false);
        assertEq(buyer.balance, b); // fee forfeited
        assertEq(seller.balance, sb + PRICE - s.protocolFee(PRICE) + dep());
        assertEq(js[0].balance, j0 + FEE / 2);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Released));
        assertEq(s.reputation(seller).disputesWon, 1);
        assertEq(s.reputation(seller).completed, 0);
        assertEq(s.reputation(buyer).disputesLost, 1);
        assertEq(s.lockedInDeals(), 0);
        _solvent();
        vm.prank(js[2]);
        vm.expectRevert("Not disputed");
        s.vote(id, true);
    }

    function test_JurorsSkipBuyerAndSeller() public {
        vm.prank(buyer);
        s.registerJuror{value: STAKE}();
        vm.prank(seller);
        s.registerJuror{value: STAKE}();
        for (uint256 r; r < 5; r++) {
            vm.roll(block.number + 7);
            (, address[3] memory js) = _disputed();
            for (uint256 i; i < 3; i++) {
                assertTrue(js[i] != buyer && js[i] != seller && js[i] != address(0));
            }
        }
    }

    function test_NotEnoughJurors() public {
        SwapSafe s2 = new SwapSafe();
        uint256 d = s2.sellerDeposit(PRICE);
        vm.prank(seller);
        uint256 id = s2.createDeal{value: d}("x", "", PRICE, WINDOW);
        vm.prank(buyer);
        s2.pay{value: PRICE}(id);
        vm.prank(seller);
        s2.markShipped(id, "");
        vm.prank(buyer);
        vm.expectRevert("Not enough jurors");
        s2.dispute{value: FEE}(id, "brick");
    }

    function test_JurorStakeRules() public {
        vm.prank(stranger);
        vm.expectRevert("Stake too low");
        s.registerJuror{value: 0.001 ether}();
        vm.prank(jurors[0]);
        vm.expectRevert("Already a juror");
        s.registerJuror{value: STAKE}();
    }

    function test_LeaveJuryOnlyWithoutOpenCase() public {
        (uint256 id, address[3] memory js) = _disputed();
        vm.prank(js[0]);
        vm.expectRevert("Open case");
        s.leaveJury();
        vm.prank(js[0]);
        s.vote(id, true);
        vm.prank(js[1]);
        s.vote(id, true);
        uint256 b = js[0].balance;
        vm.prank(js[0]);
        s.leaveJury();
        assertEq(js[0].balance, b + STAKE);
        assertEq(s.jurorCount(), 3);
        assertFalse(s.isJuror(js[0]));
        _solvent();
    }

    // ---------- faucet ----------

    function test_Faucet() public {
        address burner = makeAddr("burner");
        f.dripTo(burner);
        assertEq(burner.balance, 0.5 ether);
        vm.expectRevert("Come back in an hour");
        f.dripTo(burner);
        vm.warp(block.timestamp + 1 hours);
        vm.prank(burner);
        f.drip();
        assertEq(burner.balance, 1 ether);
    }

    function test_FaucetEmpty() public {
        Faucet f2 = new Faucet(0.5 ether);
        vm.expectRevert("Faucet empty");
        f2.dripTo(stranger);
    }
}
