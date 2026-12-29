import { describe, it, expect } from 'vitest';
import { encryptSecret, decryptSecret } from '../../src/security/SecretEncryption.js';
import { isBlockedIp, validateOutboundUrl } from '../../src/security/SSRFProtection.js';
import { controlledFetch } from '../../src/runtime/bridge/FetchBridge.js';

describe('Security Controls', () => {
  it('encrypts and decrypts secrets with AES-256-GCM and unique IVs', () => {
    const a = encryptSecret('my-secret-value');
    const b = encryptSecret('my-secret-value');
    expect(a.initializationVector).not.toBe(b.initializationVector);
    expect(a.encryptedValue).not.toBe('my-secret-value');
    expect(decryptSecret(a)).toBe('my-secret-value');
  });

  it('blocks private, loopback, link-local, and cloud metadata IPs', () => {
    expect(isBlockedIp('127.0.0.1')).toBe(true);
    expect(isBlockedIp('10.0.0.5')).toBe(true);
    expect(isBlockedIp('172.16.0.1')).toBe(true);
    expect(isBlockedIp('192.168.1.1')).toBe(true);
    expect(isBlockedIp('169.254.169.254')).toBe(true);
    expect(isBlockedIp('::1')).toBe(true);
    expect(isBlockedIp('fe80::1')).toBe(true);
    expect(isBlockedIp('8.8.8.8')).toBe(false);
  });

  it('rejects non-HTTPS, localhost, and private IP URLs in SSRF protection', async () => {
    await expect(validateOutboundUrl('http://example.com')).rejects.toThrow(/HTTPS/);
    await expect(validateOutboundUrl('https://localhost/admin')).rejects.toThrow(/internal/i);
    await expect(validateOutboundUrl('https://169.254.169.254/latest/meta-data')).rejects.toThrow(/Blocked IP/);
  });

  it('keeps FetchBridge disabled by default policy', async () => {
    await expect(
      controlledFetch('https://example.com', {}, { allowFetch: true, allowedDomains: ['example.com'] })
    ).rejects.toThrow(/disabled/i);
  });
});
