import type { TestInstance } from 'test-renderer'

import { FakeLongPressGestureRecognizer, GestureState } from '../helpers/gestures'
import { dispatchGesture, setRecognizerState } from './dispatch-gesture'
import { wait } from './wait'

export type LongPressOptions = {
  /**
   * How long to hold, in milliseconds. Defaults to the recognizer's
   * `minimumPressDuration`. Recognizers that need a longer hold don't fire.
   */
  duration?: number
}

/**
 * Presses and holds `element` with one finger, then lifts it. Runs the
 * closest `LongPressGestureRecognizer`: `onLongPress` gets `Began` once the
 * recognizer's `minimumPressDuration` has passed, and `Ended` on release.
 *
 * Waits in real time, or advances fake timers when they're on. Does nothing
 * or throws in the same cases as `tap()`.
 */
export async function longPress(
  element: TestInstance,
  { duration }: LongPressOptions = {},
): Promise<void> {
  await dispatchGesture(element, {
    caller: 'longPress()',
    recognizerName: 'LongPressGestureRecognizer',
    accepts: isLongPress,
    canBegin: (recognizer) =>
      duration === undefined || recognizer.minimumPressDuration * 1000 <= duration,
    run: (recognizer, view) =>
      runLongPress(recognizer, view, duration ?? recognizer.minimumPressDuration * 1000),
  })
}

export function isLongPress(recognizer: unknown): recognizer is FakeLongPressGestureRecognizer {
  return (
    recognizer instanceof FakeLongPressGestureRecognizer &&
    recognizer.numberOfTapsRequired === 0 &&
    recognizer.numberOfTouchesRequired === 1
  )
}

export async function runLongPress(
  recognizer: FakeLongPressGestureRecognizer,
  view: unknown,
  holdMs: number,
) {
  const beginAfter = recognizer.minimumPressDuration * 1000
  await wait(beginAfter)
  await setRecognizerState(recognizer, GestureState.Began, () =>
    recognizer.onLongPress?.(recognizer, view),
  )
  await wait(holdMs - beginAfter)
  await setRecognizerState(recognizer, GestureState.Ended, () =>
    recognizer.onLongPress?.(recognizer, view),
  )
}
