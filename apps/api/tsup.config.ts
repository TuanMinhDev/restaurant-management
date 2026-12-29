import path from 'node:path';
import { defineConfig } from 'tsup';

const fromHere = (relativePath: string) => path.join(import.meta.dirname, relativePath);

export default defineConfig({
  entry: [fromHere('src/server.ts')],
  outDir: fromHere('dist'),
  tsconfig: fromHere('tsconfig.json'),
  format: ['esm'],
  target: 'node22',
  clean: true,
  noExternal: ['@restaurant/shared'],
});
