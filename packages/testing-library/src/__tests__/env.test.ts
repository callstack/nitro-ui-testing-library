import { Env } from '..'

test('knows that tests run in a JavaScript runner', () => {
  expect(Env.runner).toBe('js')
})
