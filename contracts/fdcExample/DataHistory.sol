// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract DataHistory {
    // Mapping to store data history by category
    mapping(string => string[]) public dataHistory;

    // Event emitted when data is stored
    event DataStored(string category, string data, uint256 timestamp);

    /**
     * @dev Stores new data in the specified category
     * @param category The category of the data (e.g., "weather", "crypto")
     * @param newData The data to store
     */
    function storeData(string memory category, string memory newData) public {
        dataHistory[category].push(newData);
        emit DataStored(category, newData, block.timestamp);
    }

    /**
     * @dev Returns the number of data entries for a category
     * @param category The category to query
     * @return The count of data entries
     */
    function getDataCount(string memory category) public view returns (uint256) {
        return dataHistory[category].length;
    }

    /**
     * @dev Retrieves data by category and index
     * @param category The category of the data
     * @param index The index of the data entry
     * @return The data at the specified index
     */
    function getDataByIndex(string memory category, uint256 index) public view returns (string memory) {
        require(index < dataHistory[category].length, "Index out of range");
        return dataHistory[category][index];
    }
}