import type { NitroUIMatchers } from './types'

declare module 'bun:test' {
  interface Matchers<T = unknown> extends NitroUIMatchers<void> {}
}
