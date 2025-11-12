// SPDX-License-Identifier: MIT
pragma solidity ^0.8.25;

import {ContractRegistry} from "@flarenetwork/flare-periphery-contracts/coston2/ContractRegistry.sol";
import {IWeb2Json} from "@flarenetwork/flare-periphery-contracts/coston2/IWeb2Json.sol";

struct RequestHeader {
    string name;
    string value;
}

struct AuthRequest {
    string url;
    RequestHeader[] headers;
    string jq;
    string dataType; // "crypto", "weather", "stock", "defi", etc.
    uint8 sourceWeight; // 1-100
}

struct MultiAuthRequest {
    AuthRequest[] requests;
}

// Data structs
struct CryptoData { string symbol; uint256 price; uint256 timestamp; uint8 sourceWeight; }
struct WeatherData { uint256 temperature; uint256 rainfall; uint256 timestamp; uint8 sourceWeight; }
struct StockData { string symbol; uint256 price; uint256 timestamp; uint8 sourceWeight; }
struct DeFiData { string protocol; uint256 tvl; uint256 stakingRewards; uint256 timestamp; uint8 sourceWeight; }

contract MultiSourceFDCOracle {
    uint256 public constant MIN_INTERVAL = 1 hours;
    uint256 public constant MAX_HISTORY = 50;

    // User rate limits
    mapping(address => mapping(string => uint256)) public lastRequestPerType;
    // User-defined alert thresholds per key
    mapping(address => mapping(string => uint256[])) public alertThresholds;
    // Optional deviation alerts per user/data type
    mapping(address => mapping(string => uint256)) public alertDeviation;

    // Histories
    mapping(string => CryptoData[]) public cryptoHistory;
    WeatherData[] public weatherHistory;
    mapping(string => StockData[]) public stockHistory;
    mapping(string => DeFiData[]) public defiHistory;

    event RequestProcessed(address indexed user, string dataType, uint256 timestamp);
    event BatchProcessed(address indexed user, uint256 requestCount, uint256 timestamp);
    event AlertTriggered(address indexed user, string dataType, uint256 value, string alertType);

    function submitMultiRequest(MultiAuthRequest calldata multiRequest, IWeb2Json.Proof[] calldata proofs) external {
        require(multiRequest.requests.length == proofs.length, "Requests & proofs mismatch");

        uint256 processedCount = 0;
        for (uint i = 0; i < multiRequest.requests.length; i++) {
            AuthRequest calldata req = multiRequest.requests[i];
            require(req.sourceWeight >= 1 && req.sourceWeight <= 100, "Invalid weight");

            string memory typeKey = req.dataType;
            require(block.timestamp - lastRequestPerType[msg.sender][typeKey] >= MIN_INTERVAL, "Rate limit exceeded");
            lastRequestPerType[msg.sender][typeKey] = block.timestamp;

            _processRequest(req, proofs[i], msg.sender);
            processedCount++;
        }

        emit BatchProcessed(msg.sender, processedCount, block.timestamp);
    }

    function _processRequest(AuthRequest calldata request, IWeb2Json.Proof calldata proof, address user) internal {
        require(_isProofValid(proof), "Invalid proof");

        if (_compareStrings(request.dataType, "crypto")) {
            CryptoData memory data = abi.decode(proof.data.responseBody.abiEncodedData, (CryptoData));
            data.timestamp = block.timestamp;
            data.sourceWeight = request.sourceWeight;
            _pushHistoryCircular(cryptoHistory[data.symbol], data);
            _checkAlerts(user, data.symbol, data.price, "crypto");
        } else if (_compareStrings(request.dataType, "weather")) {
            WeatherData memory data = abi.decode(proof.data.responseBody.abiEncodedData, (WeatherData));
            data.timestamp = block.timestamp;
            data.sourceWeight = request.sourceWeight;
            _pushHistoryCircular(weatherHistory, data);
            _checkAlerts(user, "weather_temp", data.temperature, "weather");
            _checkAlerts(user, "weather_rain", data.rainfall, "weather");
        } else if (_compareStrings(request.dataType, "stock")) {
            StockData memory data = abi.decode(proof.data.responseBody.abiEncodedData, (StockData));
            data.timestamp = block.timestamp;
            data.sourceWeight = request.sourceWeight;
            _pushHistoryCircular(stockHistory[data.symbol], data);
            _checkAlerts(user, data.symbol, data.price, "stock");
        } else if (_compareStrings(request.dataType, "defi")) {
            DeFiData memory data = abi.decode(proof.data.responseBody.abiEncodedData, (DeFiData));
            data.timestamp = block.timestamp;
            data.sourceWeight = request.sourceWeight;
            _pushHistoryCircular(defiHistory[data.protocol], data);
            _checkAlerts(user, data.protocol, data.tvl, "defi");
        }

        emit RequestProcessed(user, request.dataType, block.timestamp);
    }

    // Circular buffer to maintain MAX_HISTORY
    function _pushHistoryCircular(CryptoData[] storage history, CryptoData memory data) internal {
        if (history.length < MAX_HISTORY) {
            history.push(data);
        } else {
            for (uint i = 1; i < MAX_HISTORY; i++) history[i - 1] = history[i];
            history[MAX_HISTORY - 1] = data;
        }
    }

    function _pushHistoryCircular(WeatherData[] storage history, WeatherData memory data) internal {
        if (history.length < MAX_HISTORY) {
            history.push(data);
        } else {
            for (uint i = 1; i < MAX_HISTORY; i++) history[i - 1] = history[i];
            history[MAX_HISTORY - 1] = data;
        }
    }

    function _pushHistoryCircular(StockData[] storage history, StockData memory data) internal {
        if (history.length < MAX_HISTORY) {
            history.push(data);
        } else {
            for (uint i = 1; i < MAX_HISTORY; i++) history[i - 1] = history[i];
            history[MAX_HISTORY - 1] = data;
        }
    }

    function _pushHistoryCircular(DeFiData[] storage history, DeFiData memory data) internal {
        if (history.length < MAX_HISTORY) {
            history.push(data);
        } else {
            for (uint i = 1; i < MAX_HISTORY; i++) history[i - 1] = history[i];
            history[MAX_HISTORY - 1] = data;
        }
    }

    function _checkAlerts(address user, string memory key, uint256 value, string memory dataType) internal {
        // Threshold alerts
        uint256[] memory thresholds = alertThresholds[user][key];
        for (uint i = 0; i < thresholds.length; i++) {
            if (value >= thresholds[i]) {
                emit AlertTriggered(user, dataType, value, "threshold");
            }
        }

        // Deviation alerts
        uint256 deviation = alertDeviation[user][key] > 0 ? alertDeviation[user][key] : 10; // default 10%
        uint256 weighted = _getWeightedForKey(key, dataType);
        if (weighted > 0 && _percentDiff(weighted, value) >= deviation) {
            emit AlertTriggered(user, dataType, value, "deviation");
        }
    }

    function setAlertThreshold(string calldata key, uint256 threshold) external {
        alertThresholds[msg.sender][key].push(threshold);
    }

    function setDeviationAlert(string calldata key, uint256 deviationPercent) external {
        alertDeviation[msg.sender][key] = deviationPercent;
    }

    function _getWeightedForKey(string memory key, string memory dataType) internal view returns (uint256) {
        if (_compareStrings(dataType, "crypto")) return _getWeightedAverageCrypto(key);
        if (_compareStrings(dataType, "defi")) return _getWeightedAverageDeFi(key);
        if (_compareStrings(dataType, "stock")) return _getWeightedAverageStock(key);
        if (_compareStrings(dataType, "weather_temp")) return _getWeightedAverageWeatherTemp();
        if (_compareStrings(dataType, "weather_rain")) return _getWeightedAverageWeatherRain();
        return 0;
    }

    function _percentDiff(uint256 a, uint256 b) internal pure returns (uint256) {
        if (a == 0) return 100;
        return a > b ? ((a - b) * 100) / a : ((b - a) * 100) / a;
    }

    function _getWeightedAverage(uint256[] memory values, uint8[] memory weights) internal pure returns (uint256) {
        uint256 sum = 0;
        uint256 total = 0;
        for (uint i = 0; i < values.length; i++) {
            sum += values[i] * weights[i];
            total += weights[i];
        }
        return total == 0 ? 0 : sum / total;
    }

    function _getWeightedAverageCrypto(string memory symbol) internal view returns (uint256) {
        CryptoData[] memory history = cryptoHistory[symbol];
        if (history.length == 0) return 0;
        uint256[] memory vals = new uint256[](history.length);
        uint8[] memory w = new uint8[](history.length);
        for (uint i = 0; i < history.length; i++) { vals[i] = history[i].price; w[i] = history[i].sourceWeight; }
        return _getWeightedAverage(vals, w);
    }

    function _getWeightedAverageDeFi(string memory protocol) internal view returns (uint256) {
        DeFiData[] memory history = defiHistory[protocol];
        if (history.length == 0) return 0;
        uint256[] memory vals = new uint256[](history.length);
        uint8[] memory w = new uint8[](history.length);
        for (uint i = 0; i < history.length; i++) { vals[i] = history[i].tvl; w[i] = history[i].sourceWeight; }
        return _getWeightedAverage(vals, w);
    }

    function _getWeightedAverageStock(string memory symbol) internal view returns (uint256) {
        StockData[] memory history = stockHistory[symbol];
        if (history.length == 0) return 0;
        uint256[] memory vals = new uint256[](history.length);
        uint8[] memory w = new uint8[](history.length);
        for (uint i = 0; i < history.length; i++) { vals[i] = history[i].price; w[i] = history[i].sourceWeight; }
        return _getWeightedAverage(vals, w);
    }

    function _getWeightedAverageWeatherTemp() internal view returns (uint256) {
        if (weatherHistory.length == 0) return 0;
        uint256[] memory vals = new uint256[](weatherHistory.length);
        uint8[] memory w = new uint8[](weatherHistory.length);
        for (uint i = 0; i < weatherHistory.length; i++) { vals[i] = weatherHistory[i].temperature; w[i] = weatherHistory[i].sourceWeight; }
        return _getWeightedAverage(vals, w);
    }

    function _getWeightedAverageWeatherRain() internal view returns (uint256) {
        if (weatherHistory.length == 0) return 0;
        uint256[] memory vals = new uint256[](weatherHistory.length);
        uint8[] memory w = new uint8[](weatherHistory.length);
        for (uint i = 0; i < weatherHistory.length; i++) { vals[i] = weatherHistory[i].rainfall; w[i] = weatherHistory[i].sourceWeight; }
        return _getWeightedAverage(vals, w);
    }

    function _isProofValid(IWeb2Json.Proof calldata proof) internal view returns (bool) {
        return ContractRegistry.getFdcVerification().verifyJsonApi(proof);
    }

    function _compareStrings(string memory a, string memory b) internal pure returns (bool) {
        return keccak256(bytes(a)) == keccak256(bytes(b));
    }

    // Public getters for history
    function getCryptoHistory(string calldata symbol) external view returns (CryptoData[] memory) { return cryptoHistory[symbol]; }
    function getWeatherHistory() external view returns (WeatherData[] memory) { return weatherHistory; }
    function getStockHistory(string calldata symbol) external view returns (StockData[] memory) { return stockHistory[symbol]; }
    function getDeFiHistory(string calldata protocol) external view returns (DeFiData[] memory) { return defiHistory[protocol]; }
}
