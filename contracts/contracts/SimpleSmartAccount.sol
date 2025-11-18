// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Simple Smart Account
/// @notice Minimal owner-controlled account for deterministic deployments.
contract SimpleSmartAccount is Ownable {
    constructor(address initialOwner) {
        _transferOwnership(initialOwner);
    }

    function execute(address to, uint256 value, bytes calldata data) external onlyOwner returns (bytes memory) {
        (bool ok, bytes memory ret) = to.call{value: value}(data);
        require(ok, "CALL_FAILED");
        return ret;
    }

    receive() external payable {}
}