import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { validCharacterData, createValidProof } from "../fixtures/mockData";

describe("FDC Flow Integration Tests", function () {
  // Integration fixture that simulates the complete FDC flow
  async function deployFdcIntegrationFixture() {
    const [owner, user1, user2] = await ethers.getSigners();

    // Deploy mocks
    const MockFdcVerification = await ethers.getContractFactory("MockFdcVerification");
    const mockFdcVerification = await MockFdcVerification.deploy();

    const MockContractRegistry = await ethers.getContractFactory("MockContractRegistry");
    const mockRegistry = await MockContractRegistry.deploy(await mockFdcVerification.getAddress());

    // Deploy main contract
    const StarWarsCharacterListV2 = await ethers.getContractFactory("StarWarsCharacterListV2");
    const characterList = await StarWarsCharacterListV2.deploy(await mockRegistry.getAddress());

    return {
      characterList,
      mockFdcVerification,
      mockRegistry,
      owner,
      user1,
      user2
    };
  }

  describe("Complete FDC Attestation Flow", function () {
    it("Should complete full attestation request flow", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      // Set up valid verification
      await mockFdcVerification.setVerificationResult(true);

      // Create proof data
      const proof = createValidProof();

      // Simulate the complete flow: submit proof -> verify -> store data
      const tx = await characterList.addCharacter(proof);
      await tx.wait();

      // Verify the character was added
      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(1);
      expect(characters[0].name).to.equal(validCharacterData.name);
      expect(characters[0].apiUid).to.equal(validCharacterData.uid);
    });

    it("Should handle voting round simulation", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      // Simulate multiple voting rounds by changing verification results
      await mockFdcVerification.setVerificationResult(false);

      const proof = createValidProof();

      // First attempt should fail
      await expect(characterList.addCharacter(proof))
        .to.be.revertedWith("Invalid FDC proof");

      // Simulate successful voting round
      await mockFdcVerification.setVerificationResult(true);

      // Second attempt should succeed
      await expect(characterList.addCharacter(proof))
        .to.emit(characterList, "CharacterAdded");
    });

    it("Should handle proof generation and verification", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Test with different proof structures
      const proofs = [
        createValidProof(),
        {
          ...createValidProof(),
          data: {
            ...validCharacterData,
            uid: 10n,
            name: "Yoda"
          }
        },
        {
          ...createValidProof(),
          data: {
            ...validCharacterData,
            uid: 11n,
            name: "Obi-Wan Kenobi"
          }
        }
      ];

      // Add all characters
      for (const proof of proofs) {
        await characterList.addCharacter(proof);
      }

      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(3);
      expect(characters.map(c => c.name)).to.include("R2-D2");
      expect(characters.map(c => c.name)).to.include("Yoda");
      expect(characters.map(c => c.name)).to.include("Obi-Wan Kenobi");
    });

    it("Should handle contract interaction with verified data", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      await mockFdcVerification.setVerificationResult(true);

      const proof = createValidProof();

      // Add character
      await characterList.addCharacter(proof);

      // Verify contract state changes
      expect(await characterList.getCharacterCount()).to.equal(1);

      const character = await characterList.getCharacter(0);
      expect(character.name).to.equal(validCharacterData.name);
      expect(character.apiUid).to.equal(validCharacterData.uid);

      // Verify BMI calculation
      const expectedBMI = (validCharacterData.mass * 100n * 100n) / (validCharacterData.height * validCharacterData.height);
      expect(character.bmi).to.equal(expectedBMI);
    });

    it("Should handle error recovery scenarios", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      const proof = createValidProof();

      // Test various error scenarios and recovery

      // 1. FDC verification fails
      await mockFdcVerification.setVerificationResult(false);
      await expect(characterList.addCharacter(proof))
        .to.be.revertedWith("Invalid FDC proof");

      // 2. FDC verification reverts
      await mockFdcVerification.setRevertOnVerification(true);
      await expect(characterList.addCharacter(proof))
        .to.be.revertedWith("FDC verification call failed");

      // 3. Recovery: successful verification
      await mockFdcVerification.setRevertOnVerification(false);
      await mockFdcVerification.setVerificationResult(true);
      await expect(characterList.addCharacter(proof))
        .to.emit(characterList, "CharacterAdded");

      // 4. Test duplicate prevention
      await expect(characterList.addCharacter(proof))
        .to.be.revertedWith("Character with this UID already exists");
    });

    it("Should handle network failure simulation", async function () {
      const { characterList, mockFdcVerification, mockRegistry } = await loadFixture(deployFdcIntegrationFixture);

      const proof = createValidProof();

      // Simulate network/registry failure by setting invalid FDC address
      await mockRegistry.setFdcVerification(ethers.ZeroAddress);

      await expect(characterList.addCharacter(proof))
        .to.be.revertedWith("FDC verification call failed");

      // Recovery: set valid address back
      await mockRegistry.setFdcVerification(await mockFdcVerification.getAddress());
      await mockFdcVerification.setVerificationResult(true);

      await expect(characterList.addCharacter(proof))
        .to.emit(characterList, "CharacterAdded");
    });

    it("Should handle concurrent attestation requests", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Create multiple different proofs
      const proofs = Array.from({ length: 5 }, (_, i) => ({
        merkleProof: [
          ethers.randomBytes(32),
          ethers.randomBytes(32),
          ethers.randomBytes(32),
        ],
        data: {
          ...validCharacterData,
          uid: BigInt(i + 100),
          name: `Character ${i + 1}`
        }
      }));

      // Submit all proofs concurrently (in sequence for testing)
      const promises = proofs.map(proof => characterList.addCharacter(proof));
      await Promise.all(promises);

      // Verify all characters were added
      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(5);

      // Verify no duplicates and correct ordering
      const uids = characters.map(c => c.apiUid);
      expect(new Set(uids).size).to.equal(uids.length); // All unique
    });

    it("Should validate complete data integrity throughout the flow", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      await mockFdcVerification.setVerificationResult(true);

      const proof = createValidProof();

      // Add character
      await characterList.addCharacter(proof);

      // Verify complete data integrity
      const characters = await characterList.getAllCharacters();
      const character = characters[0];

      expect(character.name).to.equal(validCharacterData.name);
      expect(character.numberOfMovies).to.equal(validCharacterData.numberOfFilms);
      expect(character.apiUid).to.equal(validCharacterData.uid);

      // Verify BMI calculation integrity
      const expectedBMI = (validCharacterData.mass * 100n * 100n) / (validCharacterData.height * validCharacterData.height);
      expect(character.bmi).to.equal(expectedBMI);

      // Verify event was emitted with correct data
      // Note: Event verification would be done in the unit tests
    });

    it("Should handle large-scale data processing", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployFdcIntegrationFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Add multiple characters to test scalability
      const numCharacters = 10; // Reduced for testing, would be higher in real scenario

      for (let i = 0; i < numCharacters; i++) {
        const proof = {
          merkleProof: [
            ethers.randomBytes(32),
            ethers.randomBytes(32),
            ethers.randomBytes(32),
          ],
          data: {
            name: `Character ${i}`,
            height: 170n + BigInt(i),
            mass: 70n + BigInt(i),
            numberOfFilms: 3n + BigInt(i % 3),
            uid: BigInt(i + 200)
          }
        };

        await characterList.addCharacter(proof);
      }

      // Verify all characters were processed correctly
      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(numCharacters);

      // Verify data integrity for each character
      for (let i = 0; i < numCharacters; i++) {
        expect(characters[i].name).to.equal(`Character ${i}`);
        expect(characters[i].apiUid).to.equal(BigInt(i + 200));
      }
    });
  });
});