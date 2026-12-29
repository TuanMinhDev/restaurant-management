import 'dotenv/config';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const databaseUrl = process.env.TEST_DATABASE_URL ?? '';

if (!new URL(databaseUrl).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL phải trỏ tới database có tên kết thúc bằng _test');
}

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
      DATABASE_URL: databaseUrl,
      WEB_ORIGIN: 'http://localhost:3100',
      CLOUDINARY_CLOUD_NAME: 'demo',
      CLOUDINARY_API_KEY: 'test-key',
      CLOUDINARY_API_SECRET: 'test-secret',
      CLOUDINARY_FOLDER: 'test',
    },
  },
});
