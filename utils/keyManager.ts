import { ethers } from 'ethers';
import * as fs from 'fs-extra';
import * as path from 'path';
import { generateMnemonic, mnemonicToSeedSync } from 'bip39';
import { hdkey } from 'ethereumjs-wallet';
import Eth from '@ledgerhq/hw-app-eth';
import TransportNodeHid from '@ledgerhq/hw-transport-node-hid';

export interface KeyManagerConfig {
  keystoreDir?: string;
  defaultDerivationPath?: string;
}

export class KeyManager {
  private keystoreDir: string;
  private defaultDerivationPath: string;

  constructor(config: KeyManagerConfig = {}) {
    this.keystoreDir = config.keystoreDir || path.join(process.cwd(), '.keystores');
    this.defaultDerivationPath = config.defaultDerivationPath || "m/44'/60'/0'/0/0";
  }

  /**
   * Load private key from encrypted keystore file
   * @param keystorePath - Path to the keystore file
   * @param password - Password to decrypt the keystore
   * @returns Promise resolving to the private key
   */
  async loadFromKeystore(keystorePath: string, password: string): Promise<string> {
    try {
      const keystoreJson = await fs.readJson(keystorePath);
      const wallet = await ethers.Wallet.fromEncryptedJson(JSON.stringify(keystoreJson), password);
      return wallet.privateKey;
    } catch (error) {
      throw new Error(`Failed to load keystore: ${(error as Error).message}`);
    }
  }

  /**
   * Load private key from mnemonic phrase
   * @param mnemonic - The mnemonic phrase
   * @param index - Account index (default: 0)
   * @param derivationPath - Custom derivation path (optional)
   * @returns Promise resolving to the private key
   */
  async loadFromMnemonic(
    mnemonic: string,
    index: number = 0,
    derivationPath?: string
  ): Promise<string> {
    try {
      const path = derivationPath || this.defaultDerivationPath.replace('/0', `/${index}`);
      const seed = mnemonicToSeedSync(mnemonic);
      const hdwallet = hdkey.fromMasterSeed(seed);
      const wallet = hdwallet.derivePath(path).getWallet();
      return `0x${wallet.getPrivateKey().toString('hex')}`;
    } catch (error) {
      throw new Error(`Failed to derive key from mnemonic: ${(error as Error).message}`);
    }
  }

  /**
   * Load address from hardware wallet
   * @param derivationPath - Derivation path for the account
   * @returns Promise resolving to the address
   */
  async loadFromHardwareWallet(derivationPath?: string): Promise<string> {
    try {
      const transport = await TransportNodeHid.create();
      const eth = new Eth(transport);
      const path = derivationPath || this.defaultDerivationPath;
      const { address } = await eth.getAddress(path);
      await transport.close();
      return address;
    } catch (error) {
      throw new Error(`Failed to connect to hardware wallet: ${(error as Error).message}`);
    }
  }

  /**
   * Sign transaction with hardware wallet
   * @param derivationPath - Derivation path for the account
   * @param serializedTx - Serialized transaction to sign
   * @returns Promise resolving to the signed transaction
   */
  async signWithHardwareWallet(
    derivationPath: string,
    serializedTx: string
  ): Promise<string> {
    try {
      const transport = await TransportNodeHid.create();
      const eth = new Eth(transport);
      const signature = await eth.signTransaction(derivationPath, serializedTx);
      await transport.close();

      // Reconstruct the signed transaction
      const tx = ethers.Transaction.from(serializedTx);
      tx.signature = {
        r: `0x${signature.r}`,
        s: `0x${signature.s}`,
        v: signature.v,
      };

      return tx.serialized;
    } catch (error) {
      throw new Error(`Failed to sign with hardware wallet: ${(error as Error).message}`);
    }
  }

  /**
   * Validate a private key format
   * @param privateKey - The private key to validate
   * @returns boolean indicating if the key is valid
   */
  validateKey(privateKey: string): boolean {
    try {
      new ethers.Wallet(privateKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generate a new mnemonic phrase
   * @param strength - Entropy strength in bits (default: 128)
   * @returns A new mnemonic phrase
   */
  generateMnemonic(strength: number = 128): string {
    return generateMnemonic(strength);
  }

  /**
   * Create and save an encrypted keystore
   * @param privateKey - The private key to encrypt
   * @param password - Password for encryption
   * @param filename - Optional filename for the keystore
   * @returns Promise resolving to the keystore path
   */
  async createKeystore(
    privateKey: string,
    password: string,
    filename?: string
  ): Promise<string> {
    try {
      await fs.ensureDir(this.keystoreDir);
      const wallet = new ethers.Wallet(privateKey);
      const keystoreJson = await wallet.encrypt(password);

      const keystorePath = path.join(
        this.keystoreDir,
        filename || `keystore_${Date.now()}.json`
      );

      await fs.writeJson(keystorePath, JSON.parse(keystoreJson), { spaces: 2 });
      return keystorePath;
    } catch (error) {
      throw new Error(`Failed to create keystore: ${(error as Error).message}`);
    }
  }

  /**
   * List all keystore files
   * @returns Array of keystore filenames
   */
  async listKeystores(): Promise<string[]> {
    try {
      await fs.ensureDir(this.keystoreDir);
      const files = await fs.readdir(this.keystoreDir);
      return files.filter(file => file.endsWith('.json'));
    } catch {
      return [];
    }
  }

  /**
   * Get keystore directory path
   * @returns The keystore directory path
   */
  getKeystoreDir(): string {
    return this.keystoreDir;
  }
}