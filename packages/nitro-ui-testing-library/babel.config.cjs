// Transforms TypeScript and JSX for Jest, including NitroUI's TypeScript
// sources (shipped untranspiled in node_modules). Vitest and Bun compile these
// natively and don't read this file.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  // NitroUI specs put `@iOS()`/`@Android()` decorators on `declare class`
  // statements. They are type-only, so parsing them is enough: Babel then
  // strips the whole declaration.
  plugins: [['@babel/plugin-syntax-decorators', { version: '2023-11' }]],
}
