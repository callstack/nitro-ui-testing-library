// Types for Vitest's `expect`. Kept out of `index.ts` so Jest and Bun users
// don't need Vitest installed. Must repeat Vitest's own type parameters.
import type { NitroUIMatchers } from './types'

declare module 'vitest' {
  interface Matchers<
    R extends void | Promise<void> = void | Promise<void>,
    T = unknown,
  > extends NitroUIMatchers<R> {}
}
