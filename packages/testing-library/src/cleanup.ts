import { runCleanupQueue } from './cleanup-queue'
import { resetDevice } from './helpers/device-state'
import { clearFocusedTextInput } from './helpers/mock-text-input-ref'
import { clearRenderResult } from './screen'

/**
 * Unmounts everything rendered with `render()` and resets the simulated
 * device. Runs after each test automatically.
 */
export async function cleanup() {
  clearRenderResult()
  await runCleanupQueue()
  resetDevice()
  clearFocusedTextInput()
}
