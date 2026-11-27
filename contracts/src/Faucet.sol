// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Faucet: drips test AVAX to demo burner wallets
/// @notice drip() for wallets that already have gas; dripTo(addr) lets the app's server
///         (or anyone) top up a brand-new burner wallet that has zero AVAX for gas.
contract Faucet {
    uint256 public constant COOLDOWN = 1 hours;
    uint256 public immutable dripAmount;
    address public immutable owner;
    mapping(address => uint256) public lastDrip;

    event Dripped(address indexed to, uint256 amount);
    event Funded(address indexed from, uint256 amount);

    constructor(uint256 _dripAmount) payable {
        dripAmount = _dripAmount;
        owner = msg.sender;
        if (msg.value > 0) emit Funded(msg.sender, msg.value);
    }

    receive() external payable {
        emit Funded(msg.sender, msg.value);
    }

    function drip() external {
        _drip(msg.sender);
    }

    function dripTo(address to) external {
        _drip(to);
    }

    function canDrip(address who) public view returns (bool) {
        return lastDrip[who] == 0 || block.timestamp >= lastDrip[who] + COOLDOWN;
    }

    /// @notice Recover leftover test AVAX after the hackathon.
    function withdraw() external {
        require(msg.sender == owner, "Only owner");
        (bool ok,) = owner.call{value: address(this).balance}("");
        require(ok, "Transfer failed");
    }

    function _drip(address to) internal {
        require(to != address(0), "Zero address");
        require(canDrip(to), "Come back in an hour");
        require(address(this).balance >= dripAmount, "Faucet empty");
        lastDrip[to] = block.timestamp;
        (bool ok,) = to.call{value: dripAmount}("");
        require(ok, "Transfer failed");
        emit Dripped(to, dripAmount);
    }
}
