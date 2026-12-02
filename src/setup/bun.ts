// `bun test` preload entry: `preload = ["nitro-ui-testing-library/bun-setup"]`
// in bunfig.toml.
import './native-globals'

import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'

import { afterEach, mock } from 'bun:test'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Bun already provides these, so skip it entirely.
mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach })
