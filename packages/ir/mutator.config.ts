import { defineConfig } from '@mizchi/mutator';

export default defineConfig({
  include: ['src/**/*.ts'],
  exclude: ['src/**/*.test.ts', 'src/fixtures/**', 'src/index.ts'],
  typecheck: 'auto',
  failOnSurvived: false,
});
