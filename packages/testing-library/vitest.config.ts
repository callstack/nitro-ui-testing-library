import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['./src/setup/vitest.ts', './test/vitest-jest-compat.ts'],
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
