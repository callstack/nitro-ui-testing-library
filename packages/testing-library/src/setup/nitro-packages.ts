import { createRequire } from 'node:module'

// External fact: strict installs (Bun's isolated linker, pnpm) resolve `nitro-core` and
// `nitro-ui-runtime` only from `nitro-ui-renderer`. A mock must have the path that its imports load.
export const requireFromRenderer = createRequire(require.resolve('nitro-ui-renderer/package.json'))

// External fact: `nitro-ui-runtime` replaces console, timers and microtasks with Hermes bindings,
// which don't exist in a test runner. So each setup entry mocks it.
export const nitroUIRuntimePath = requireFromRenderer.resolve('nitro-ui-runtime')
