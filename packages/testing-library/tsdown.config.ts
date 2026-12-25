import { defineConfig } from 'tsdown'

const simulated = defineConfig({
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

const onDevice = defineConfig({
  entry: { index: 'src/on-device/index.ts', setup: 'src/on-device/setup.ts' },
  outDir: 'dist/on-device',
  format: 'esm',
  platform: 'neutral',
  dts: true,
  // Hermes has no `require()`, which `helpers/format.ts` uses.
  deps: {
    alwaysBundle: ['pretty-format'],
    neverBundle: ['nitro-ui-harness', 'nitro-ui-testing-library-device-driver'],
    onlyBundle: false,
  },
  inputOptions: { resolve: { mainFields: ['module', 'main'] } },
})

export default [simulated, onDevice]
