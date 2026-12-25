type CleanupFn = () => Promise<void> | void

const cleanupQueue = new Set<CleanupFn>()

export function addToCleanupQueue(fn: CleanupFn) {
  cleanupQueue.add(fn)
}

export function removeFromCleanupQueue(fn: CleanupFn) {
  cleanupQueue.delete(fn)
}

export async function runCleanupQueue() {
  for (const fn of cleanupQueue) {
    await fn()
  }

  cleanupQueue.clear()
}
