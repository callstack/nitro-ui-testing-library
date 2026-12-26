/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  setupFiles: ['nitro-ui-testing-library/jest-setup'],
  /** This project's babel-jest (Babel 8), not the one that Jest bundles. */
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
  /** NitroUI packages ship TypeScript sources, so compile them too. */
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?nitro-ui-[^/]+/)',
  ],
}
