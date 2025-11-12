import { ethers } from "hardhat";

export const validCharacterData = {
  name: "R2-D2",
  height: 96n,
  mass: 32n,
  numberOfFilms: 7n,
  uid: 3n,
};

export const createValidProof = () => ({
  merkleProof: [
    ethers.randomBytes(32),
    ethers.randomBytes(32),
    ethers.randomBytes(32),
  ],
  data: validCharacterData,
});

export const testCharacters = [
  {
    name: "Luke Skywalker",
    height: 172n,
    mass: 77n,
    numberOfFilms: 5n,
    uid: 1n,
  },
  {
    name: "C-3PO",
    height: 167n,
    mass: 75n,
    numberOfFilms: 6n,
    uid: 2n,
  },
  {
    name: "R2-D2",
    height: 96n,
    mass: 32n,
    numberOfFilms: 7n,
    uid: 3n,
  },
  {
    name: "Darth Vader",
    height: 202n,
    mass: 136n,
    numberOfFilms: 4n,
    uid: 4n,
  },
  {
    name: "Leia Organa",
    height: 150n,
    mass: 49n,
    numberOfFilms: 5n,
    uid: 5n,
  },
];

export const calculateExpectedBMI = (mass: bigint, height: bigint): bigint => {
  return (mass * 100n * 100n) / (height * height);
};

export const createProofWithData = (data: typeof validCharacterData) => ({
  merkleProof: [
    ethers.randomBytes(32),
    ethers.randomBytes(32),
    ethers.randomBytes(32),
  ],
  data,
});

export const invalidProofScenarios = {
  emptyName: {
    ...validCharacterData,
    name: "",
  },
  zeroHeight: {
    ...validCharacterData,
    height: 0n,
  },
  zeroMass: {
    ...validCharacterData,
    mass: 0n,
  },
  negativeValues: {
    ...validCharacterData,
    height: -1n, // Will cause compilation error, but good for testing
  },
};