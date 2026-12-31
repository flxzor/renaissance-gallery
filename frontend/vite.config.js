import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Target backend lokal untuk `npm run dev`. Di Vercel, /api diarahkan oleh rewrite di vercel.json.
const devProxyTarget = process.env.VITE_DEV_PROXY_TARGET || 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: devProxyTarget,
        changeOrigin: true,
      },
    },
  },
})
