import { defineConfig } from 'vitest/config'

// Deliberately separate from vite.config.ts: that config carries VitePWA and the
// React Compiler babel pass, neither of which a node-environment unit run needs.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
