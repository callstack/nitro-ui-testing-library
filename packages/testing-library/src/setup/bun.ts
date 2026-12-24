import './native-globals'

import { reactPlugins } from '../helpers/format'
import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'
import '../matchers/bun-types'

import { afterEach, expect, jest, mock } from 'bun:test'

void mock.module(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

const supportsSnapshotSerializers = Bun.semver.satisfies(Bun.version, '>=1.5.0')
if (supportsSnapshotSerializers) {
  for (const plugin of reactPlugins) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Bun types a narrower printer config, but passes pretty-format's plugins a full one
    expect.addSnapshotSerializer(plugin as Parameters<typeof expect.addSnapshotSerializer>[0])
  }
}

setFakeTimersApi(jest)
