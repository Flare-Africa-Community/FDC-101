// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

// Contract for storing verified Star Wars characters from the API
contract StarWarsCharacterListV2 is ReentrancyGuard, Ownable, Pausable {
    // Max characters we can store - prevents gas issues
    uint256 public constant MAX_CHARACTERS = 1000;

    // Address of the contract registry for FDC verification
    address public contractRegistry;

    // Struct to store character info on-chain
    struct Character {
        string name;
        uint256 numberOfMovies;
        uint256 apiUid;
        uint256 bmi; // BMI * 100 for precision
    }

    // Data from the API before processing
    struct CharacterData {
        string name;
        uint256 height; // in cm
        uint256 mass;   // in kg
        uint256 numberOfFilms;
        uint256 uid;
    }

    // Proof structure for FDC verification
    struct Proof {
        bytes32[] merkleProof;
        CharacterData data;
    }

    // Array of all characters stored
    Character[] private characters;
    // Track UIDs to prevent duplicates
    mapping(uint256 => bool) private uidExists;

    // Event when a new character is added
    event CharacterAdded(string name, uint256 numberOfFilms, uint256 uid);

    // Set up the contract with the registry address
    constructor(address _contractRegistry) Ownable(msg.sender) {
        require(_contractRegistry != address(0), "Registry address can't be zero!");
        contractRegistry = _contractRegistry;
    }

    // Add a new character after verifying the proof
    function addCharacter(Proof memory proof)
        external
        onlyOwner
        whenNotPaused
        nonReentrant
    {
        // Basic checks first
        require(characters.length < MAX_CHARACTERS, "Whoops, we've hit the max characters!");
        require(bytes(proof.data.name).length > 0, "Name can't be empty");
        require(proof.data.height > 0, "Height must be positive");
        require(!uidExists[proof.data.uid], "This character UID already exists");

        // Verify the proof with FDC
        _verifyProof(proof.merkleProof);

        // Calculate BMI: (mass / height^2) * 10000 for integer precision
        uint256 bmi = (proof.data.mass * 100 * 100) / (proof.data.height * proof.data.height);

        // Create the character struct
        Character memory newCharacter = Character({
            name: proof.data.name,
            numberOfMovies: proof.data.numberOfFilms,
            apiUid: proof.data.uid,
            bmi: bmi
        });

        // Add to storage
        characters.push(newCharacter);
        uidExists[proof.data.uid] = true;

        // Emit event
        emit CharacterAdded(proof.data.name, proof.data.numberOfFilms, proof.data.uid);
    }

    // Verify the proof using FDC
    function _verifyProof(bytes32[] memory merkleProof) internal {
        // Get the verification contract address from registry
        (bool success, bytes memory returnData) = contractRegistry.call(
            abi.encodeWithSignature("getFdcVerification()")
        );
        require(success, "Couldn't fetch FDC verification contract");

        address fdcVerification = abi.decode(returnData, (address));

        // Call the verification function
        (bool verifySuccess, bytes memory verifyData) = fdcVerification.call(
            abi.encodeWithSignature("verifyJsonApi(bytes32[])", merkleProof)
        );
        require(verifySuccess, "FDC verification call bombed");

        bool isValid = abi.decode(verifyData, (bool));
        require(isValid, "Proof didn't check out");
    }

    // Get all characters
    function getAllCharacters() external view returns (Character[] memory) {
        return characters;
    }

    // Get a specific character by index
    function getCharacter(uint256 index) external view returns (Character memory) {
        require(index < characters.length, "Index is out of range");
        return characters[index];
    }

    // Total number of characters stored
    function getCharacterCount() external view returns (uint256) {
        return characters.length;
    }

    // Admin functions
    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }
}
