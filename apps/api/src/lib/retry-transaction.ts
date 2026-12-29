import { setTimeout as wait } from 'node:timers/promises';
import { isLockConflict } from './prisma-error';

const MAX_ATTEMPTS = 5;
const BASE_DELAY_MS = 40;

export async function retryOnLockConflict<Result>(run: () => Promise<Result>): Promise<Result> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= MAX_ATTEMPTS || !isLockConflict(error)) throw error;
      await wait(BASE_DELAY_MS * attempt * (1 + Math.random()));
    }
  }
}
