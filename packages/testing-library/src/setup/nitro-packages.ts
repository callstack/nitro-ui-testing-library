import { createRequire } from 'node:module'

/**
 * Resolves a package that `nitro-ui-renderer` depends on, such as `nitro-core`
 * or `nitro-ui-runtime`. They aren't our dependencies, so with strict installs
 * (Bun's isolated linker, pnpm) they only resolve from `nitro-ui-renderer`'s
 * location. Mocks must target the resolved path, because that's what
 * `nitro-ui-renderer`'s own imports load.
 */
export const requireFromRenderer = createRequire(require.resolve('nitro-ui-renderer/package.json'))

/** Path `nitro-ui-renderer` loads `nitro-ui-runtime` from. */
export const nitroUIRuntimePath = requireFromRenderer.resolve('nitro-ui-runtime')
