// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {SwapSafe} from "../src/SwapSafe.sol";
import {Faucet} from "../src/Faucet.sol";

/// Deploys SwapSafe + Faucet, funds the bots, registers 3 juror bots, seeds demo listings,
/// and writes ../shared/deployments.json.
///
///   set -a; source ../.secrets/bots.env; set +a
///   forge script script/Deploy.s.sol --rpc-url fuji --broadcast
///
/// Optional env (wei): FEE_POOL, FAUCET_FUND, DRIP_AMOUNT, SELLER_GAS, JUROR_GAS
contract Deploy is Script {
    uint40 constant WINDOW = 120; // seconds; long enough for a judge to try the revert, then dispute

    SwapSafe swap;
    Faucet faucet;
    address seller;
    address[3] jurors;
    uint256 deployBlock;
    uint256 dripAmount;

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_KEY");
        uint256 sellerKey = vm.envUint("BOT_SELLER_KEY");
        uint256[] memory jurorKeys = vm.envUint("BOT_JUROR_KEYS", ",");
        require(jurorKeys.length == 3, "need 3 juror keys");
        dripAmount = vm.envOr("DRIP_AMOUNT", uint256(0.25 ether));
        seller = vm.addr(sellerKey);
        for (uint256 i; i < 3; i++) jurors[i] = vm.addr(jurorKeys[i]);
        deployBlock = block.number;

        // 1. Deployer: contracts + fund bots
        vm.startBroadcast(deployerKey);
        _deployAndFund();
        vm.stopBroadcast();

        // 2. Juror bots register
        for (uint256 i; i < 3; i++) {
            if (swap.isJuror(jurors[i])) continue;
            vm.startBroadcast(jurorKeys[i]);
            swap.registerJuror{value: swap.JUROR_STAKE()}();
            vm.stopBroadcast();
        }

        // 3. Seller bot seeds listings
        vm.startBroadcast(sellerKey);
        _seed();
        vm.stopBroadcast();

        // 4. Write shared/deployments.json
        _writeJson(vm.addr(deployerKey));

        console2.log("SwapSafe", address(swap));
        console2.log("Faucet  ", address(faucet));
        console2.log("deals   ", swap.dealCount());
    }

    function _deployAndFund() internal {
        uint256 feePool = vm.envOr("FEE_POOL", uint256(0.02 ether));
        uint256 faucetFund = vm.envOr("FAUCET_FUND", uint256(1 ether));
        uint256 sellerGas = vm.envOr("SELLER_GAS", uint256(0.1 ether));
        uint256 jurorGas = vm.envOr("JUROR_GAS", uint256(0.04 ether));
        swap = new SwapSafe{value: feePool}();
        faucet = new Faucet{value: faucetFund}(dripAmount);
        _topUp(seller, sellerGas);
        for (uint256 i; i < 3; i++) _topUp(jurors[i], swap.JUROR_STAKE() + jurorGas);
    }

    function _writeJson(address deployer) internal {
        string memory o = "d";
        vm.serializeUint(o, "chainId", block.chainid);
        vm.serializeString(o, "network", "fuji");
        vm.serializeBool(o, "placeholder", false);
        vm.serializeAddress(o, "SwapSafe", address(swap));
        vm.serializeAddress(o, "Faucet", address(faucet));
        vm.serializeUint(o, "deployBlock", deployBlock);
        vm.serializeAddress(o, "sellerBot", seller);
        address[] memory jb = new address[](3);
        for (uint256 i; i < 3; i++) jb[i] = jurors[i];
        vm.serializeAddress(o, "jurorBots", jb);
        vm.serializeAddress(o, "deployer", deployer);
        vm.serializeString(o, "dripAmount", vm.toString(dripAmount)); // wei, string
        string memory json = vm.serializeString(o, "explorer", "https://testnet.snowtrace.io");
        vm.writeJson(json, vm.envOr("DEPLOYMENTS_OUT", string("../shared/deployments.json")));
    }

    function _topUp(address to, uint256 target) internal {
        if (to.balance >= target) return;
        (bool ok,) = to.call{value: target - to.balance}("");
        require(ok, "top up failed");
    }

    function _seed() internal {
        string memory iphone =
            '{"description":"iPhone 13, 128GB, Midnight. PTA approved, box and cable included. Meet-up or courier, payment through SwapSafe only.","condition":["Battery health 86%","No cracks or dents","Face ID working","PTA approved"],"pricePKR":135000,"emoji":"\\ud83d\\udcf1","sellerAgeDays":240}';
        // 3 copies: each judge run consumes one listing
        for (uint256 i; i < 3; i++) {
            swap.createDeal("iPhone 13, 128GB, battery 86%", iphone, 0.03 ether, WINDOW);
        }
        swap.createDeal(
            "Dell Latitude 7490, i5 8th gen, 16GB RAM",
            '{"description":"Used office laptop, charger included. Small scratch on lid, everything else works. Can show it running on video call.","condition":["16GB RAM, 256GB SSD","Battery lasts ~3 hours","Scratch on lid"],"pricePKR":72000,"emoji":"\\ud83d\\udcbb","sellerAgeDays":240}',
            0.02 ether,
            WINDOW
        );
        swap.createDeal(
            "PS5 brand new Rs15,000 only!!",
            '{"description":"Brand new sealed PS5, urgent sale, leaving country tonight. Pay outside app on EasyPaisa for extra discount. Advance only, no meetups.","condition":["Sealed box (no photos)"],"pricePKR":15000,"emoji":"\\ud83c\\udfae","sellerAgeDays":1}',
            0.01 ether,
            WINDOW
        );
        swap.createDeal(
            "iPhone 15 Pro Max 1TB, Rs40,000, urgent",
            '{"description":"Non-PTA, slightly used, no box. Send 50% advance to JazzCash to reserve, rest on delivery. DM fast, 10 people waiting.","condition":["Works fine I think"],"pricePKR":40000,"emoji":"\\ud83d\\udcf1","sellerAgeDays":0}',
            0.01 ether,
            WINDOW
        );
    }
}
