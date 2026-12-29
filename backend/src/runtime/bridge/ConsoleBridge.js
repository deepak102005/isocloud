import { runtimeConfig } from '../../config/runtime.config.js';

const SENSITIVE_PATTERNS = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  /(password|secret|token|apiKey|authorization)\s*[:=]\s*["']?[^\s,"'}]+/gi,
];

export function redactSensitiveText(text) {
  let output = String(text);
  for (const pattern of SENSITIVE_PATTERNS) {
    output = output.replace(pattern, '[REDACTED]');
  }
  return output;
}

export class ConsoleBridge {
  constructor({ maxEntries = runtimeConfig.maxLogEntries, maxMessageBytes = runtimeConfig.maxLogMessageBytes, maxTotalBytes = runtimeConfig.maxTotalLogBytes, secretValues = [] } = {}) {
    this.maxEntries = maxEntries;
    this.maxMessageBytes = maxMessageBytes;
    this.maxTotalBytes = maxTotalBytes;
    this.secretValues = secretValues.filter((v) => typeof v === 'string' && v.length >= 4);
    this.logs = [];
    this.totalBytes = 0;
    this.truncated = false;
  }

  record(level, args) {
    if (this.logs.length >= this.maxEntries || this.totalBytes >= this.maxTotalBytes) {
      this.truncated = true;
      return;
    }

    const raw = (Array.isArray(args) ? args : [args])
      .map((item) => {
        if (typeof item === 'string') return item;
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .join(' ');

    let sanitized = redactSensitiveText(raw);
    for (const secretVal of this.secretValues) {
      if (sanitized.includes(secretVal)) {
        sanitized = sanitized.split(secretVal).join('[REDACTED_SECRET]');
      }
    }

    const buf = Buffer.from(sanitized, 'utf8');
    if (buf.length > this.maxMessageBytes) {
      sanitized = buf.subarray(0, this.maxMessageBytes).toString('utf8') + '...[TRUNCATED]';
    }

    const messageBytes = Buffer.byteLength(sanitized, 'utf8');
    if (this.totalBytes + messageBytes > this.maxTotalBytes) {
      this.truncated = true;
      return;
    }

    this.totalBytes += messageBytes;
    this.logs.push({
      level: ['INFO', 'DEBUG', 'WARN', 'ERROR'].includes(level) ? level : 'INFO',
      message: sanitized,
      timestamp: new Date().toISOString(),
    });
  }

  getLogs() {
    return this.logs;
  }
}
