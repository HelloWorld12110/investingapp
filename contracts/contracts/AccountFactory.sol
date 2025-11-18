// SPDX-License-Identifier: MIT
pragma solidity ^0.8.21;

/// @title Deterministic Account Factory (CREATE2)
/// @notice Predicts and deploys contracts deterministically using CREATE2.
/// @dev Minimal factory without privileged controls; does not hold funds.
contract AccountFactory {
    event Deployed(address addr, bytes32 salt);

    /// @notice Computes the CREATE2 address for a given salt and init code.
    function computeAddress(bytes32 salt, bytes memory initCode) public view returns (address predicted) {
        bytes32 codeHash = keccak256(initCode);
        bytes32 data = keccak256(abi.encodePacked(bytes1(0xff), address(this), salt, codeHash));
        predicted = address(uint160(uint(data)));
    }

    /// @notice Deploys a contract deterministically using CREATE2.
    function deploy(bytes32 salt, bytes memory initCode) public payable returns (address addr) {
        assembly {
            let encoded_data := add(initCode, 0x20)
            let encoded_size := mload(initCode)
            addr := create2(callvalue(), encoded_data, encoded_size, salt)
        }
        require(addr != address(0) && addr.code.length > 0, "DEPLOY_FAILED");
        emit Deployed(addr, salt);
    }
}