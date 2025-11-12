import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@nomiclabs/hardhat-web3";
import "@tenderly/hardhat-tenderly";
import "solidity-coverage";
import "hardhat-gas-reporter";
require("@nomiclabs/hardhat-truffle5");
// import { vars } from "hardhat/config";
const { vars } = require("hardhat/config");
require("dotenv").config();
import { ethers } from "ethers";

import { KeyManager } from "./utils/keyManager";

// Initialize KeyManager
const keyManager = new KeyManager();

// Load environment variables
const KEYSTORE_PATH = process.env.KEYSTORE_PATH ?? "";
const KEYSTORE_PASSWORD = process.env.KEYSTORE_PASSWORD ?? "";
const MNEMONIC = process.env.MNEMONIC ?? "";
const MNEMONIC_INDEX = parseInt(process.env.MNEMONIC_INDEX ?? "0");
const HARDWARE_WALLET_DERIVATION_PATH = process.env.HARDWARE_WALLET_DERIVATION_PATH ?? "";
const KEY_SOURCE = process.env.KEY_SOURCE ?? "keystore"; // keystore, mnemonic, hardware, env

const FLARE_RPC_API_KEY = process.env.FLARE_RPC_API_KEY ?? "";
const FLARESCAN_API_KEY = process.env.FLARESCAN_API_KEY ?? "";
const FLARE_EXPLORER_API_KEY = process.env.FLARE_EXPLORER_API_KEY ?? "";

// Function to get accounts based on key source (synchronous for Hardhat config)
function getAccounts(): string[] {
  try {
    let privateKey: string;

    switch (KEY_SOURCE) {
      case "keystore":
        if (!KEYSTORE_PATH || !KEYSTORE_PASSWORD) {
          throw new Error("KEYSTORE_PATH and KEYSTORE_PASSWORD must be set for keystore source");
        }
        // For keystore, we need to load synchronously or handle differently
        // For now, we'll throw an error and suggest using mnemonic or env
        throw new Error("Keystore loading is async. Use KEY_SOURCE=mnemonic or KEY_SOURCE=env");

      case "mnemonic":
        if (!MNEMONIC) {
          throw new Error("MNEMONIC must be set for mnemonic source");
        }
        const mnemonic = ethers.Mnemonic.fromPhrase(MNEMONIC);
        const hdNode = ethers.HDNodeWallet.fromMnemonic(mnemonic, `m/44'/60'/0'/0/${MNEMONIC_INDEX}`);
        privateKey = hdNode.privateKey;
        break;

      case "hardware":
        // For hardware wallets, we can't get the private key, so we'll return empty array
        // Hardhat will need to be configured differently for hardware wallets
        console.warn("Hardware wallet support requires custom signer implementation");
        return [];

      case "env":
        // Fallback to direct private key (not recommended)
        const directKey = process.env.PRIVATE_KEY ?? "";
        if (!directKey) {
          throw new Error("PRIVATE_KEY must be set for env source");
        }
        if (!keyManager.validateKey(directKey)) {
          throw new Error("Invalid private key format");
        }
        privateKey = directKey;
        break;

      default:
        throw new Error(`Unknown KEY_SOURCE: ${KEY_SOURCE}. Valid options: keystore, mnemonic, hardware, env`);
    }

    return [privateKey];
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to load accounts:", message);
    throw new Error(`Account loading failed: ${message}`);
  }
}

// Load accounts synchronously
const accounts = getAccounts();

const COSTON_RPC_URL = process.env.COSTON_RPC_URL ?? "";
const COSTON2_RPC_URL = process.env.COSTON2_RPC_URL ?? "";
const SONGBIRD_RPC_URL = process.env.SONGBIRD_RPC_URL ?? "";
const FLARE_RPC_URL = process.env.FLARE_RPC_URL ?? "";
const ETHERSCAN_API_URL = process.env.ETHERSCAN_API_URL ?? "";
const XRPLEVM_RPC_URL_TESTNET = process.env.XRPLEVM_RPC_URL_TESTNET ?? "";

const VERIFIER_API_KEY_TESTNET = process.env.VERIFIER_API_KEY_TESTNET ?? "";

const USE_FLARESCAN = process.env.USE_FLARESCAN ?? false;

const GOERLI_API_URL = process.env.GOERLI_API_URL ?? "";
const SEPOLIA_API_KEY = process.env.SEPOLIA_API_KEY ?? "";

const TENDERLY_USERNAME = process.env.TENDERLY_USERNAME ?? "";
const TENDERLY_PROJECT_SLUG = process.env.TENDERLY_PROJECT_SLUG ?? "";

const XRPLEVM_EXPLORER_URL_TESTNET = process.env.XRPLEVM_EXPLORER_URL_TESTNET ?? "";

const config: HardhatUserConfig = {
    solidity: {
        compilers: [
            {
                version: "0.8.20",
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
            {
                version: "0.8.25",
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
        ],
    },
    networks: {
        goerli: {
            url: `https://eth-goerli.alchemyapi.io/v2/${GOERLI_API_URL}`,
            accounts,
        },
        sepolia: {
            url: `https://rpc.ankr.com/eth_sepolia/${SEPOLIA_API_KEY}`,
            accounts,
        },
        coston: {
            url: FLARE_RPC_API_KEY
                ? `https://coston-api-tracer.flare.network/ext/C/rpc?x-apikey=${FLARE_RPC_API_KEY}`
                : "https://coston-api.flare.network/ext/C/rpc",
            accounts,
            chainId: 16,
        },
        coston2: {
            url: FLARE_RPC_API_KEY
                ? `https://coston2-api-tracer.flare.network/ext/C/rpc?x-apikey=${FLARE_RPC_API_KEY}`
                : "https://coston2-api.flare.network/ext/C/rpc",
            accounts,
            chainId: 114,
        },
        songbird: {
            url: FLARE_RPC_API_KEY
                ? `https://songbird-api-tracer.flare.network/ext/C/rpc?x-apikey=${FLARE_RPC_API_KEY}`
                : "https://songbird-api.flare.network/ext/C/rpc",
            accounts,
            chainId: 19,
        },
        flare: {
            url: FLARE_RPC_API_KEY
                ? `https://flare-api-tracer.flare.network/ext/C/rpc?x-apikey=${FLARE_RPC_API_KEY}`
                : "https://flare-api.flare.network/ext/C/rpc",
            accounts,
            chainId: 14,
        },
        tenderly: {
            url: "https://flare.gateway.tenderly.co/pdYQcL54puW9QXPURLblM",
            accounts,
            chainId: 14,
        },
        xrplEVMTestnet: {
            url: `${XRPLEVM_RPC_URL_TESTNET}`,
            accounts,
            chainId: 1449000,
        },
    },
    etherscan: {
        apiKey: {
            goerli: `${ETHERSCAN_API_URL}`,
            coston: `${FLARESCAN_API_KEY}`,
            coston2: `${FLARESCAN_API_KEY}`,
            songbird: `${FLARESCAN_API_KEY}`,
            flare: `${FLARESCAN_API_KEY}`,
            sepolia: `${ETHERSCAN_API_URL}`,
            xrplEVMTestnet: "testnet-key",
        },
        customChains: [
            {
                network: "coston",
                chainId: 16,
                urls: {
                    // faucet: https://faucet.towolabs.com/
                    apiURL:
                        "https://coston-explorer.flare.network/api" +
                        (FLARE_EXPLORER_API_KEY ? `?x-apikey=${FLARE_EXPLORER_API_KEY}` : ""), // Must not have / endpoint
                    browserURL: "https://coston-explorer.flare.network",
                },
            },
            {
                network: "coston2",
                chainId: 114,
                urls: {
                    // faucet: https://coston2-faucet.towolabs.com/
                    apiURL:
                        "https://coston2-explorer.flare.network/api" +
                        (FLARE_EXPLORER_API_KEY ? `?x-apikey=${FLARE_EXPLORER_API_KEY}` : ""), // Must not have / endpoint
                    browserURL: "https://coston2-explorer.flare.network",
                },
            },
            {
                network: "songbird",
                chainId: 19,
                urls: {
                    apiURL:
                        "https://songbird-explorer.flare.network/api" +
                        (FLARE_EXPLORER_API_KEY ? `?x-apikey=${FLARE_EXPLORER_API_KEY}` : ""), // Must not have / endpoint
                    browserURL: "https://songbird-explorer.flare.network/",
                },
            },
            {
                network: "flare",
                chainId: 14,
                urls: {
                    apiURL:
                        "https://flare-explorer.flare.network/api" +
                        (FLARE_EXPLORER_API_KEY ? `?x-apikey=${FLARE_EXPLORER_API_KEY}` : ""), // Must not have / endpoint
                    browserURL: "https://flare-explorer.flare.network/",
                },
            },
            {
                network: "xrplEVMTestnet",
                chainId: 1449000,
                urls: {
                    apiURL: XRPLEVM_EXPLORER_URL_TESTNET + "api",
                    browserURL: XRPLEVM_EXPLORER_URL_TESTNET,
                },
            },
        ],
    },
    gasReporter: {
        enabled: process.env.REPORT_GAS === "true",
        currency: "USD",
        outputFile: "gas-report.txt",
        noColors: true,
        coinmarketcap: process.env.COINMARKETCAP_API_KEY,
    },
    typechain: {
        outDir: "typechain-types",
        target: "ethers-v6",
    },
    paths: {
        sources: "./contracts",
        tests: "./test",
        cache: "./cache",
        artifacts: "./artifacts",
    },
    mocha: {
        timeout: 60000, // 60 seconds
    },
    tenderly: {
        username: TENDERLY_USERNAME,
        project: TENDERLY_PROJECT_SLUG,
    },
};

if (USE_FLARESCAN) {
    const FLARESCAN_DATA = [
        {
            apiURL: "https://api.routescan.io/v2/network/testnet/evm/16/etherscan",
            browserURL: "https://coston.testnet.flarescan.com",
        },
        {
            apiURL: "https://api.routescan.io/v2/network/testnet/evm/114/etherscan",
            browserURL: "https://coston2.testnet.flarescan.com",
        },
        {
            apiURL: "https://api.routescan.io/v2/network/mainnet/evm/19/etherscan",
            browserURL: "https://songbird.flarescan.com",
        },
        {
            apiURL: "https://api.routescan.io/v2/network/mainnet/evm/14/etherscan",
            browserURL: "https://mainnet.flarescan.com",
        },
    ];

    for (let i = 0; i < FLARESCAN_DATA.length; i++) {
        config.etherscan.customChains[i].urls = FLARESCAN_DATA[i];
    }
}

export default config;
