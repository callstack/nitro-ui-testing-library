/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  setupFiles: ['<rootDir>/src/setup/jest.ts'],
  // External fact: Jest's default transform uses its own babel-jest with Babel 7, which doesn't
  // apply our Babel 8 presets correctly.
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
  // External fact: NitroUI packages ship TypeScript sources, which Jest can't load as they are.
  // Bun and pnpm install them in `.bun/` and `.pnpm/`.
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.(bun|pnpm)/[^/]+/node_modules/)?nitro-ui-[^/]+/)',
  ],
}
