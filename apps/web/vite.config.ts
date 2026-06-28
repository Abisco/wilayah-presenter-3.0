import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined
          }

          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) {
            return 'vendor-react'
          }

          if (id.includes('/@supabase+')) {
            return 'vendor-supabase'
          }

          return undefined
        },
      },
    },
  },
  plugins: [react()],
  optimizeDeps: {
    include: ['react', 'react-dom/client', 'react/jsx-dev-runtime'],
    noDiscovery: true,
    holdUntilCrawlEnd: false,
  },
  server: {
    preTransformRequests: false,
    watch: {
      ignored: [
        '**/.vite/**',
        '**/coverage/**',
        '**/dist/**',
        '**/node_modules/**',
        '**/playwright-report/**',
        '**/test-results/**',
        '**/tsconfig*.json',
      ],
    },
  },
})
