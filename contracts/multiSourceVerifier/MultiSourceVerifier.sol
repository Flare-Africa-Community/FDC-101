// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title MultiSourceVerifier
/// @author FDC Team
/// @notice Contract for verifying data from multiple sources using median consensus with deviation check
contract MultiSourceVerifier {
    uint256 public lastVerifiedValue;
    uint256 public lastUpdate;
    string[] public lastSources;

    event DataVerified(uint256 consensusValue, string[] sources, uint256 timestamp);

    function verifyData(uint256[] calldata values, string[] calldata sources) external {
        require(values.length == sources.length && values.length > 1, "Invalid input");

        uint256 median = getMedian(values);
        require(isWithinRange(values, median, 10), "Deviation exceeds limit");

        lastVerifiedValue = median;
        lastUpdate = block.timestamp;
        lastSources = sources;

        emit DataVerified(median, sources, block.timestamp);
    }

    function getMedian(uint256[] memory nums) internal pure returns (uint256) {
        uint256[] memory sorted = sort(nums);
        return sorted[nums.length / 2];
    }

    function isWithinRange(uint256[] memory nums, uint256 median, uint256 pct)
        internal pure returns (bool)
    {
        if (median == 0) {
            for (uint i = 0; i < nums.length; i++) {
                if (nums[i] != 0) return false;
            }
            return true;
        }
        for (uint i = 0; i < nums.length; i++) {
            uint256 diff = nums[i] > median ? nums[i] - median : median - nums[i];
            if ((diff * 100) / median > pct) return false;
        }
        return true;
    }

    function sort(uint256[] memory arr) internal pure returns (uint256[] memory) {
        for (uint i = 1; i < arr.length; i++) {
            uint j = i;
            while (j > 0 && arr[j - 1] > arr[j]) {
                (arr[j - 1], arr[j]) = (arr[j], arr[j - 1]);
                j--;
            }
        }
        return arr;
    }
}