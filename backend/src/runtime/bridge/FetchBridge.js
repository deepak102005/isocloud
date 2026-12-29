import { securityConfig } from '../../config/security.config.js';
import { validateOutboundUrl } from '../../security/SSRFProtection.js';

export async function controlledFetch(url, options = {}, { allowFetch = false, allowedDomains = [] } = {}) {
  if (!securityConfig.fetchBridgeEnabled || !allowFetch) {
    throw new Error('Fetch bridge is disabled by policy');
  }

  const method = (options.method || 'GET').toUpperCase();
  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].includes(method)) {
    throw new Error(`HTTP method ${method} is not allowed`);
  }

  let currentUrl = url;
  let redirects = 0;

  while (redirects <= securityConfig.fetchBridge.maxRedirects) {
    await validateOutboundUrl(currentUrl, { allowedDomains });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), securityConfig.fetchBridge.timeoutMs);

    try {
      const response = await fetch(currentUrl, {
        method,
        headers: options.headers || {},
        body: ['GET', 'HEAD'].includes(method) ? undefined : options.body,
        redirect: 'manual',
        signal: controller.signal,
      });

      if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
        redirects += 1;
        currentUrl = new URL(response.headers.get('location'), currentUrl).toString();
        continue;
      }

      const buf = Buffer.from(await response.arrayBuffer());
      if (buf.length > securityConfig.fetchBridge.maxResponseBytes) {
        throw new Error('Fetch response exceeded maximum allowed byte size');
      }

      return {
        status: response.status,
        headers: Object.fromEntries(response.headers.entries()),
        body: buf.toString('utf8'),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Maximum redirect count exceeded');
}
