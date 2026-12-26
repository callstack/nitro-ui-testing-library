// Checks that the setup entries let NitroUI load on every runner.
import { GestureRecognizerState, TapGestureRecognizer } from 'nitro-ui-renderer'

import { FakeTapGestureRecognizer, GestureState } from '../helpers/gestures'
import { createNativeStub } from '../helpers/native-stub'
import { nitroUIRuntimePath } from '../setup/nitro-packages'

test('replaces nitro-ui-runtime with an empty module', async () => {
  // The real module exports this and swaps the runner's timers for Hermes ones.
  const runtime = await import(nitroUIRuntimePath)
  expect(Object.keys(runtime)).not.toContain('addConsoleWarningAndErrorListener')
  await new Promise((resolve) => setTimeout(resolve, 0))
})

test('gesture recognizers keep the handlers apps assign', () => {
  const onTap = jest.fn()
  const tap = new TapGestureRecognizer()
  tap.onTap = onTap

  expect(tap).toBeInstanceOf(FakeTapGestureRecognizer)
  expect(tap.isEnabled).toBe(true)
  expect(tap.numberOfTapsRequired).toBe(1)
  expect(tap.onTap).toBe(onTap)
})

test("gesture states match NitroUI's", () => {
  expect(GestureRecognizerState).toMatchObject(GestureState)
})

test('native stubs accept any chain of calls', () => {
  const view = createNativeStub('View')

  expect(() => view.animate!({ opacity: 0 }).startAnimation!()).not.toThrow()
  expect(new view.Child!().value!.then).toBeUndefined()
  expect(String(view.layer)).toBe('[NativeStub View.layer]')
})
