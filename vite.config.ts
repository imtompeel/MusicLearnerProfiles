import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'firebase'
          }
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom') || id.includes('node_modules/scheduler')) {
            return 'react'
          }
        }
      }
    }
  },
  server: {
    proxy: {
      '/api/unsplash': {
        target: 'https://api.unsplash.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/unsplash/, ''),
        timeout: 30_000
      }
    }
  }
})
