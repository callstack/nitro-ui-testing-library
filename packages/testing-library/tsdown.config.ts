import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'jest-setup': 'src/setup/jest.ts',
    'vitest-setup': 'src/setup/vitest.ts',
    'bun-setup': 'src/setup/bun.ts',
  },
  format: ['esm', 'cjs'],
  platform: 'node',
  dts: true,
  // External fact: Jest runs CommonJS without ESM support, so `import()` fails there.
  outputOptions: { dynamicImportInCjs: false },
  deps: { neverBundle: ['vitest', /^bun:/] },
})
