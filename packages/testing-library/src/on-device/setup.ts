import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  fn,
  it,
  spyOn,
  test,
} from 'nitro-ui-harness'

import { matchers } from '../matchers'
import { addMatchers } from './add-matchers'
import { cleanup } from './cleanup'
import { installMessageChannel } from './message-channel'

Object.assign(globalThis, {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest: { fn, spyOn },
  test,
})

installMessageChannel()
addMatchers(matchers)
afterEach(cleanup)
