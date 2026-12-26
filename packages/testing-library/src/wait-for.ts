import { act, getIsReactActEnvironment, setReactActEnvironment } from './act'
import { addToCleanupQueue, removeFromCleanupQueue } from './cleanup'
import { copyStackTrace, ErrorWithStack } from './helpers/errors'
import { advanceFakeTimers, fakeTimersAreEnabled, flushMicroTasks } from './helpers/timers'

const DEFAULT_TIMEOUT = 1000
const DEFAULT_INTERVAL = 50

export type WaitForOptions = {
  /** How long to keep retrying, in milliseconds. Defaults to 1000. */
  timeout?: number
  /** How often to retry, in milliseconds. Defaults to 50. */
  interval?: number
  /** Transforms the error thrown on timeout. */
  onTimeout?: (error: Error) => Error
}

type InternalOptions = WaitForOptions & { stackTraceError: Error }

/**
 * Retries `expectation` until it stops throwing, or until `timeout`. Resolves
 * with its result. Works with real timers and with Jest, Vitest or Bun fake
 * timers: with fake timers, it advances them by `interval` between attempts,
 * so timers that keep scheduling new ones can't stop it from timing out.
 */
export function waitFor<T>(
  expectation: () => T | Promise<T>,
  options?: WaitForOptions,
): Promise<T> {
  const stackTraceError = new ErrorWithStack('STACK_TRACE_ERROR', waitFor)
  return waitForWithStack(expectation, { ...options, stackTraceError })
}

/**
 * `waitFor` with a caller-supplied stack trace, for `findBy*` queries: a useful
 * one has to be captured before anything async happens.
 *
 * It turns React's act environment off, since updates that happen while waiting
 * come from timers or promises, not from the test, and flushes the updates the
 * last attempt triggered before turning it back on.
 */
export async function waitForWithStack<T>(
  expectation: () => T | Promise<T>,
  options: InternalOptions,
): Promise<T> {
  const previousActEnvironment = getIsReactActEnvironment()
  setReactActEnvironment(false)
  try {
    const result = await waitForInternal(expectation, options)
    await flushMicroTasks()
    return result
  } finally {
    setReactActEnvironment(previousActEnvironment)
  }
}

function waitForInternal<T>(
  expectation: () => T | Promise<T>,
  {
    timeout = DEFAULT_TIMEOUT,
    interval = DEFAULT_INTERVAL,
    onTimeout,
    stackTraceError,
  }: InternalOptions,
): Promise<T> {
  if (typeof expectation !== 'function') {
    throw new TypeError('Received `expectation` arg must be a function')
  }

  return new Promise<T>((resolve, reject) => {
    let latestErrorForTimeout: unknown
    let finished = false
    let pending = false
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    let intervalId: ReturnType<typeof setInterval> | undefined

    const onCleanup = () => finish({ error: new Error('waitFor was aborted by cleanup') })
    addToCleanupQueue(onCleanup)

    const usingFakeTimers = fakeTimersAreEnabled()
    if (usingFakeTimers) {
      void runWithFakeTimers()
    } else {
      timeoutId = setTimeout(handleTimeout, timeout)
      intervalId = setInterval(checkWithRealTimers, interval)
      check()
    }

    async function runWithFakeTimers() {
      check()
      let remaining = timeout
      while (!finished) {
        if (!fakeTimersAreEnabled()) {
          return fail(
            'Changed from fake timers to real timers while using waitFor. Await all ' +
              'pending work before switching timers.',
          )
        }

        if (remaining <= 0) return handleTimeout()
        remaining -= interval

        /**
         * Not to the next timer: recursive timers in app code could then keep
         * this loop from reaching the timeout.
         */
        await act(() => advanceFakeTimers(interval))
        check()
        await flushMicroTasks()
      }
    }

    function checkWithRealTimers() {
      if (fakeTimersAreEnabled()) {
        return fail(
          'Changed from real timers to fake timers while using waitFor. Await all ' +
            'pending work before switching timers.',
        )
      }

      check()
    }

    function check() {
      if (pending || finished) return
      try {
        const result = expectation()
        if (isPromise(result)) {
          pending = true
          result.then(
            (value) => {
              pending = false
              finish({ result: value })
            },
            (error: unknown) => {
              pending = false
              latestErrorForTimeout = error
            },
          )
        } else {
          finish({ result })
        }
      } catch (error) {
        latestErrorForTimeout = error
      }
    }

    function fail(message: string) {
      const error = new Error(message)
      copyStackTrace(error, stackTraceError)
      finish({ error })
    }

    function handleTimeout() {
      const error = toError(latestErrorForTimeout ?? 'Timed out in waitFor.')
      copyStackTrace(error, stackTraceError)

      let rejection: unknown = error
      if (onTimeout) {
        try {
          rejection = onTimeout(error)
        } catch (onTimeoutError) {
          rejection = onTimeoutError
        }
      }

      finish({ error: rejection })
    }

    function finish(outcome: { result: T } | { error: unknown }) {
      if (finished) return
      finished = true
      removeFromCleanupQueue(onCleanup)
      if (timeoutId != null) clearTimeout(timeoutId)
      if (intervalId != null) clearInterval(intervalId)

      // oxlint-disable-next-line typescript/prefer-promise-reject-errors -- `onTimeout` can throw anything, and it's passed on as is
      if ('error' in outcome) reject(outcome.error)
      else resolve(outcome.result)
    }
  })
}

function isPromise<T>(value: T | Promise<T>): value is Promise<T> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- reads `then` like `await` does
  return typeof (value as { then?: unknown } | null)?.then === 'function'
}

function toError(thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(String(thrown))
}
