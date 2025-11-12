// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Simple mock for the contract registry
contract MockContractRegistry {
    address public fdcVerificationAddress;

    constructor(address _fdcVerification) {
        fdcVerificationAddress = _fdcVerification;
    }

    // Return the stored verification address
    function getFdcVerification() external view returns (address) {
        return fdcVerificationAddress;
    }

    // Update the verification address
    function setFdcVerification(address _newAddress) external {
        fdcVerificationAddress = _newAddress;
    }
}