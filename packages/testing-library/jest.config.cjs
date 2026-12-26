/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  setupFiles: ['<rootDir>/src/setup/jest.ts'],
  /**
   * Our babel-jest runs `@babel/core` 8. Jest's default transform uses its own
   * babel-jest with `@babel/core` 7, which doesn't apply our presets correctly.
   */
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
  /**
   * NitroUI packages ship TypeScript sources, so they must be transformed.
   * Strict installs put them under `node_modules/.bun/<name>@<version>/`
   * (`.pnpm/` with pnpm).
   */
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?nitro-ui-[^/]+/)',
  ],
}
