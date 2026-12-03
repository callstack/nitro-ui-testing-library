// Jest `setupFiles` entry: `setupFiles: ['nitro-ui-testing-library/jest-setup']`.
//
// Jest installs `afterEach` after `setupFiles` run, so cleanup is registered
// when a test file imports the library instead (see `index.ts`).
import './native-globals'

import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Node already provides these, so skip it entirely.
jest.doMock(nitroUIRuntimePath, () => ({}))

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(jest)
