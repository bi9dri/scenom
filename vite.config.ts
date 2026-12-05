import { defineConfig } from 'vite-plus';

export default defineConfig({
  defaultPackage: './apps/web',
  lint: {
    plugins: ['typescript'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    ignorePatterns: [
      '**/dist/**',
      '**/.wrangler/**',
      '**/.mutator/**',
      '**/worker-configuration.d.ts',
      '**/db/migrations/**',
    ],
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
    overrides: [
      {
        files: ['apps/web/src/client/**', 'packages/ui/**'],
        plugins: ['react'],
      },
      {
        files: ['**/*.test.ts', '**/*.test.tsx'],
        plugins: ['vitest'],
        rules: {
          'vitest/no-disabled-tests': 'error',
        },
      },
    ],
  },
  fmt: {
    singleQuote: true,
    semi: true,
    ignorePatterns: [
      '**/dist/**',
      '**/.wrangler/**',
      '**/.mutator/**',
      '**/worker-configuration.d.ts',
      '**/db/migrations/**',
    ],
  },
  test: {
    projects: ['packages/*', 'apps/*'],
  },
});
