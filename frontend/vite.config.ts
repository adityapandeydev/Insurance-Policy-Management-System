import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  server: { host: '127.0.0.1', proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: true, configure: proxy => { proxy.on('proxyReq', request => request.removeHeader('cookie')); } } } },
  preview: { host: '127.0.0.1' },
  plugins: [react(), tailwindcss()],
})
