// Vitest `setupFiles` entry: `setupFiles: ['nitro-ui-testing-library/vitest-setup']`.
// Works with and without Vitest's `globals` option.
import './native-globals'

import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'
import '../matchers/vitest-types'

import { afterEach, expect, vi } from 'vitest'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Node already provides these, so skip it entirely.
vi.doMock(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(vi)
