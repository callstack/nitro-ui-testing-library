import './matchers/types'

import { register, type Runner } from './setup/register'

// Like React Native Testing Library: clean up after each test and add the
// matchers when the runner provides `afterEach` and `expect` as globals (Jest,
// or Vitest with `globals: true`). The Vitest and Bun setup entries register
// without globals. Read from `globalThis` so no runner's global types are
// required.
const runner = globalThis as Partial<Runner>
if (typeof runner.afterEach === 'function' && typeof runner.expect?.extend === 'function') {
  register({ afterEach: runner.afterEach, expect: runner.expect })
}

export { act } from './act'
export { cleanup } from './cleanup'
export { device, type DeviceOptions } from './device'
export { Env } from './env'
export {
  getDefaultNormalizer,
  type NormalizerFn,
  type TextMatch,
  type TextMatchOptions,
} from './matches'
export type { NitroUIMatchers } from './matchers/types'
export { render, type RenderOptions, type RenderResult } from './render'
export { screen } from './screen'
export { userEvent, type PullToRefreshOptions, type ScrollToOptions } from './user-event'
export { waitFor, type WaitForOptions } from './wait-for'
export { within, type BoundQueries } from './within'
export type { JsonElement, TestInstance } from 'test-renderer'
