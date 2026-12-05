import { defineConfig } from '@mizchi/mutator';

export default defineConfig({
  include: ['src/model/**/*.ts'],
  exclude: ['src/model/**/*.test.ts'],
  typecheck: 'auto',
  failOnSurvived: false,
});
