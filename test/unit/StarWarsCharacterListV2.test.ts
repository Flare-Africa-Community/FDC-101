import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { validCharacterData, createValidProof, testCharacters, calculateExpectedBMI, createProofWithData, invalidProofScenarios } from "../fixtures/mockData";

describe("StarWarsCharacterListV2", function () {
  // Deployment fixture
  async function deployContractFixture() {
    const [owner, addr1, addr2, malicious] = await ethers.getSigners();

    // Deploy mocks
    const MockFdcVerification = await ethers.getContractFactory("MockFdcVerification");
    const mockFdcVerification = await MockFdcVerification.deploy();

    const MockContractRegistry = await ethers.getContractFactory("MockContractRegistry");
    const mockRegistry = await MockContractRegistry.deploy(await mockFdcVerification.getAddress());

    // Deploy main contract
    const StarWarsCharacterListV2 = await ethers.getContractFactory("StarWarsCharacterListV2");
    const characterList = await StarWarsCharacterListV2.deploy(await mockRegistry.getAddress());

    // Mock proof data
    const validProof = createValidProof();
    const invalidProof = {
      merkleProof: [ethers.randomBytes(32)],
      data: {
        name: "Invalid",
        height: 100n,
        mass: 50n,
        numberOfFilms: 0n,
        uid: 999n
      }
    };

    return {
      characterList,
      mockFdcVerification,
      mockRegistry,
      owner,
      addr1,
      addr2,
      malicious,
      validProof,
      invalidProof
    };
  }

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      const { characterList, owner } = await loadFixture(deployContractFixture);
      expect(await characterList.owner()).to.equal(owner.address);
    });

    it("Should initialize with zero characters", async function () {
      const { characterList } = await loadFixture(deployContractFixture);
      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(0);
    });

    it("Should not be paused on deployment", async function () {
      const { characterList } = await loadFixture(deployContractFixture);
      expect(await characterList.paused()).to.equal(false);
    });

    it("Should set the correct contract registry address", async function () {
      const { characterList, mockRegistry } = await loadFixture(deployContractFixture);
      expect(await characterList.contractRegistry()).to.equal(await mockRegistry.getAddress());
    });

    it("Should revert if deployed with zero address", async function () {
      const StarWarsCharacterListV2 = await ethers.getContractFactory("StarWarsCharacterListV2");
      await expect(
        StarWarsCharacterListV2.deploy(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid registry address");
    });
  });

  describe("Adding Characters", function () {
    it("Should add a character with valid proof", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      await expect(characterList.addCharacter(validProof))
        .to.emit(characterList, "CharacterAdded")
        .withArgs(validProof.data.name, validProof.data.numberOfFilms, validProof.data.uid);

      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(1);
      expect(characters[0].name).to.equal("R2-D2");
    });

    it("Should calculate BMI correctly", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);
      await characterList.addCharacter(validProof);

      const characters = await characterList.getAllCharacters();
      const expectedBMI = calculateExpectedBMI(validProof.data.mass, validProof.data.height);

      expect(characters[0].bmi).to.equal(expectedBMI);
    });

    it("Should revert when adding character with invalid proof", async function () {
      const { characterList, mockFdcVerification, invalidProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(false);

      await expect(characterList.addCharacter(invalidProof))
        .to.be.revertedWith("Invalid FDC proof");
    });

    it("Should revert when non-owner tries to add character", async function () {
      const { characterList, mockFdcVerification, validProof, addr1 } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      await expect(characterList.connect(addr1).addCharacter(validProof))
        .to.be.revertedWithCustomError(characterList, "OwnableUnauthorizedAccount");
    });

    it("Should prevent adding character when paused", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);
      await characterList.pause();

      await expect(characterList.addCharacter(validProof))
        .to.be.revertedWithCustomError(characterList, "EnforcedPause");
    });

    it("Should handle multiple characters correctly", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      const characters = testCharacters;

      for (const char of characters) {
        await characterList.addCharacter({
          merkleProof: validProof.merkleProof,
          data: char
        });
      }

      const storedCharacters = await characterList.getAllCharacters();
      expect(storedCharacters.length).to.equal(5);
      expect(storedCharacters[0].name).to.equal("Luke Skywalker");
      expect(storedCharacters[1].name).to.equal("C-3PO");
      expect(storedCharacters[2].name).to.equal("R2-D2");
      expect(storedCharacters[3].name).to.equal("Darth Vader");
      expect(storedCharacters[4].name).to.equal("Leia Organa");
    });
  });

  describe("Access Control", function () {
    it("Should allow owner to pause contract", async function () {
      const { characterList, owner } = await loadFixture(deployContractFixture);

      await expect(characterList.connect(owner).pause())
        .to.emit(characterList, "Paused");

      expect(await characterList.paused()).to.equal(true);
    });

    it("Should allow owner to unpause contract", async function () {
      const { characterList, owner } = await loadFixture(deployContractFixture);

      await characterList.connect(owner).pause();
      await expect(characterList.connect(owner).unpause())
        .to.emit(characterList, "Unpaused");

      expect(await characterList.paused()).to.equal(false);
    });

    it("Should prevent non-owner from pausing", async function () {
      const { characterList, addr1 } = await loadFixture(deployContractFixture);

      await expect(characterList.connect(addr1).pause())
        .to.be.revertedWithCustomError(characterList, "OwnableUnauthorizedAccount");
    });

    it("Should prevent non-owner from unpausing", async function () {
      const { characterList, owner, addr1 } = await loadFixture(deployContractFixture);

      await characterList.connect(owner).pause();

      await expect(characterList.connect(addr1).unpause())
        .to.be.revertedWithCustomError(characterList, "OwnableUnauthorizedAccount");
    });

    it("Should allow owner to transfer ownership", async function () {
      const { characterList, owner, addr1 } = await loadFixture(deployContractFixture);

      await expect(characterList.connect(owner).transferOwnership(addr1.address))
        .to.emit(characterList, "OwnershipTransferred");

      expect(await characterList.owner()).to.equal(addr1.address);
    });

    it("Should prevent transferring ownership to zero address", async function () {
      const { characterList, owner } = await loadFixture(deployContractFixture);

      await expect(characterList.connect(owner).transferOwnership(ethers.ZeroAddress))
        .to.be.revertedWithCustomError(characterList, "OwnableInvalidOwner");
    });
  });

  describe("Reentrancy Protection", function () {
    it("Should prevent reentrancy attacks on addCharacter", async function () {
      const { characterList, mockFdcVerification, validProof, malicious } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Deploy malicious contract
      const MaliciousReentrancy = await ethers.getContractFactory("MaliciousReentrancy");
      const maliciousContract = await MaliciousReentrancy.deploy(await characterList.getAddress());

      await expect(maliciousContract.attack(validProof))
        .to.be.revertedWithCustomError(characterList, "ReentrancyGuardReentrantCall");
    });
  });

  describe("Gas Optimization", function () {
    it("Should use reasonable gas for adding a character", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      const tx = await characterList.addCharacter(validProof);
      const receipt = await tx.wait();

      expect(receipt?.gasUsed).to.be.lessThan(200000n);
    });
  });

  describe("Edge Cases", function () {
    it("Should handle character with zero height (prevent division by zero)", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      const zeroHeightProof = createProofWithData(invalidProofScenarios.zeroHeight);

      await expect(characterList.addCharacter(zeroHeightProof))
        .to.be.revertedWith("Invalid height");
    });

    it("Should handle character with zero mass", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      const zeroMassProof = createProofWithData(invalidProofScenarios.zeroMass);

      await expect(characterList.addCharacter(zeroMassProof))
        .to.be.revertedWith("Invalid height"); // This will fail on height validation first
    });

    it("Should handle empty character name", async function () {
      const { characterList, mockFdcVerification } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      const emptyNameProof = createProofWithData(invalidProofScenarios.emptyName);

      await expect(characterList.addCharacter(emptyNameProof))
        .to.be.revertedWith("Name cannot be empty");
    });

    it("Should handle duplicate UIDs", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Add character first time
      await characterList.addCharacter(validProof);

      // Try to add the same character again
      await expect(characterList.addCharacter(validProof))
        .to.be.revertedWith("Character with this UID already exists");
    });
  });

  describe("View Functions", function () {
    it("Should return correct character count", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      expect(await characterList.getCharacterCount()).to.equal(0);

      await characterList.addCharacter(validProof);

      expect(await characterList.getCharacterCount()).to.equal(1);
    });

    it("Should get character by index", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);
      await characterList.addCharacter(validProof);

      const character = await characterList.getCharacter(0);
      expect(character.name).to.equal("R2-D2");
      expect(character.apiUid).to.equal(3n);
    });

    it("Should revert when getting character with invalid index", async function () {
      const { characterList } = await loadFixture(deployContractFixture);

      await expect(characterList.getCharacter(0))
        .to.be.revertedWith("Character index out of bounds");
    });

    it("Should return all characters correctly", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      // Add multiple characters
      for (let i = 0; i < 3; i++) {
        const proof = createProofWithData({
          ...validCharacterData,
          uid: BigInt(i + 1),
          name: `Character ${i + 1}`
        });
        await characterList.addCharacter(proof);
      }

      const characters = await characterList.getAllCharacters();
      expect(characters.length).to.equal(3);
      expect(characters[0].name).to.equal("Character 1");
      expect(characters[1].name).to.equal("Character 2");
      expect(characters[2].name).to.equal("Character 3");
    });
  });

  describe("Event Emissions", function () {
    it("Should emit CharacterAdded event with correct parameters", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      await expect(characterList.addCharacter(validProof))
        .to.emit(characterList, "CharacterAdded")
        .withArgs("R2-D2", 7n, 3n);
    });

    it("Should emit Paused event when pausing", async function () {
      const { characterList } = await loadFixture(deployContractFixture);

      await expect(characterList.pause())
        .to.emit(characterList, "Paused");
    });

    it("Should emit Unpaused event when unpausing", async function () {
      const { characterList } = await loadFixture(deployContractFixture);

      await characterList.pause();

      await expect(characterList.unpause())
        .to.emit(characterList, "Unpaused");
    });

    it("Should emit OwnershipTransferred when transferring ownership", async function () {
      const { characterList, owner, addr1 } = await loadFixture(deployContractFixture);

      await expect(characterList.connect(owner).transferOwnership(addr1.address))
        .to.emit(characterList, "OwnershipTransferred")
        .withArgs(owner.address, addr1.address);
    });
  });

  describe("FDC Integration", function () {
    it("Should correctly verify proof through FDC system", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(true);

      await expect(characterList.addCharacter(validProof))
        .to.emit(characterList, "CharacterAdded");
    });

    it("Should reject when FDC verification fails", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setVerificationResult(false);

      await expect(characterList.addCharacter(validProof))
        .to.be.revertedWith("Invalid FDC proof");
    });

    it("Should handle FDC verification revert", async function () {
      const { characterList, mockFdcVerification, validProof } = await loadFixture(deployContractFixture);

      await mockFdcVerification.setRevertOnVerification(true);

      await expect(characterList.addCharacter(validProof))
        .to.be.revertedWith("FDC verification call failed");
    });
  });
});