import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'jest-setup': 'src/setup/jest.ts',
    'vitest-setup': 'src/setup/vitest.ts',
    'bun-setup': 'src/setup/bun.ts',
  },
  /** CommonJS is for Jest, which loads modules with `require`. */
  format: ['esm', 'cjs'],
  platform: 'node',
  dts: true,
  /** Jest runs CommonJS without ESM support, so `import()` must become `require()`. */
  outputOptions: { dynamicImportInCjs: false },
  /** Each runner's own API comes from the app's test setup. */
  deps: { neverBundle: ['vitest', /^bun:/] },
})
