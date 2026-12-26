import { createRequire } from 'node:module'

export const requireFromRenderer = createRequire(require.resolve('nitro-ui-renderer/package.json'))

export const nitroUIRuntimePath = requireFromRenderer.resolve('nitro-ui-runtime')
