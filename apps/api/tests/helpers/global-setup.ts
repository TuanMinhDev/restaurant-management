import { execFileSync } from 'node:child_process';
import path from 'node:path';

const CONFIG_PATH = path.join(import.meta.dirname, '../../prisma.config.ts');

export default function setup() {
  execFileSync('npx', ['prisma', 'migrate', 'deploy', '--config', CONFIG_PATH], {
    env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}
