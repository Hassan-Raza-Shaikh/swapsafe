// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {SwapSafe} from "../src/SwapSafe.sol";

/// V2: deploys a new SwapSafe, reuses the existing Faucet (tops it up), registers the 3 juror bots,
/// tops up the seller bot, and writes ../shared/deployments.json. Listings are seeded separately
/// (scripts/seed-v2.sh) or by the app's restock bot.
///
///   set -a; source ../.secrets/bots.env; source ../.secrets/hassan-fuji.env; set +a
///   DEPLOYER_KEY=$HASSAN_PROVIDED_HEX FAUCET=0x6d04... forge script script/DeployV2.s.sol --rpc-url fuji --broadcast
contract DeployV2 is Script {
    SwapSafe swap;
    address seller;
    address[3] jurors;
    uint256 deployBlock;

    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_KEY");
        uint256 sellerKey = vm.envUint("BOT_SELLER_KEY");
        uint256[] memory jurorKeys = vm.envUint("BOT_JUROR_KEYS", ",");
        require(jurorKeys.length == 3, "need 3 juror keys");
        address payable faucet = payable(vm.envAddress("FAUCET"));
        uint256 faucetTopUp = vm.envOr("FAUCET_TOPUP", uint256(0.12 ether));
        uint256 sellerTarget = vm.envOr("SELLER_TARGET", uint256(0.06 ether));
        uint256 jurorTarget = vm.envOr("JUROR_TARGET", uint256(0.008 ether));
        seller = vm.addr(sellerKey);
        for (uint256 i; i < 3; i++) jurors[i] = vm.addr(jurorKeys[i]);
        deployBlock = block.number;

        vm.startBroadcast(deployerKey);
        swap = new SwapSafe();
        if (faucetTopUp > 0) {
            (bool ok,) = faucet.call{value: faucetTopUp}("");
            require(ok, "faucet top up failed");
        }
        _topUp(seller, sellerTarget);
        for (uint256 i; i < 3; i++) _topUp(jurors[i], jurorTarget);
        vm.stopBroadcast();

        for (uint256 i; i < 3; i++) {
            vm.startBroadcast(jurorKeys[i]);
            swap.registerJuror{value: swap.JUROR_STAKE()}();
            vm.stopBroadcast();
        }

        _writeJson(vm.addr(deployerKey), faucet);
        console2.log("SwapSafe V2", address(swap));
    }

    function _topUp(address to, uint256 target) internal {
        if (to.balance >= target) return;
        (bool ok,) = to.call{value: target - to.balance}("");
        require(ok, "top up failed");
    }

    function _writeJson(address deployer, address faucet) internal {
        string memory o = "d";
        vm.serializeUint(o, "chainId", block.chainid);
        vm.serializeString(o, "network", "fuji");
        vm.serializeString(o, "version", "v2");
        vm.serializeBool(o, "placeholder", false);
        vm.serializeAddress(o, "SwapSafe", address(swap));
        vm.serializeAddress(o, "SwapSafeV1", vm.envOr("SWAPSAFE_V1", address(0)));
        vm.serializeAddress(o, "Faucet", faucet);
        vm.serializeUint(o, "deployBlock", deployBlock);
        vm.serializeAddress(o, "sellerBot", seller);
        address[] memory jb = new address[](3);
        for (uint256 i; i < 3; i++) jb[i] = jurors[i];
        vm.serializeAddress(o, "jurorBots", jb);
        vm.serializeAddress(o, "deployer", deployer);
        vm.serializeAddress(o, "treasury", deployer);
        vm.serializeString(o, "dripAmount", "50000000000000000");
        string memory json = vm.serializeString(o, "explorer", "https://testnet.snowtrace.io");
        vm.writeJson(json, vm.envOr("DEPLOYMENTS_OUT", string("../shared/deployments.json")));
    }
}
