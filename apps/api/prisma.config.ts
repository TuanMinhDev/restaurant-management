import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { LOCAL_DATABASE_URL, SHADOW_DATABASE_URL } from './local-database';

export default defineConfig({
  schema: 'prisma/schema',
  migrations: { path: 'prisma/migrations', seed: 'npm run db:seed' },
  datasource: {
    url: process.env.PRISMA_TARGET === 'local' ? LOCAL_DATABASE_URL : process.env.DATABASE_URL,
    shadowDatabaseUrl: SHADOW_DATABASE_URL,
  },
});
