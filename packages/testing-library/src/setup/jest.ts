import './native-globals'

import { setFakeTimersApi } from '../helpers/timers'
import { nitroUIRuntimePath } from './nitro-packages'

jest.doMock(nitroUIRuntimePath, () => ({}))

setFakeTimersApi(jest)
