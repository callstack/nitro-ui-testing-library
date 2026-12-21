// Adapted from React Native Testing Library's `act`.
import * as React from 'react'

import { checkNativeChildren } from './helpers/native-children'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

/**
 * Runs `callback` inside React's `act()` and flushes all resulting updates.
 * Always async: `await act(() => ...)`. Then throws, like a device, if a
 * native view got a child it doesn't accept.
 */
export async function act<T>(callback: () => T | Promise<T>): Promise<T> {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    const result = await React.act(async () => await callback())
    checkNativeChildren()
    return result
  } finally {
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous
  }
}

export function getIsReactActEnvironment() {
  return globalThis.IS_REACT_ACT_ENVIRONMENT
}

export function setReactActEnvironment(value: boolean | undefined) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = value
}
