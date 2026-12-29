import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations', seed: 'npm run db:seed' },
  datasource: {
    url: env(process.env.PRISMA_TARGET === 'local' ? 'LOCAL_DATABASE_URL' : 'DATABASE_URL'),
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
