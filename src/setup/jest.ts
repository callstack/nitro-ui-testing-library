// Jest `setupFiles` entry: `setupFiles: ['nitro-ui-testing-library/jest-setup']`.
import './native-globals'

import { nitroUIRuntimePath } from './nitro-packages'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Node already provides these, so skip it entirely.
jest.doMock(nitroUIRuntimePath, () => ({}))
