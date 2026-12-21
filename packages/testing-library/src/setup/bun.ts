// `bun test` preload entry: `preload = ["nitro-ui-testing-library/bun-setup"]`
// in bunfig.toml.
import './native-globals'

import { reactPlugins } from '../helpers/format'
import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'
import '../matchers/bun-types'

import { afterEach, expect, jest, mock } from 'bun:test'

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Bun already provides these, so skip it entirely.
mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

// Prints `toJSON()` snapshots as JSX, like Jest and Vitest. Bun before 1.5.0
// has no working `addSnapshotSerializer`, so its snapshots stay raw JSON.
if (Bun.semver.satisfies(Bun.version, '>=1.5.0')) {
  for (const plugin of reactPlugins) {
    // Bun's types declare a narrower printer config than pretty-format's
    // plugins expect, but Bun passes them a full one.
    expect.addSnapshotSerializer(plugin as Parameters<typeof expect.addSnapshotSerializer>[0])
  }
}

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(jest)
