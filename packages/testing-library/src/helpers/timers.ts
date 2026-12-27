export type FakeTimersApi = {
  advanceTimersByTime(ms: number): void
  // oxlint-disable-next-line quality/no-unknown-returns -- runners resolve with different values, and nothing reads them
  advanceTimersByTimeAsync?(ms: number): Promise<unknown>
}

let fakeTimersApi: FakeTimersApi | undefined

export function setFakeTimersApi(api: FakeTimersApi) {
  fakeTimersApi = api
}

// External fact: the fake timers of Jest, Vitest and Bun put a `clock` property on `setTimeout`.
// Jest's legacy fake timers don't.
export function fakeTimersAreEnabled(): boolean {
  return Object.hasOwn(globalThis.setTimeout, 'clock')
}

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

// External fact: the fake timers of Jest and Vitest replace the global `setImmediate`, so a later
// read would get one that never runs by itself.
const realSetImmediate = globalThis.setImmediate

export function flushMicroTasks(): Promise<void> {
  return new Promise((resolve) => realSetImmediate(resolve))
}
