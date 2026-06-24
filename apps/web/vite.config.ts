import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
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
