# FDC-101 — Flare Data Connector (Fork with Data History Dashboard)

## 📖 Introduction

FDC-101 is a demonstration project showing how to bring real-world (Web2) data onto the blockchain using the Flare Data Connector (FDC). This fork extends the original functionality with a **Data History Dashboard** that gives the system "memory" by storing all fetched data historically.

The Flare Data Connector allows smart contracts to verify external data sources (like APIs) in a decentralized way. However, the default setup only handles the latest data. Our enhancement adds persistent storage for multiple data categories.

## 🆕 New Feature: Data History Dashboard (Multi-Category Data Tracking)

### What Problem Does It Solve?
The original FDC-101 only verifies and displays the most recent data fetch. There's no way to see historical data or track changes over time. This limits debugging, transparency, and the ability to build applications that need data history.

### What It Does
This feature adds an on-chain "memory" system that:
- Records **every verified data point** fetched by FDC
- Organizes data by **categories** (weather, crypto, API data, etc.)
- Provides **easy retrieval** of past data
- Enables building **dashboards** to visualize data trends

Think of it like giving your smart contract a database to remember everything it's ever seen!

## 🛠️ Implementation

### 1. Smart Contract: DataHistory.sol

Create `contracts/fdcExample/DataHistory.sol`:

```solidity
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
```

### 2. Hardhat Script Integration

Update your FDC scripts to store data after verification. Here's an example integration:

```typescript
import { ethers } from "hardhat";

// ... existing FDC verification code ...

// After getting verified data
const dataHistoryAddress = "0xYourDeployedDataHistoryContractAddress";
const dataHistory = await ethers.getContractAt("DataHistory", dataHistoryAddress);

// Store the verified data with a category
await dataHistory.storeData("starwars", JSON.stringify(characterData));

console.log("✅ Data stored in history successfully!");
```

### 3. Frontend Dashboard

Create a simple HTML dashboard to view historical data:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Data History Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/ethers@5.7.2/dist/ethers.umd.min.js"></script>
</head>
<body>
    <h1>Data History Dashboard</h1>
    <div>
        <label>Category:</label>
        <input type="text" id="categoryInput" value="weather">
        <button onclick="loadData()">Load Data</button>
    </div>
    <ul id="dataList"></ul>

    <script>
        const contractAddress = "0xYourDeployedDataHistoryContractAddress";
        const abi = [
            "function getDataCount(string) view returns (uint256)",
            "function getDataByIndex(string, uint256) view returns (string)"
        ];

        async function loadData() {
            if (!window.ethereum) {
                alert("Please install MetaMask!");
                return;
            }

            const provider = new ethers.providers.Web3Provider(window.ethereum);
            const contract = new ethers.Contract(contractAddress, abi, provider);

            const category = document.getElementById('categoryInput').value;
            const count = await contract.getDataCount(category);
            
            const dataList = document.getElementById('dataList');
            dataList.innerHTML = '';

            for (let i = 0; i < count; i++) {
                const data = await contract.getDataByIndex(category, i);
                const li = document.createElement('li');
                li.textContent = `${i + 1}: ${data}`;
                dataList.appendChild(li);
            }
        }
    </script>
</body>
</html>
```

## 🚀 Setup and Deployment

1. **Deploy the DataHistory Contract:**
   ```bash
   npx hardhat run scripts/deployDataHistory.ts --network coston2
   ```

2. **Update FDC Scripts:**
   - Add the integration code above to your existing FDC scripts
   - Replace the contract address with your deployed DataHistory address

3. **Run Examples:**
   ```bash
   yarn hardhat run scripts/fdcExample/Web2Json.ts --network coston2
   ```

## 📊 Example Usage

After running the Star Wars API example:

```typescript
// Contract calls
await dataHistory.storeData("weather", "Sunny 28°C");
await dataHistory.storeData("crypto", "BTC: $45,000");

// Reading data
const weatherCount = await dataHistory.getDataCount("weather"); // Returns 1
const firstWeather = await dataHistory.getDataByIndex("weather", 0); // "Sunny 28°C"
```

## 🎯 Benefits

- **Complete Data Traceability**: Never lose historical data again
- **Multi-Category Support**: Organize data by type (weather, finance, sports, etc.)
- **Easy Integration**: Drop-in addition to existing FDC workflows
- **Frontend Ready**: Build dashboards and analytics on top
- **Educational**: Learn about on-chain storage patterns

## 🔮 Future Improvements

- Add timestamp tracking with each data entry
- Implement data pagination for large datasets
- Create React dashboard with charts (using Chart.js)
- Add data validation and filtering
- Support for structured data (JSON) instead of strings

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

We welcome contributions to improve the Data History Dashboard!

---

*This fork enhances FDC-101 with persistent data storage capabilities. Happy coding! 🚀*
