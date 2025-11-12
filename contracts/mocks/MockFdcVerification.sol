// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Mock contract for FDC verification in tests
contract MockFdcVerification {
    bool private verificationResult = true; // Default to success
    bool private shouldRevert = false; // Can be set to simulate failures

    event VerificationCalled(bytes32[] merkleProof);

    // Set what the verification should return
    function setVerificationResult(bool _result) external {
        verificationResult = _result;
    }

    // Make it revert on next call
    function setRevertOnVerification(bool _revert) external {
        shouldRevert = _revert;
    }

    // Mock verification function
    function verifyJsonApi(bytes32[] memory merkleProof) external returns (bool) {
        emit VerificationCalled(merkleProof);

        if (shouldRevert) {
            revert("FDC verification failed");
        }

        return verificationResult;
    }
}