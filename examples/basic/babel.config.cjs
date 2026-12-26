/** Only Jest needs this: Vitest and Bun compile TypeScript and JSX natively. */
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  /** NitroUI's hybrid specs use decorators. */
  plugins: [['@babel/plugin-syntax-decorators', { version: '2023-11' }]],
}
