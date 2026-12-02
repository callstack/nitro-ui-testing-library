// `bun test` preload entry: `preload = ["nitro-ui-testing-library/bun-setup"]`
// in bunfig.toml.
import './native-globals'

import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'

import { afterEach, jest, mock } from 'bun:test'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Bun already provides these, so skip it entirely.
mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach })

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(jest)
