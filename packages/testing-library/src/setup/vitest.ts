import './native-globals'

import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'
import { register } from './register'
import '../matchers/vitest-types'

import { afterEach, expect, vi } from 'vitest'

vi.doMock(nitroUIRuntimePath, () => ({}))

register({ afterEach, expect })

setFakeTimersApi(vi)
