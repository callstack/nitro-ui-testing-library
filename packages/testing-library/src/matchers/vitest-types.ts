import type { NitroUIMatchers } from './types'

declare module 'vitest' {
  interface Matchers<
    R extends void | Promise<void> = void | Promise<void>,
    T = unknown,
  > extends NitroUIMatchers<R> {}
}
