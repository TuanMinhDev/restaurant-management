import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import tseslint from 'typescript-eslint';

const API_FILES = ['apps/api/**/*.ts', 'packages/**/*.ts'];
const WEB_FILES = ['apps/web/**/*.{ts,tsx,js,mjs}'];

const limitTo = (files, configs) =>
  configs.map((config) => (config.rules || config.plugins ? { ...config, files } : config));

export default [
  { ignores: ['**/dist', '**/.next', '**/next-env.d.ts', 'apps/api/src/generated'] },
  ...limitTo(API_FILES, [js.configs.recommended, ...tseslint.configs.recommended]),
  ...limitTo(WEB_FILES, [...nextVitals, ...nextTypescript]),
  { files: WEB_FILES, settings: { next: { rootDir: 'apps/web' } } },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'max-lines': ['error', 300],
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      '@typescript-eslint/no-namespace': 'off',
    },
  },
];
