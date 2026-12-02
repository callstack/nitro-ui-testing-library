import { clearRenderResult } from './screen'

type CleanupFn = () => Promise<void> | void

const cleanupQueue = new Set<CleanupFn>()

/** Unmounts everything rendered with `render()`. Runs after each test automatically. */
export async function cleanup() {
  clearRenderResult()
  for (const fn of cleanupQueue) {
    await fn()
  }
  cleanupQueue.clear()
}

export function addToCleanupQueue(fn: CleanupFn) {
  cleanupQueue.add(fn)
}

export function removeFromCleanupQueue(fn: CleanupFn) {
  cleanupQueue.delete(fn)
}
