// `bun test` preload entry: `preload = ["nitro-ui-testing-library/bun-setup"]`
// in bunfig.toml.
import './native-globals'

import { reactPlugins } from '../helpers/format'
import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'
import '../matchers/bun-types'

import { afterEach, expect, jest, mock } from 'bun:test'

// Older Bun throws a bare "Not implemented" from `addSnapshotSerializer` below.
if (Bun.semver.order(Bun.version, '1.5.0') < 0) {
  throw new Error(
    `nitro-ui-testing-library needs Bun 1.5.0 or newer for \`bun test\`, but this is Bun ${Bun.version}. Run \`bun upgrade\`.`,
  )
}

// `nitro-ui-runtime` replaces console, timers and microtasks with Hermes
// bindings. Bun already provides these, so skip it entirely.
mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

// Prints `toJSON()` snapshots as JSX, like Jest and Vitest. Bun's types
// declare a narrower printer config than pretty-format's plugins expect, but
// Bun passes them a full one.
for (const plugin of reactPlugins) {
  expect.addSnapshotSerializer(plugin as Parameters<typeof expect.addSnapshotSerializer>[0])
}

// Lets `waitFor` advance this runner's fake timers.
setFakeTimersApi(jest)
