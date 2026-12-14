import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      '*.test.ts',
      'packages/**/*.test.ts',
      'apps/**/*.test.{ts,tsx}',
      'functions/**/*.test.ts',
      'supabase/**/*.test.ts',
      'scripts/**/*.test.ts',
    ],
  },
})
