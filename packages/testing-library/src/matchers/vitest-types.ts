import type { NitroUIMatchers } from './types'

declare module 'vitest' {
  // External fact: TypeScript merges this with Vitest's `Matchers` only if the type parameters are
  // identical. If Vitest changes them, change them here too.
  interface Matchers<
    R extends void | Promise<void> = void | Promise<void>,
    T = unknown,
  > extends NitroUIMatchers<R> {}
}
