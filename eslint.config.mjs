import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier/flat';
import tseslint from 'typescript-eslint';

export default defineConfig([
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [next.configs.recommended, next.configs['core-web-vitals']],
  },
  prettier,
  globalIgnores([
    '.next/**',
    '.npm-cache/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'playwright/.cache/**',
    'test-results/**',
    'next-env.d.ts',
  ]),
]);
