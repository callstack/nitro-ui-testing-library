import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'jest-setup': 'src/setup/jest.ts',
    'vitest-setup': 'src/setup/vitest.ts',
    'bun-setup': 'src/setup/bun.ts',
  },
  // CommonJS for Jest, which loads modules with `require`. ESM for the rest.
  format: ['esm', 'cjs'],
  platform: 'node',
  dts: true,
  // Jest runs CommonJS without ESM support, so `import()` becomes `require()`.
  outputOptions: { dynamicImportInCjs: false },
  // Each runner's own API, provided by the app's test setup.
  deps: { neverBundle: ['vitest', /^bun:/] },
})
