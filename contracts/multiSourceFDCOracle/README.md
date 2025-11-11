Here’s the clean, submission-ready README for your contract:

```markdown
# MultiSourceFDCOracle

A multi-source oracle contract for Flare that allows users to fetch crypto, weather, stock, and DeFi data from multiple off-chain sources. Data is processed using weighted averages and alerts are triggered based on thresholds or deviations from historical values.

## Features

- Submit multiple requests with proofs for crypto, weather, stock, or DeFi data.
- Maintains a history of the last 50 data points for each data type.
- Weighted average calculations per data source for reliability.
- Alert system for threshold breaches or deviations from averages.
- Rate limiting to prevent spam requests.
- Compatible with Flare’s `IWeb2Json` API for proof verification.

## Directory Structure

```

FDC-101/
├─ contracts/
│  └─ multiSourceFDCOracle/
│     └─ MultiSourceFDCOracle.sol
|     └─ README.md
├─ scripts/
│  └─ multiSourceFDCOracle/
│     └─ MultiSourceFDCOracle.s.sol


```

## Deployment

The deployment script is located at:

```

scripts/multiSourceFDCOracle/MultiSourceFDCOracle.s.sol

````

### PowerShell Deployment Command

```powershell
forge script scripts/multiSourceFDCOracle/MultiSourceFDCOracle.s.sol:Deploy `
--rpc-url "https://coston2-api.flare.network/ext/C/rpc?x-apikey=YOUR_API_KEY_HERE" `
--private-key "0xYOUR_64_CHAR_PRIVATE_KEY_HERE" `
--broadcast
````

**Notes:**

* Replace `YOUR_API_KEY_HERE` with your Flare RPC API key.
* Replace `0xYOUR_64_CHAR_PRIVATE_KEY_HERE` with your wallet private key.
* Use PowerShell backticks `` ` `` for line continuation.

## How to Use

### 1. Submit a batch request

```solidity
RequestHeader[] memory headers; // no headers for example

AuthRequest ;

requests[0] = AuthRequest({
    url: "https://api.crypto.com/latest",
    headers: headers,
    jq: ".price",
    dataType: "crypto",
    sourceWeight: 50
});

requests[1] = AuthRequest({
    url: "https://api.weather.com/latest",
    headers: headers,
    jq: ".temperature",
    dataType: "weather",
    sourceWeight: 40
});

MultiAuthRequest memory batch = MultiAuthRequest({ requests: requests });

// `proofs` array must match the requests array length and contain proofs from IWeb2Json API
multiOracle.submitMultiRequest(batch, proofs);
```

### 2. Set alert thresholds

```solidity
multiOracle.setAlertThreshold("BTC", 50000);       // Crypto
multiOracle.setAlertThreshold("weather_temp", 35); // Weather
```

### 3. Fetch historical data

```solidity
CryptoData[] memory btcHistory = multiOracle.getCryptoHistory("BTC");
WeatherData[] memory weatherHistory = multiOracle.getWeatherHistory();
StockData[] memory stockHistory = multiOracle.getStockHistory("AAPL");
DeFiData[] memory defiHistory = multiOracle.getDeFiHistory("Uniswap");


