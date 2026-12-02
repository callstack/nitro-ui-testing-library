// Types for `expect` from `bun:test`. Kept out of `index.ts` so Jest and
// Vitest users don't need Bun's types installed.
import type { NitroUIMatchers } from './types'

declare module 'bun:test' {
  interface Matchers<T = unknown> extends NitroUIMatchers<void> {}
}
