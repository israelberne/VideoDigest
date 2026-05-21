import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { readFileSync, writeFileSync } from 'fs'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'remove-crossorigin',
      closeBundle() {
        const htmlPath = resolve(__dirname, 'dist/extension/dashboard/index.html')
        const html = readFileSync(htmlPath, 'utf-8')
        writeFileSync(htmlPath, html.replace(/\s*crossorigin/g, ''))
      },
    },
  ],
  root: 'dashboard',
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'shared'),
      '@dashboard': resolve(__dirname, 'dashboard/src'),
    },
  },
  base: './',
  build: {
    outDir: resolve(__dirname, 'dist/extension/dashboard'),
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name]-[hash][extname]',
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  server: {
    port: 5173,
  },
})