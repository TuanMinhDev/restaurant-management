import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { type Prisma, PrismaClient } from '../generated/prisma/client';
import { retryOnLockConflict } from '../lib/retry-transaction';
import { env } from './env';

const CONNECT_TIMEOUT_MS = 10_000;
const TRANSACTION_OPTIONS = { isolationLevel: 'ReadCommitted', maxWait: 10_000, timeout: 20_000 } as const;

function createAdapter() {
  const url = new URL(env.DATABASE_URL);
  const config = {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 10,
    connectTimeout: CONNECT_TIMEOUT_MS,
    ...(url.searchParams.get('sslaccept') === 'strict'
      ? { ssl: { rejectUnauthorized: true } }
      : { allowPublicKeyRetrieval: true }),
  };
  return new PrismaMariaDb(config, { useTextProtocol: true });
}

function createClient() {
  const client = new PrismaClient({ adapter: createAdapter(), transactionOptions: TRANSACTION_OPTIONS });
  const runTransaction = client.$transaction.bind(client) as (...args: unknown[]) => Promise<unknown>;
  const transaction = (...args: unknown[]) =>
    typeof args[0] === 'function' ? retryOnLockConflict(() => runTransaction(...args)) : runTransaction(...args);
  return new Proxy(client, {
    get: (target, key) => (key === '$transaction' ? transaction : Reflect.get(target, key)),
  });
}

export const prisma = createClient();

export type DbClient = PrismaClient | Prisma.TransactionClient;
