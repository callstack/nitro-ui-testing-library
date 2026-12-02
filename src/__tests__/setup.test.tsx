// Checks that the setup entries let NitroUI load and render on every runner.
// `render` isn't ported yet, so these tests drive test-renderer directly.
import { Text, TapGestureRecognizer, View } from 'nitro-ui-renderer'
import { act } from 'react'
import { createRoot } from 'test-renderer'

import { FakeTapGestureRecognizer } from '../helpers/gestures'
import { createNativeStub } from '../helpers/native-stub'
import { nitroUIRuntimePath } from '../setup/nitro-packages'

const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
globals.IS_REACT_ACT_ENVIRONMENT = true

test('renders NitroUI components to host elements', async () => {
  const root = createRoot({ textComponentTypes: ['Text'] })

  await act(async () => {
    root.render(
      <View layout={{ padding: 16 }}>
        <Text fontWeight="bold">Hello</Text>
      </View>,
    )
  })

  const [view] = root.container.children
  expect(typeof view === 'object' && view.type).toBe('View')
  const text = root.container.queryAll((node) => node.type === 'Text')[0]
  expect(text?.props.fontWeight).toBe('bold')
  expect(text?.children).toEqual(['Hello'])

  await act(async () => {
    root.unmount()
  })
})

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
