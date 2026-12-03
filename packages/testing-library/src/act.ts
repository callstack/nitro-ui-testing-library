// Adapted from React Native Testing Library's `act`.
import * as React from 'react'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

/**
 * Runs `callback` inside React's `act()` and flushes all resulting updates.
 * Always async: `await act(() => ...)`.
 */
export async function act<T>(callback: () => T | Promise<T>): Promise<T> {
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  try {
    return await React.act(async () => await callback())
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
