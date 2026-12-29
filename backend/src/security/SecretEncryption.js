import crypto from 'node:crypto';
import { securityConfig } from '../config/security.config.js';

const ALGORITHM = 'aes-256-gcm';

function getKeyBuffer() {
  return Buffer.from(securityConfig.secretEncryptionKeyHex, 'hex');
}

export function encryptSecret(plaintext) {
  if (typeof plaintext !== 'string' || plaintext.length === 0) {
    throw new Error('Secret value must be a non-empty string');
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, getKeyBuffer(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedValue: encrypted.toString('base64'),
    initializationVector: iv.toString('base64'),
    authenticationTag: authTag.toString('base64'),
    keyVersion: 1,
  };
}

export function decryptSecret({ encryptedValue, initializationVector, authenticationTag }) {
  const iv = Buffer.from(initializationVector, 'base64');
  const authTag = Buffer.from(authenticationTag, 'base64');
  const encrypted = Buffer.from(encryptedValue, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, getKeyBuffer(), iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
