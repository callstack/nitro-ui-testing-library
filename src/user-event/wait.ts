import { act } from '../act'
import { advanceFakeTimers, fakeTimersAreEnabled } from '../helpers/timers'

/**
 * Lets `ms` pass inside `act()`: advances fake timers when they're on,
 * otherwise waits in real time. App timers due in that time run, as they
 * would while a finger is held down on a device.
 */
export async function wait(ms: number): Promise<void> {
  if (ms <= 0) return
  if (fakeTimersAreEnabled()) {
    await act(() => advanceFakeTimers(ms))
  } else {
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))
  }
}
