import axios from "axios";
import { AbiCoder } from "ethers";
import { ethers } from "hardhat";

async function main() {
    const apis = [
        { name: "CoinGecko", url: "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd" },
        { name: "Binance", url: "https://data-api.binance.vision/api/v3/ticker/price?symbol=BTCUSDT" },
        { name: "CoinPaprika", url: "https://api.coinpaprika.com/v1/tickers/btc-bitcoin" },
    ];

    const values: number[] = [];
    const sources: string[] = [];

    for (const api of apis) {
        try {
            const res = await axios.get(api.url);
            const price = extractPrice(api.name, res.data);
            values.push(Math.round(price * 100)); // Convert to cents to avoid decimals
            sources.push(api.name);
            console.log(`Fetched from ${api.name}: ${price}`);
        } catch (err) {
            console.error(`Failed to fetch from ${api.name}`, err);
        }
    }

    if (values.length < 2) {
        throw new Error("Need at least 2 successful fetches");
    }

    // Calculate median
    const sortedValues = [...values].sort((a, b) => a - b);
    const median = sortedValues[Math.floor(sortedValues.length / 2)];
    console.log("Calculated median:", median / 100);

    // Deploy or get contract address
    const contractAddress = process.env.MULTI_SOURCE_VERIFIER_ADDRESS || (await deployContract());

    const verifier = (await ethers.getContractAt("MultiSourceVerifier", contractAddress)) as any;
    const tx = await verifier.verifyData(values, sources);
    console.log("Submitted verification:", tx.hash);

    // Wait for confirmation
    await tx.wait();
    console.log("Transaction confirmed");

    // Get the event
    const receipt = (await ethers.provider.getTransactionReceipt(tx.hash)) as any;
    const event = receipt.logs.find((log: any) => log.address === contractAddress);
    if (event) {
        const abiCoder = new AbiCoder();
        const decoded = abiCoder.decode(["uint256", "string[]", "uint256"], event.data);
        console.log("DataVerified event:", {
            consensusValue: decoded[0].toString(),
            sources: decoded[1],
            timestamp: decoded[2].toString(),
        });
    }
}

function extractPrice(source: string, data: any): number {
    switch (source) {
        case "CoinGecko":
            return data.bitcoin.usd;
        case "Binance":
            return parseFloat(data.price);
        case "CoinPaprika":
            return parseFloat(data.quotes.USD.price);
        default:
            throw new Error("Unknown source");
    }
}

async function deployContract(): Promise<string> {
    console.log("Deploying MultiSourceVerifier contract...");
    const MultiSourceVerifier = (await ethers.getContractFactory("MultiSourceVerifier")) as any;
    const verifier = await MultiSourceVerifier.deploy();
    await verifier.deployed();
    console.log("Contract deployed to:", verifier.address);
    return verifier.address;
}

main().catch(console.error);
