import { existsSync } from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

const rootDirectory = path.join(import.meta.dirname, '../..');
const envFile = path.join(rootDirectory, '.env');

if (existsSync(envFile)) process.loadEnvFile(envFile);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  turbopack: { root: rootDirectory },
  outputFileTracingRoot: rootDirectory,
  serverExternalPackages: ['@prisma/adapter-mariadb', 'mariadb'],
  experimental: { optimizePackageImports: ['@mantine/core', '@mantine/hooks', '@tabler/icons-react'] },
};

export default nextConfig;
