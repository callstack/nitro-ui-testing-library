module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    '@babel/preset-typescript',
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
  // External fact: NitroUI's specs have decorators, which Babel can't parse without this plugin.
  plugins: [['@babel/plugin-syntax-decorators', { version: '2023-11' }]],
}
