/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  setupFiles: ['<rootDir>/src/setup/jest.ts'],
  // Use this repo's babel-jest, which runs our @babel/core 8. Jest's default
  // transform resolves its own babel-jest with @babel/core 7, which doesn't
  // apply our Babel 8 presets correctly.
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
  // NitroUI packages ship TypeScript sources, and React Navigation (used by
  // `nitro-ui-navigation`) ships ES modules, so they must be transformed.
  // Strict installs put packages under `node_modules/.bun/<name>@<version>/`
  // (`.pnpm/` with pnpm), so allow that prefix too.
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?(nitro-ui-[^/]+|@react-navigation)/)',
  ],
}
