import { env } from './environment.js';
import { logger } from '../utils/logger.js';

export function getRedisConfig() {
  if (!env.REDIS_ENABLED) {
    return { enabled: false, url: null };
  }
  logger.info({ redisUrl: env.REDIS_URL }, 'Redis enhancement enabled');
  return { enabled: true, url: env.REDIS_URL };
}
