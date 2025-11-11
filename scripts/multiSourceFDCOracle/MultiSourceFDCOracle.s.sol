// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import "contracts/multiSourceFDCOracle/MultiSourceFDCOracle.sol";
import "lib/forge-std/src/Script.sol";

contract Deploy is Script {
    function run() external {
        vm.startBroadcast();

        // Deploy the improved multi-source oracle
      MultiSourceFDCOracle oracle = new MultiSourceFDCOracle();

        // Optional: Log deployed address
        console.log("MultiSourceFDCOracle(); deployed at:", address(oracle));

        vm.stopBroadcast();
    }
}
