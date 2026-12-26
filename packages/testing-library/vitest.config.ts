import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    /** The same test files run on Jest, Vitest and Bun, so they use the runner globals. */
    globals: true,
    setupFiles: ['./src/setup/vitest.ts', './test/vitest-jest-compat.ts'],
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    /** NitroUI packages ship TypeScript sources, which Node can't load as they are. */
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
