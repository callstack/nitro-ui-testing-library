/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  setupFiles: ['nitro-ui-testing-library/jest-setup'],
  // Use this project's babel-jest (Babel 8) rather than Jest's bundled one.
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
  // NitroUI packages (`nitro-ui-*`, `nitro-links`) ship TypeScript sources,
  // and React Navigation (used by `nitro-ui-navigation`) ships ES modules, so
  // compile them too.
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?(nitro-ui-[^/]+|nitro-links|@react-navigation)/)',
  ],
}
