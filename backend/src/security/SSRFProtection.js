import dns from 'node:dns/promises';
import net from 'node:net';
import { securityConfig } from '../config/security.config.js';

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

function inCidr4(ip, base, maskBits) {
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

export function isBlockedIp(ip) {
  if (!ip) return true;
  const cleanIp = ip.startsWith('::ffff:') ? ip.slice(7) : ip;

  if (net.isIPv4(cleanIp)) {
    const blockedCidrs = [
      ['0.0.0.0', 8],
      ['10.0.0.0', 8],
      ['100.64.0.0', 10],
      ['127.0.0.0', 8],
      ['169.254.0.0', 16], // Link-local & AWS/GCP/Azure metadata 169.254.169.254
      ['172.16.0.0', 12],
      ['192.0.0.0', 24],
      ['192.168.0.0', 16],
      ['198.18.0.0', 15],
      ['224.0.0.0', 4],
      ['240.0.0.0', 4],
    ];
    return blockedCidrs.some(([base, bits]) => inCidr4(cleanIp, base, bits));
  }

  if (net.isIPv6(cleanIp)) {
    const lower = cleanIp.toLowerCase();
    if (
      lower === '::' ||
      lower === '::1' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

export async function validateOutboundUrl(rawUrl, { allowedDomains = [], httpsOnly = securityConfig.fetchBridge.httpsOnly } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL');
  }

  if (httpsOnly && parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are allowed');
  }
  if (!httpsOnly && !['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Unsupported URL protocol');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Blocked internal hostname');
  }

  if (allowedDomains.length > 0) {
    const allowed = allowedDomains.some((d) => {
      const domain = d.toLowerCase().trim();
      return hostname === domain || hostname.endsWith(`.${domain}`);
    });
    if (!allowed) {
      throw new Error(`Domain ${hostname} is not in the function allowlist`);
    }
  }

  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new Error('Blocked IP address range');
    }
    return { url: parsed, resolvedAddresses: [hostname] };
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('DNS resolution returned no addresses');
  }

  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error('Resolved IP address belongs to a blocked network range');
    }
  }

  return {
    url: parsed,
    resolvedAddresses: records.map((r) => r.address),
  };
}
