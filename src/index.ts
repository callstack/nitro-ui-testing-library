import { register, type Runner } from './setup/register'

// Like React Native Testing Library: clean up after each test when the runner
// provides `afterEach` as a global (Jest, or Vitest with `globals: true`). The
// Vitest and Bun setup entries register without globals. Read from
// `globalThis` so no runner's global types are required.
const runner = globalThis as Partial<Runner>
if (typeof runner.afterEach === 'function') {
  register({ afterEach: runner.afterEach })
}

export { act } from './act'
export { cleanup } from './cleanup'
export {
  getDefaultNormalizer,
  type NormalizerFn,
  type TextMatch,
  type TextMatchOptions,
} from './matches'
export { render, type RenderOptions, type RenderResult } from './render'
export { screen } from './screen'
export { waitFor, type WaitForOptions } from './wait-for'
export { within, type BoundQueries } from './within'
export type { JsonElement, TestInstance } from 'test-renderer'
