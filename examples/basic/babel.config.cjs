// Jest compiles TypeScript and JSX with Babel. Vitest and Bun don't need this.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  // NitroUI's hybrid specs use decorators.
  plugins: [['@babel/plugin-syntax-decorators', { version: '2023-11' }]],
}
