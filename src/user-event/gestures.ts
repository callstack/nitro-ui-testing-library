import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import {
  FakeLongPressGestureRecognizer,
  FakePanGestureRecognizer,
  FakeTapGestureRecognizer,
  GestureState,
} from '../helpers/gestures'
import { dispatchGesture } from './dispatch-gesture'
import { wait } from './wait'

export type LongPressOptions = {
  /**
   * How long to hold, in milliseconds. Defaults to the recognizer's
   * `minimumPressDuration`. Recognizers that need a longer hold don't fire.
   */
  duration?: number
}

export type PanOptions = {
  /** How far the finger moves, in points. */
  translation: { x: number; y: number }
  /** How long the drag takes, in milliseconds. Defaults to 100. */
  duration?: number
  /** How many moves the drag is split into, each reported as a change. Defaults to 5. */
  steps?: number
}

type Point = { x: number; y: number }

const DEFAULT_PAN_DURATION = 100
const DEFAULT_PAN_STEPS = 5

/**
 * Taps `element` once with one finger. Runs the recognizer a real tap would:
 * the closest one, on `element` or an ancestor, that's either a
 * `TapGestureRecognizer` needing one tap and one touch, or a
 * `LongPressGestureRecognizer` with `minimumPressDuration = 0` (NitroUI's
 * pressable pattern), which gets `Began` and then `Ended`.
 *
 * Does nothing when the recognizers are disabled, refuse to begin, or are
 * blocked by `isUserInteractionEnabled={false}`. Throws when `element` and
 * its ancestors have no recognizer a tap could trigger.
 */
export async function tap(element: TestInstance): Promise<void> {
  await dispatchGesture(element, {
    caller: 'tap()',
    recognizerName: 'TapGestureRecognizer',
    accepts: acceptsTap,
    run: async (recognizer, view) => {
      if (recognizer instanceof FakeTapGestureRecognizer) {
        await setState(recognizer, GestureState.Ended, () => recognizer.onTap?.(recognizer, view))
      } else {
        await runLongPress(recognizer, view, 0)
      }
    },
  })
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

/**
 * Drags one finger across `element` by `translation`. Runs the closest
 * `PanGestureRecognizer`: `onPan` gets `Began` on the first move, `Changed`
 * on each later one and `Ended` on release. During the drag, the
 * recognizer's `translation()` reports the distance moved so far and
 * `velocity()` the drag's average speed.
 *
 * Waits in real time, or advances fake timers when they're on. Does nothing
 * or throws in the same cases as `tap()`.
 */
export async function pan(element: TestInstance, options: PanOptions): Promise<void> {
  const { translation, duration = DEFAULT_PAN_DURATION, steps = DEFAULT_PAN_STEPS } = options
  if (!Number.isInteger(steps) || steps < 1) {
    throw new Error(`pan() needs \`steps\` to be a positive integer, got: ${steps}`)
  }

  await dispatchGesture(element, {
    caller: 'pan()',
    recognizerName: 'PanGestureRecognizer',
    accepts: acceptsPan,
    run: async (recognizer, view) => {
      const seconds = duration / 1000
      const velocity =
        seconds > 0 ? { x: translation.x / seconds, y: translation.y / seconds } : { x: 0, y: 0 }

      try {
        for (let step = 1; step <= steps; step++) {
          await wait(duration / steps)
          recognizer.currentTranslation = scale(translation, step / steps)
          recognizer.currentVelocity = velocity
          const state = step === 1 ? GestureState.Began : GestureState.Changed
          await setState(recognizer, state, () => recognizer.onPan?.(recognizer, view))
        }
        await setState(recognizer, GestureState.Ended, () => recognizer.onPan?.(recognizer, view))
      } finally {
        recognizer.currentTranslation = { x: 0, y: 0 }
        recognizer.currentVelocity = { x: 0, y: 0 }
      }
    },
  })
}

function acceptsTap(
  recognizer: unknown,
): recognizer is FakeTapGestureRecognizer | FakeLongPressGestureRecognizer {
  if (recognizer instanceof FakeTapGestureRecognizer) {
    return recognizer.numberOfTapsRequired === 1 && recognizer.numberOfTouchesRequired === 1
  }
  // A quick tap begins and ends a long press that needs no hold.
  return isLongPress(recognizer) && recognizer.minimumPressDuration === 0
}

function isLongPress(recognizer: unknown): recognizer is FakeLongPressGestureRecognizer {
  return (
    recognizer instanceof FakeLongPressGestureRecognizer &&
    recognizer.numberOfTapsRequired === 0 &&
    recognizer.numberOfTouchesRequired === 1
  )
}

function acceptsPan(recognizer: unknown): recognizer is FakePanGestureRecognizer {
  return (
    recognizer instanceof FakePanGestureRecognizer &&
    recognizer.minimumNumberOfTouches <= 1 &&
    recognizer.maximumNumberOfTouches >= 1
  )
}

async function runLongPress(
  recognizer: FakeLongPressGestureRecognizer,
  view: unknown,
  holdMs: number,
) {
  const beginAfter = recognizer.minimumPressDuration * 1000
  await wait(beginAfter)
  await setState(recognizer, GestureState.Began, () => recognizer.onLongPress?.(recognizer, view))
  await wait(holdMs - beginAfter)
  await setState(recognizer, GestureState.Ended, () => recognizer.onLongPress?.(recognizer, view))
}

/** Moves `recognizer` to `state` and runs its handler inside `act()`. */
async function setState(
  recognizer: { state: number },
  state: number,
  handler: () => void,
): Promise<void> {
  recognizer.state = state
  await act(handler)
}

function scale(point: Point, factor: number): Point {
  return { x: point.x * factor, y: point.y * factor }
}
