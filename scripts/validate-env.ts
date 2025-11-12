#!/usr/bin/env ts-node

import * as fs from 'fs';
import * as path from 'path';
import { KeyManager } from '../utils/keyManager';

const keyManager = new KeyManager();

/**
 * Validate environment variables and security settings
 */
async function validateEnvironment(): Promise<void> {
  console.log('🔍 Validating environment and security settings...\n');

  const errors: string[] = [];
  const warnings: string[] = [];

  // Check if .env file exists
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');

    // Check for hardcoded private keys
    const privateKeyRegex = /PRIVATE_KEY\s*=\s*0x[a-fA-F0-9]{64}/g;
    const matches = envContent.match(privateKeyRegex);

    if (matches && matches.length > 0) {
      errors.push('❌ Found hardcoded private key(s) in .env file. Use keystores or mnemonics instead.');
    }

    // Check for weak passwords (just a basic check)
    const passwordRegex = /PASSWORD\s*=\s*(password|123456|admin)/gi;
    if (passwordRegex.test(envContent)) {
      warnings.push('⚠️  Found potentially weak password in .env file.');
    }

    console.log('✅ .env file exists and basic validation passed');
  } else {
    console.log('ℹ️  No .env file found (this is good for security)');
  }

  // Check keystore directory
  const keystoreDir = keyManager.getKeystoreDir();
  if (fs.existsSync(keystoreDir)) {
    const keystores = await keyManager.listKeystores();
    if (keystores.length > 0) {
      console.log(`✅ Found ${keystores.length} keystore file(s)`);
    } else {
      warnings.push('⚠️  Keystore directory exists but no keystores found');
    }
  } else {
    warnings.push('⚠️  No keystore directory found. Consider creating encrypted keystores.');
  }

  // Check for sensitive files that shouldn't be committed
  const sensitiveFiles = [
    'secrets.json',
    '*.pem',
    '*.key',
    '*.p12',
    '*.pfx'
  ];

  for (const pattern of sensitiveFiles) {
    // Simple glob check - in a real implementation, you'd use a proper glob library
    const files = fs.readdirSync(process.cwd()).filter(file => {
      if (pattern.startsWith('*.')) {
        return file.endsWith(pattern.substring(1));
      }
      return file === pattern;
    });

    if (files.length > 0) {
      errors.push(`❌ Found sensitive file(s): ${files.join(', ')}`);
    }
  }

  // Check gitignore
  const gitignorePath = path.join(process.cwd(), '.gitignore');
  if (fs.existsSync(gitignorePath)) {
    const gitignoreContent = fs.readFileSync(gitignorePath, 'utf8');
    const requiredIgnores = ['.env', '.keystores/', '*.key', '*.pem'];

    for (const ignore of requiredIgnores) {
      if (!gitignoreContent.includes(ignore)) {
        warnings.push(`⚠️  .gitignore missing: ${ignore}`);
      }
    }
    console.log('✅ .gitignore file exists');
  } else {
    errors.push('❌ .gitignore file not found');
  }

  // Summary
  console.log('\n📊 Validation Summary:');

  if (errors.length > 0) {
    console.log(`❌ ${errors.length} error(s) found:`);
    errors.forEach(error => console.log(`   ${error}`));
  }

  if (warnings.length > 0) {
    console.log(`⚠️  ${warnings.length} warning(s):`);
    warnings.forEach(warning => console.log(`   ${warning}`));
  }

  if (errors.length === 0 && warnings.length === 0) {
    console.log('✅ All security checks passed!');
  }

  // Exit with error code if there are errors
  if (errors.length > 0) {
    process.exit(1);
  }
}

// Run validation if this script is executed directly
if (require.main === module) {
  validateEnvironment().catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

export { validateEnvironment };