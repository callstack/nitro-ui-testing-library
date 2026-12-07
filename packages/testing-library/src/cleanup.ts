import { resetDevice } from './helpers/device-state'
import { clearFocusedTextInput } from './helpers/mock-text-input-ref'
import { clearRenderResult } from './screen'

type CleanupFn = () => Promise<void> | void

const cleanupQueue = new Set<CleanupFn>()

/**
 * Unmounts everything rendered with `render()` and resets the simulated
 * device. Runs after each test automatically.
 */
export async function cleanup() {
  clearRenderResult()
  for (const fn of cleanupQueue) {
    await fn()
  }

  cleanupQueue.clear()
  resetDevice()
  clearFocusedTextInput()
}

export function addToCleanupQueue(fn: CleanupFn) {
  cleanupQueue.add(fn)
}

export function removeFromCleanupQueue(fn: CleanupFn) {
  cleanupQueue.delete(fn)
}
