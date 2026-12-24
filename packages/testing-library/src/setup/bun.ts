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
void mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

// Prints `toJSON()` snapshots as JSX, like Jest and Vitest. Older Bun prints raw JSON.
if (Bun.semver.satisfies(Bun.version, '>=1.5.0')) {
  for (const plugin of reactPlugins) {
    // Bun types a narrower printer config, but passes pretty-format's plugins a full one.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- see above
    expect.addSnapshotSerializer(plugin as Parameters<typeof expect.addSnapshotSerializer>[0])
  }
}

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(jest)
