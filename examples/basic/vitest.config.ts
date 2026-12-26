import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    setupFiles: ['nitro-ui-testing-library/vitest-setup', './test/vitest-jest-compat.ts'],
    /** NitroUI packages ship TypeScript sources, so Vitest must compile them. */
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
