import './matchers/types'

import { register, type Runner } from './setup/register'

const globalRunner = globalThis as Partial<Runner>
if (
  typeof globalRunner.afterEach === 'function' &&
  typeof globalRunner.expect?.extend === 'function'
) {
  register({ afterEach: globalRunner.afterEach, expect: globalRunner.expect })
}

export { act } from './act'
export { cleanup } from './cleanup'
export { device, type DeviceOptions } from './device'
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
