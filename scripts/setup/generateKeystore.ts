#!/usr/bin/env ts-node

import * as readline from 'readline';
import { KeyManager } from '../../utils/keyManager';
import { ethers } from 'ethers';

const keyManager = new KeyManager();

/**
 * Create a readline interface for user input
 */
function createReadlineInterface(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

/**
 * Prompt user for input
 */
function question(rl: readline.Interface, query: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
}

/**
 * Generate a new keystore from private key
 */
async function generateFromPrivateKey(): Promise<void> {
  const rl = createReadlineInterface();

  try {
    console.log(' Generate Keystore from Private Key');
    console.log('==\n');

    const privateKey = await question(rl, 'Enter your private key (0x...): ');
    if (!privateKey.startsWith('0x') || privateKey.length !== 66) {
      throw new Error('Invalid private key format. Must be 64 characters starting with 0x.');
    }

    if (!keyManager.validateKey(privateKey)) {
      throw new Error('Invalid private key.');
    }

    const password = await question(rl, 'Enter a strong password for the keystore: ');
    const confirmPassword = await question(rl, 'Confirm password: ');

    if (password !== confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    console.log('\n Generating keystore...');
    const keystorePath = await keyManager.createKeystore(privateKey, password);

    console.log(' Keystore created successfully!');
    console.log(` Keystore saved to: ${keystorePath}`);
    console.log('\n  IMPORTANT:');
    console.log('   - Keep your keystore file secure');
    console.log('   - Never commit keystore files to version control');
    console.log('   - Remember your password - it cannot be recovered');
    console.log('\n Update your .env file:');
    console.log(`   KEYSTORE_PATH="${keystorePath}"`);
    console.log(`   KEYSTORE_PASSWORD="${password}"`);
    console.log('   KEY_SOURCE="keystore"');

  } finally {
    rl.close();
  }
}

/**
 * Generate a new keystore from mnemonic
 */
async function generateFromMnemonic(): Promise<void> {
  const rl = createReadlineInterface();

  try {
    console.log(' Generate Keystore from Mnemonic');
    console.log('==\n');

    const mnemonic = await question(rl, 'Enter your mnemonic phrase: ');
    const indexInput = await question(rl, 'Enter account index (default: 0): ');
    const index = indexInput ? parseInt(indexInput) : 0;

    if (isNaN(index) || index < 0) {
      throw new Error('Invalid account index.');
    }

    // Validate mnemonic by trying to derive a key
    try {
      await keyManager.loadFromMnemonic(mnemonic, index);
    } catch (error) {
      throw new Error('Invalid mnemonic phrase.');
    }

    const password = await question(rl, 'Enter a strong password for the keystore: ');
    const confirmPassword = await question(rl, 'Confirm password: ');

    if (password !== confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    console.log('\n🔄 Deriving private key and generating keystore...');
    const privateKey = await keyManager.loadFromMnemonic(mnemonic, index);
    const keystorePath = await keyManager.createKeystore(privateKey, password);

    console.log(' Keystore created successfully!');
    console.log(` Keystore saved to: ${keystorePath}`);
    console.log('\n IMPORTANT:');
    console.log('   - Keep your keystore file secure');
    console.log('   - Never commit keystore files to version control');
    console.log('   - Remember your password - it cannot be recovered');
    console.log('\n Update your .env file:');
    console.log(`   KEYSTORE_PATH="${keystorePath}"`);
    console.log(`   KEYSTORE_PASSWORD="${password}"`);
    console.log('   KEY_SOURCE="keystore"');

  } finally {
    rl.close();
  }
}

/**
 * Generate a new random keystore
 */
async function generateRandom(): Promise<void> {
  const rl = createReadlineInterface();

  try {
    console.log(' Generate New Random Keystore');
    console.log('=\n');

    console.log('  WARNING: This will generate a new random private key.');
    console.log('   Make sure to backup the mnemonic phrase that will be displayed.\n');

    const confirm = await question(rl, 'Do you want to continue? (yes/no): ');
    if (confirm.toLowerCase() !== 'yes') {
      console.log('Operation cancelled.');
      return;
    }

    const password = await question(rl, 'Enter a strong password for the keystore: ');
    const confirmPassword = await question(rl, 'Confirm password: ');

    if (password !== confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    console.log('\n Generating new random wallet...');
    const mnemonic = keyManager.generateMnemonic();
    const privateKey = await keyManager.loadFromMnemonic(mnemonic, 0);

    console.log('\n New wallet generated!');
    console.log(' BACKUP THIS MNEMONIC PHRASE:');
    console.log(`   ${mnemonic}`);
    console.log('\n Store this mnemonic securely - it cannot be recovered!\n');

    const keystorePath = await keyManager.createKeystore(privateKey, password);

    console.log(' Keystore created successfully!');
    console.log(` Keystore saved to: ${keystorePath}`);
    console.log('\n Update your .env file:');
    console.log(`   KEYSTORE_PATH="${keystorePath}"`);
    console.log(`   KEYSTORE_PASSWORD="${password}"`);
    console.log('   KEY_SOURCE="keystore"');
    console.log('\n Alternative: Use the mnemonic directly:');
    console.log(`   MNEMONIC="${mnemonic}"`);
    console.log('   KEY_SOURCE="mnemonic"');

  } finally {
    rl.close();
  }
}

/**
 * Main function
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length > 0) {
    switch (args[0]) {
      case 'private-key':
        await generateFromPrivateKey();
        break;
      case 'mnemonic':
        await generateFromMnemonic();
        break;
      case 'random':
        await generateRandom();
        break;
      default:
        console.log('Usage: ts-node generateKeystore.ts [private-key|mnemonic|random]');
        process.exit(1);
    }
  } else {
    console.log(' Keystore Generator');
    console.log('=\n');
    console.log('Choose an option:');
    console.log('1. Generate from existing private key');
    console.log('2. Generate from existing mnemonic');
    console.log('3. Generate new random wallet');
    console.log('');

    const rl = createReadlineInterface();
    try {
      const choice = await question(rl, 'Enter your choice (1-3): ');

      switch (choice) {
        case '1':
          await generateFromPrivateKey();
          break;
        case '2':
          await generateFromMnemonic();
          break;
        case '3':
          await generateRandom();
          break;
        default:
          console.log('Invalid choice.');
          process.exit(1);
      }
    } finally {
      rl.close();
    }
  }
}

// Run the script
if (require.main === module) {
  main().catch((error) => {
    console.error('Error:', error.message);
    process.exit(1);
  });
}