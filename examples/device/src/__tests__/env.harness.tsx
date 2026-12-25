import 'nitro-ui-testing-library/harness-setup'
import { Env } from 'nitro-ui-testing-library'

test('knows that tests run on a device', () => {
  expect(Env.runner).toBe('device')
})
