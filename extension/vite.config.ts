import { defineConfig } from 'vite'
import { resolve } from 'path'
import { copyFileSync, readFileSync, writeFileSync, existsSync } from 'fs'

const outDir = resolve(__dirname, '../dist/extension')

export default defineConfig(({ mode }) => ({
  root: resolve(__dirname),
  base: './',
  build: {
    outDir,
    emptyOutDir: mode === 'popup',
    rollupOptions: {
      input: getInput(mode),
      output: getOutput(mode),
    },
    target: 'chrome116',
    minify: 'terser',
  },
  resolve: {
    alias: {
      '@shared': resolve(__dirname, '../shared'),
    },
  },
  plugins: [
    {
      name: 'copy-manifest',
      closeBundle() {
        copyFileSync(
          resolve(__dirname, 'manifest.json'),
          resolve(outDir, 'manifest.json'),
        )
      },
    },
    // Fix popup.html script src: Vite generates "../popup/popup.js" but Chrome Extension
    // needs "./popup.js" (relative to the HTML file in the same directory)
    {
      name: 'fix-popup-script-path',
      closeBundle() {
        const htmlPath = resolve(outDir, 'popup/popup.html')
        if (!existsSync(htmlPath)) return
        const html = readFileSync(htmlPath, 'utf-8')
        if (html.includes('../popup/popup.js')) {
          const fixed = html
            .replace(/src="\.\.\/popup\/popup\.js"/, 'src="./popup.js"')
            .replace(/crossorigin\s*/, '')
          writeFileSync(htmlPath, fixed)
        }
      },
    },
  ],
}))

function getInput(mode: string) {
  if (mode === 'sw') {
    return { 'background/service-worker': resolve(__dirname, 'background/service-worker.ts') }
  }
  if (mode === 'content') {
    return { 'content/bilibili': resolve(__dirname, 'content/bilibili.ts') }
  }
  return { 'popup/popup': resolve(__dirname, 'popup/popup.html') }
}

function getOutput(mode: string) {
  if (mode === 'content') {
    return {
      entryFileNames: '[name].js',
      assetFileNames: 'assets/[name]-[hash][extname]',
      format: 'iife' as const,
    }
  }
  // Service Worker: ES module (manifest has "type": "module"), inline shared deps
  // Popup: ES module (Chrome popup supports type="module")
  return {
    entryFileNames: '[name].js',
    chunkFileNames: 'chunks/[name]-[hash].js',
    assetFileNames: 'assets/[name]-[hash][extname]',
    manualChunks: undefined,
  }
}