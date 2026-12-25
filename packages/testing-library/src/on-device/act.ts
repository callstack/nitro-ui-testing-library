import type { act as simulatedAct } from '../act'

/**
 * Runs `callback`, then waits for React and the native views to finish the
 * work it queued. Updates commit on their own on a device, so this isn't
 * React's `act()`.
 */
export const act: typeof simulatedAct = async (callback) => {
  const result = await callback()
  await settle()
  return result
}

/** Waits for two frames: one for React to commit, one for native callbacks. */
export async function settle() {
  await nextFrame()
  await nextFrame()
}

function nextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0))
  })
}
