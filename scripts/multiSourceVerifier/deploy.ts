import { ethers } from "hardhat";
import { run } from "hardhat";

async function main() {
  const MultiSourceVerifier = await ethers.getContractFactory("MultiSourceVerifier");
  const verifier = await MultiSourceVerifier.deploy();

  await verifier.deployed();

  console.log("MultiSourceVerifier deployed to:", verifier.address);

  try {
    await run("verify:verify", {
      address: verifier.address,
      constructorArguments: [],
    });
  } catch (e: any) {
    console.log("Verification failed:", e);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});