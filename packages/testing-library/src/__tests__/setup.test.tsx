// Checks that the setup entries let NitroUI load on every runner.
import { TapGestureRecognizer, View } from 'nitro-ui-renderer'

import { render, screen } from '..'
import { FakeTapGestureRecognizer } from '../helpers/gestures'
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

test('native stubs accept any chain of calls', () => {
  const view = createNativeStub('View')

  expect(() => view.animate({ opacity: 0 }).startAnimation()).not.toThrow()
  expect(new view.Child().value.then).toBeUndefined()
  expect(String(view.layer)).toBe('[NativeStub View.layer]')
})

// Bun's inline snapshots pass when the expected JSX matches, even if the setup
// printed raw JSON, so a passing snapshot doesn't prove the serializer is
// registered. A mismatch prints the received value in the format the setup
// chose. The probe's failed snapshot shows in Bun's summary but not in its
// exit code. Jest and Vitest have no such leniency and no way to survive a
// failed snapshot, so they skip it.
const testOnBun = typeof Bun === 'undefined' ? test.skip : test

testOnBun('the Bun setup prints toJSON() snapshots as JSX', async () => {
  await render(<View />)

  let message = ''
  try {
    expect(screen.toJSON()).toMatchInlineSnapshot(`"not the snapshot"`)
  } catch (error) {
    message = String(error)
  }

  expect(message).toContain('<View')
  expect(message).not.toContain('$$typeof')
})
