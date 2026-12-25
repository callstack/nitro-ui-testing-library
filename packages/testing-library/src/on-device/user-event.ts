import { deviceDriver } from 'nitro-ui-testing-library-device-driver'
import type { TestInstance } from 'test-renderer'

import { HOST_TEXT_INPUT } from '../helpers/host-components'
import type { userEvent as simulatedUserEvent } from '../user-event'
import { splitKeys } from '../user-event/split-keys'
import { settle } from './act'

type NativeView = { getFrameInWindow(): { x: number; y: number; width: number; height: number } }
type NativeTextInput = NativeView & { isFocused: boolean }

/** Sends real touches and text input to the app's window. */
export const userEvent: typeof simulatedUserEvent = {
  tap,
  type,
  scrollTo: () => rejectUnsupported('scrollTo'),
  pullToRefresh: () => rejectUnsupported('pullToRefresh'),
}

async function tap(element: TestInstance): Promise<void> {
  const { x, y } = getCenter(element)
  await deviceDriver.tap(x, y)
  await settle()
}

async function type(element: TestInstance, text: string): Promise<void> {
  if (element?.type !== HOST_TEXT_INPUT) {
    throw new Error(
      `type() works only with TextInput elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const input = element.refValue as NativeTextInput
  if (!input.isFocused) await tap(element)
  if (!input.isFocused) return

  for (const key of splitKeys(text)) {
    if (key === '{Backspace}') deviceDriver.deleteBackward()
    else deviceDriver.insertText(key === '{Enter}' ? '\n' : key)
    await settle()
  }
}

function getCenter(element: TestInstance) {
  const view = element?.refValue as NativeView | null | undefined
  if (view == null) {
    throw new Error(`tap() needs a mounted element returned by a query, got: ${String(element)}`)
  }

  const { x, y, width, height } = view.getFrameInWindow()
  if (width === 0 || height === 0) {
    throw new Error(`The "${element.type}" element has no size, so it can't be touched.`)
  }

  return { x: x + width / 2, y: y + height / 2 }
}

async function rejectUnsupported(name: string): Promise<never> {
  throw new Error(`userEvent.${name}() isn't supported on a device yet.`)
}
