import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'shared'),
      '@dashboard': resolve(__dirname, 'dashboard/src'),
    },
  },
  test: {
    globals: true,
    include: ['shared/**/*.test.ts', 'extension/**/*.test.ts', 'dashboard/src/**/*.test.ts'],
  },
})