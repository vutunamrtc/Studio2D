import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    root: '.',
    include: ['packages/**/*.test.ts', 'engines/**/*.test.ts', 'apps/**/*.test.ts'],
  },
});
