// Fake timer support for `waitFor`, modeled on DOM Testing Library's
// `jestFakeTimersAreEnabled`. Unlike DOM Testing Library, it doesn't rely on a
// global `jest`: each runner's setup entry registers its own timer API (`jest`
// on Jest and Bun, `vi` on Vitest), so Vitest works without aliasing `jest`.

/** The part of a runner's fake timer API that `waitFor` needs. */
export type FakeTimersApi = {
  advanceTimersByTime(ms: number): unknown
  advanceTimersByTimeAsync?(ms: number): Promise<unknown>
}

let fakeTimersApi: FakeTimersApi | undefined

/** Called by each runner's setup entry. */
export function setFakeTimersApi(api: FakeTimersApi) {
  fakeTimersApi = api
}

/**
 * Whether fake timers are on. Jest's (modern) fakes, Vitest's and Bun's all
 * mark `setTimeout` with a `clock` property (from @sinonjs/fake-timers, or
 * Bun's compatible shim). Jest's legacy fake timers aren't supported.
 */
export function fakeTimersAreEnabled(): boolean {
  return Object.prototype.hasOwnProperty.call(globalThis.setTimeout, 'clock')
}

/** Advances fake timers through the registered runner API. */
export async function advanceFakeTimers(ms: number) {
  const api = fakeTimersApi ?? (globalThis as { jest?: FakeTimersApi }).jest
  if (api == null) {
    throw new Error(
      'Fake timers are on, but no runner timer API is registered. Load the ' +
        'nitro-ui-testing-library setup entry for your test runner.',
    )
  }

  if (api.advanceTimersByTimeAsync) {
    await api.advanceTimersByTimeAsync(ms)
  } else {
    api.advanceTimersByTime(ms)
  }
}

// Captured before any test can install fake timers. Jest and Vitest replace
// the global functions, so these stay real there.
// Hermes has no `setImmediate`.
const realSetTimeout = globalThis.setTimeout
const realSetImmediate =
  globalThis.setImmediate ?? ((callback: () => void) => realSetTimeout(callback, 0))

/** Lets pending promise callbacks run. */
export function flushMicroTasks(): Promise<void> {
  return new Promise((resolve) => realSetImmediate(resolve))
}
