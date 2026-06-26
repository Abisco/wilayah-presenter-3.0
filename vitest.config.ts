import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: [
      'packages/**/*.test.ts',
      'apps/**/*.test.{ts,tsx}',
      'functions/_shared/**/*.test.ts',
      'supabase/**/*.test.ts',
    ],
  },
})
