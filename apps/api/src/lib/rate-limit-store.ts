import { createHash } from 'node:crypto';
import type { ClientRateLimitInfo, Options, Store } from 'express-rate-limit';
import { prisma } from '../config/database';
import { retryOnLockConflict } from './retry-transaction';

export class RateLimitStore implements Store {
  readonly localKeys = false;
  private windowMs = 0;

  constructor(readonly prefix: string) {}

  init({ windowMs }: Options) {
    this.windowMs = windowMs;
  }

  async increment(key: string): Promise<ClientRateLimitInfo> {
    const keyHash = this.hash(key);
    const now = new Date();
    const resetAt = new Date(now.getTime() + this.windowMs);
    await retryOnLockConflict(
      () => prisma.$executeRaw`
        INSERT INTO rate_limits (key_hash, hits, reset_at) VALUES (${keyHash}, 1, ${resetAt})
        ON DUPLICATE KEY UPDATE
          hits = IF(reset_at <= ${now}, 1, hits + 1),
          reset_at = IF(reset_at <= ${now}, ${resetAt}, reset_at)`,
    );
    const limit = await prisma.rateLimit.findUnique({ where: { keyHash } });
    return { totalHits: limit?.hits ?? 1, resetTime: limit?.resetAt ?? resetAt };
  }

  async decrement(key: string) {
    await prisma.rateLimit.updateMany({
      where: { keyHash: this.hash(key), hits: { gt: 0 } },
      data: { hits: { decrement: 1 } },
    });
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
  }

  async resetKey(key: string) {
    await prisma.rateLimit.deleteMany({ where: { keyHash: this.hash(key) } });
  }

  private hash(key: string) {
    return createHash('sha256').update(`${this.prefix}:${key}`).digest('hex');
  }
}
