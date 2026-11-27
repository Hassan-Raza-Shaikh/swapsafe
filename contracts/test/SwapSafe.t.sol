// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SwapSafe} from "../src/SwapSafe.sol";
import {Faucet} from "../src/Faucet.sol";

contract SwapSafeTest is Test {
    SwapSafe s;
    Faucet f;

    address seller = makeAddr("seller");
    address buyer = makeAddr("buyer");
    address stranger = makeAddr("stranger");
    address[4] jurors;

    uint96 constant PRICE = 0.05 ether;
    uint40 constant WINDOW = 60;

    function setUp() public {
        s = new SwapSafe{value: 0.1 ether}();
        f = new Faucet{value: 2 ether}(0.5 ether);
        vm.deal(seller, 1 ether);
        vm.deal(buyer, 1 ether);
        vm.deal(stranger, 1 ether);
        for (uint256 i; i < 4; i++) {
            jurors[i] = makeAddr(string.concat("juror", vm.toString(i)));
            vm.deal(jurors[i], 1 ether);
            vm.prank(jurors[i]);
            s.registerJuror{value: 0.01 ether}();
        }
    }

    function _listed() internal returns (uint256 id) {
        vm.prank(seller);
        id = s.createDeal("iPhone 13, 128GB, battery 86%", '{"description":"ok"}', PRICE, WINDOW);
    }

    function _shipped() internal returns (uint256 id) {
        id = _listed();
        vm.prank(buyer);
        s.pay{value: PRICE}(id);
        vm.prank(seller);
        s.markShipped(id, "TCS tracking 123");
    }

    function _disputed() internal returns (uint256 id, address[3] memory js) {
        id = _shipped();
        vm.prank(buyer);
        s.dispute(id, "It's a brick!");
        js = s.jurorsOf(id);
    }

    // ---------- happy path ----------

    function test_HappyPath_Accept() public {
        uint256 id = _shipped();
        assertEq(address(s).balance, 0.1 ether + 0.04 ether + PRICE);
        uint256 before = seller.balance;
        vm.prank(buyer);
        s.accept(id);
        assertEq(seller.balance, before + PRICE);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Released));
        assertEq(s.reputation(seller).completed, 1);
        assertEq(s.lockedInDeals(), 0);
    }

    function test_Timeout() public {
        uint256 id = _shipped();
        vm.expectRevert("Inspection window open");
        s.claimAfterTimeout(id);
        vm.warp(block.timestamp + WINDOW + 1);
        uint256 before = seller.balance;
        vm.prank(stranger);
        s.claimAfterTimeout(id);
        assertEq(seller.balance, before + PRICE);
        assertEq(s.reputation(seller).completed, 1);
    }

    function test_Cancel() public {
        uint256 id = _listed();
        vm.prank(buyer);
        vm.expectRevert("Only seller");
        s.cancel(id);
        vm.prank(seller);
        s.cancel(id);
        vm.prank(buyer);
        vm.expectRevert("Not for sale");
        s.pay{value: PRICE}(id);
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
        s.dispute(id, "late");
    }

    // ---------- dispute paths ----------

    function test_DisputeRefund() public {
        (uint256 id, address[3] memory js) = _disputed();
        assertTrue(js[0] != js[1] && js[1] != js[2] && js[0] != js[2]);
        uint256 before = buyer.balance;
        uint256 j0 = js[0].balance;
        vm.prank(js[0]);
        s.vote(id, true);
        vm.prank(js[1]);
        s.vote(id, false);
        vm.prank(js[2]);
        s.vote(id, true);
        assertEq(buyer.balance, before + PRICE);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Refunded));
        assertEq(s.reputation(buyer).disputesWon, 1);
        assertEq(s.reputation(seller).disputesLost, 1);
        assertEq(js[0].balance, j0 + s.DISPUTE_FEE() / 2);
        // resolved: third vote can't change anything
        vm.prank(js[1]);
        vm.expectRevert("Already voted");
        s.vote(id, true);
    }

    function test_DisputeRelease() public {
        (uint256 id, address[3] memory js) = _disputed();
        uint256 before = seller.balance;
        vm.prank(js[0]);
        s.vote(id, false);
        vm.prank(js[1]);
        s.vote(id, false);
        assertEq(seller.balance, before + PRICE);
        assertEq(uint8(s.getDeal(id).state), uint8(SwapSafe.State.Released));
        assertEq(s.reputation(seller).disputesWon, 1);
        assertEq(s.reputation(seller).completed, 0);
        assertEq(s.reputation(buyer).disputesLost, 1);
        vm.prank(js[2]);
        vm.expectRevert("Not disputed");
        s.vote(id, true);
    }

    function test_JurorsSkipBuyerAndSeller() public {
        vm.prank(buyer);
        s.registerJuror{value: 0.01 ether}();
        vm.prank(seller);
        s.registerJuror{value: 0.01 ether}();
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
        vm.prank(seller);
        uint256 id = s2.createDeal("x", "", PRICE, WINDOW);
        vm.prank(buyer);
        s2.pay{value: PRICE}(id);
        vm.prank(seller);
        s2.markShipped(id, "");
        vm.prank(buyer);
        vm.expectRevert("Not enough jurors");
        s2.dispute(id, "brick");
    }

    function test_JurorPayDoesNotTouchEscrow() public {
        // empty fee pool: dispute still resolves, locked funds stay intact
        SwapSafe s2 = new SwapSafe();
        for (uint256 i; i < 3; i++) {
            vm.prank(jurors[i]);
            s2.registerJuror{value: 0.01 ether}();
        }
        vm.prank(seller);
        uint256 a = s2.createDeal("a", "", PRICE, WINDOW);
        vm.prank(seller);
        uint256 b = s2.createDeal("b", "", PRICE, WINDOW);
        vm.startPrank(buyer);
        s2.pay{value: PRICE}(a);
        s2.pay{value: PRICE}(b);
        vm.stopPrank();
        vm.prank(seller);
        s2.markShipped(a, "");
        vm.prank(buyer);
        s2.dispute(a, "brick");
        address[3] memory js = s2.jurorsOf(a);
        vm.prank(js[0]);
        s2.vote(a, true);
        vm.prank(js[1]);
        s2.vote(a, true);
        assertEq(address(s2).balance, PRICE + 0.03 ether);
        assertEq(s2.feePool(), 0);
    }

    function test_RegisterJurorRules() public {
        vm.prank(stranger);
        vm.expectRevert("Stake too low");
        s.registerJuror{value: 0.001 ether}();
        vm.prank(jurors[0]);
        vm.expectRevert("Already a juror");
        s.registerJuror{value: 0.01 ether}();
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
