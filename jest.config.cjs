/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  // Use this repo's babel-jest, which runs our @babel/core 8. Jest's default
  // transform resolves its own babel-jest with @babel/core 7, which doesn't
  // apply our Babel 8 presets correctly.
  transform: { '\\.[jt]sx?$': require.resolve('babel-jest') },
}
