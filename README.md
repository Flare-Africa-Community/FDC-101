# FDC-101: Flare Data Connector Examples

In this Submission, we concentrate on the use of the Flare Data Connector (FDC) to fetch and verify live data for exchange rates of real world currencies. We work on ensuring that this data is correctly fetched using the [Web2Json.ts script](https://github.com/kaksv/FDC-101/blob/master/scripts/fdcExample/Web2Json.ts) from which an attestation is made. Then the request to fetch the exchange rates is submitted. After this, the proofs and the data from the data availability layer is fetched. For this case we are using coston2. And then the returned exchange rates are submitted to our smart contract [Web2Json.sol](https://github.com/kaksv/FDC-101/blob/master/contracts/fdcExample/Web2Json.sol) for verification and usage in the smart contract for other purposes that we can derive such as comparing realworld prices of local currencies such as UGX to onchain prices of Tokens like FLR, XRP and other use cases.

##  What This Project Contains

- **Web2Json Attestations**: Fetch and verify data from an external currencies API
- **Proof of Credibility**: Prove that this data has not been tempered with from the different node runners
- **Verification**: Cryptographic proofs that are verified by our smart contracts from the submissions made.
  

#### Step-by-Step Explanation of the flow:

1. **Request Preparation**: Script sends ope-er API URL and processing rules to FDC verifier server
2. **Encode Request**: Server creates encoded attestation request
3. **Submit to FDC Hub**: Encoded request submitted to FDC Hub contract on Flare coston2 testnet.
4. **Voting Round**: Validators fetch data from Open-er API during voting round
5. **Verify & Vote**: Validators verify the data and vote on its authenticity
6. **Generate Proof**: DA Layer generates cryptographic proof after round finalization
7. **Request Proof**: Script requests proof from DA Layer
8. **Return Proof**: DA Layer returns the cryptographic proof
9. **Verify & Process**: Smart contract verifies proof and calculates BMI from character data
10. **Store Onchain**: Enhanced character information stored permanently on Flare Coston2 Testnet

#### Key Components:

- **External API**: Source of real-world data (Star Wars API)
- **FDC Verifier Server**: Prepares attestation requests
- **FDC Hub Contract**: Manages attestation requests and voting rounds
- **Validators**: Fetch and verify external data
- **DA Layer**: Generates cryptographic proofs
- **Smart Contract**: Processes verified data and stores results

____
## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Yarn package manager
- Flare testnet tokens ([Coston2 faucet](https://faucet.flare.network/))

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/TheVictorMunoz/FDC-101.git
   cd FDC-101
   ```

2. **Install dependencies**:
   ```bash
   yarn install
   ```

3. **Set up environment**:
   ```bash
   cp .env.example .env
   ```

4. **Configure your private key**:
   Edit `.env` file and add your wallet's private key:
   ```
   PRIVATE_KEY=your_private_key_here
   ```

5. **Get testnet tokens**:
   - Visit [Coston2 Faucet](https://coston2-faucet.towolabs.com/)
   - Enter your wallet address and request C2FLR tokens
 

____

##  Running Examples

### Web2Json Example (Star Wars API)
```bash
yarn hardhat run scripts/fdcExample/Web2Json.ts --network coston2
```

This will:
- Submit an attestation request to FDC Hub
- Wait for voting round finalization
- Generate cryptographic proof
- Deploy smart contract
- Fetch and display Star Wars character data

### Weather Insurance Examples
```bash
# Create weather insurance policy
yarn hardhat run scripts/weatherInsurance/weatherId/createPolicy.ts --network coston2

# Resolve weather insurance policy
yarn hardhat run scripts/weatherInsurance/weatherId/resolvePolicy.ts --network coston2
```

##  Project Structure

```
├── contracts/
│   ├── crossChainFdc/          # Cross-chain FDC contracts
│   └── fdcExample/            # FDC example contracts
├── scripts/
│   ├── fdcExample/            # Web2Json and FDC examples
│   ├── weatherInsurance/      # Weather insurance contracts
│   ├── proofOfReserves/       # Proof of reserves functionality
│   └── utils/                 # Utility functions
├── utils/                     # Network utilities
└── hardhat.config.ts         # Hardhat configuration
```

##  Configuration

### Supported Networks
- **Coston2 Testnet** (Chain ID: 114) - Primary testnet
- **Coston Testnet** (Chain ID: 16)
- **Songbird** (Chain ID: 19)
- **Flare Mainnet** (Chain ID: 14)

### Environment Variables
```bash
PRIVATE_KEY=your_wallet_private_key
FLARE_RPC_API_KEY=your_flare_api_key
FLARESCAN_API_KEY=your_flarescan_api_key
OPEN_WEATHER_API_KEY=your_openweather_api_key
```


##  Example Output

Running the Web2Json example produces:
```
{"USD":1,"AED":3.6725,"AFN":66.393969,"ALL":83.533384,"AMD":382.60599,"ANG":1.79,"AOA":913.848779,"ARS":1416.5,"AUD":1.531605,"AWG":1.79,"AZN":1.699479,"BAM":1.688778,"BBD":2,"BDT":122.098646,"BGN":1.688878,"BHD":0.376,"BIF":2947.379581,"BMD":1,"BND":1.301442,"BOB":6.928735,"BRL":5.281625,"BSD":1,"BTN":88.560185,"BWP":13.866735,"BYN":3.225888,"BZD":2,"CAD":1.401376,"CDF":2171.352729,"CHF":0.801026,"CLF":0.023769,"CLP":939.508204,"CNH":7.120607,"CNY":7.118732,"COP":3746.825701,"CRC":501.919547,"CUP":24,"CVE":95.209223,"CZK":20.960355,"DJF":177.721,"DKK":6.444901,"DOP":64.268873,"DZD":130.428156,"EGP":47.224372,"ERN":15,"ETB":152.013537,"EUR":0.863459,"FJD":2.279908,"FKP":0.760088,"FOK":6.445234,"GBP":0.759974,"GEL":2.704509,"GGP":0.760088,"GHS":11.278054,"GIP":0.760088,"GMD":73.588064,"GNF":8705.975256,"GTQ":7.659843,"GYD":209.199755,"HKD":7.771783,"HNL":26.298245,"HRK":6.505726,"HTG":131.034283,"HUF":332.315218,"IDR":16705.568386,"ILS":3.221526,"IMP":0.760088,"INR":88.560275,"IQD":1307.097483,"IRR":42465.059232,"ISK":126.532109,"JEP":0.760088,"JMD":160.469897,"JOD":0.709,"JPY":154.10949,"KES":129.126385,"KGS":87.411203,"KHR":4024.150762,"KID":1.531604,"KMF":424.793607,"KRW":1461.462561,"KWD":0.306898,"KYD":0.833333,"KZT":524.979463,"LAK":21743.349826,"LBP":89500,"LKR":304.037534,"LRD":182.912864,"LSL":17.158023,"LYD":5.457314,"MAD":9.271885,"MDL":16.948814,"MGA":4479.131572,"MKD":53.172463,"MMK":2096.750592,"MNT":3570.875013,"MOP":8.004936,"MRU":39.879705,"MUR":45.85314,"MVR":15.436367,"MWK":1745.201507,"MXN":18.336299,"MYR":4.142429,"MZN":63.901544,"NAD":17.158023,"NGN":1436.49131,"NIO":36.777655,"NOK":10.061317,"NPR":141.696296,"NZD":1.768424,"OMR":0.384497,"PAB":1,"PEN":3.368001,"PGK":4.257457,"PHP":58.966942,"PKR":282.567425,"PLN":3.652915,"PYG":7089.699024,"QAR":3.64,"RON":4.390426,"RSD":101.207173,"RUB":81.103334,"RWF":1457.156602,"SAR":3.75,"SBD":8.206495,"SCR":13.944316,"SDG":449.557992,"SEK":9.461672,"SGD":1.301442,"SHP":0.760088,"SLE":23.19938,"SLL":23199.379521,"SOS":571.679229,"SRD":38.463026,"SSP":4745.096829,"STN":21.154727,"SYP":11003.642176,"SZL":17.158023,"THB":32.412337,"TJS":9.272724,"TMT":3.499983,"TND":2.942286,"TOP":2.363477,"TRY":42.238257,"TTD":6.727637,"TVD":1.531604,"TWD":30.973721,"TZS":2426.831213,"UAH":42.033529,"UGX":3501.491531,"UYU":39.762558,"UZS":12059.24175,"VES":233.0458,"VND":26143.657021,"VUV":121.793989,"WST":2.788894,"XAF":566.391476,"XCD":2.7,"XCG":1.79,"XDR":0.735742,"XOF":566.391476,"XPF":103.038198,"YER":238.31513,"ZAR":17.157541,"ZMW":22.793802,"ZWL":26.3608} 
```



___

Built With ❤️ from @web3informatic

___
