// Transforms TypeScript and JSX for Jest. Vitest and Bun compile these
// natively and don't read this file.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
}
