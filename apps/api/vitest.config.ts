import path from 'node:path';
import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './local-database';

export default defineConfig({
  cacheDir: path.join(import.meta.dirname, '../../node_modules/.vite'),
  resolve: {
    alias: { '@restaurant/shared': path.join(import.meta.dirname, '../../packages/shared/src/index.ts') },
  },
  test: {
    globalSetup: 'tests/helpers/global-setup.ts',
    setupFiles: 'tests/helpers/setup.ts',
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      WEB_ORIGIN: 'http://localhost:3100',
      CLOUDINARY_URL: 'cloudinary://test-key:test-secret@demo',
    },
  },
});
