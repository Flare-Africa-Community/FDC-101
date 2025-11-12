// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// This contract simulates a reentrancy attack for testing
contract MaliciousReentrancy {
    address public targetContract;
    uint256 public attackCount; // How many times we've tried to reenter

    struct CharacterData {
        string name;
        uint256 height;
        uint256 mass;
        uint256 numberOfFilms;
        uint256 uid;
    }

    struct Proof {
        bytes32[] merkleProof;
        CharacterData data;
    }

    constructor(address _target) {
        targetContract = _target;
    }

    // Start the attack by calling addCharacter
    function attack(Proof memory proof) external {
        attackCount = 0;
        (bool success, ) = targetContract.call(
            abi.encodeWithSignature(
                "addCharacter((bytes32[],(string,uint256,uint256,uint256,uint256)))",
                proof
            )
        );
        require(success, "Initial attack failed");
    }

    // Fallback to trigger reentrancy
    fallback() external {
        if (attackCount < 2) {
            attackCount++;
            // Try to call addCharacter again without proper data
            (bool success, ) = targetContract.call(
                abi.encodeWithSignature("addCharacter((bytes32[],(string,uint256,uint256,uint256,uint256)))")
            );
        }
    }
}