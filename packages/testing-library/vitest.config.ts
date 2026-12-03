import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // This repo's own tests use runner globals (`test`, `expect`, `jest`) so
    // the same files run on Jest, Vitest and Bun.
    globals: true,
    setupFiles: ['./src/setup/vitest.ts', './test/vitest-jest-compat.ts'],
    include: ['src/**/__tests__/**/*.test.{ts,tsx}'],
    // NitroUI packages ship TypeScript sources. Inline them so Vite compiles
    // them instead of Node loading them as-is.
    server: { deps: { inline: [/nitro-ui-/] } },
  },
})
