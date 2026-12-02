import type { TestInstance } from 'test-renderer'

import { FakePanGestureRecognizer, GestureState } from '../helpers/gestures'
import { dispatchGesture, setRecognizerState } from './dispatch-gesture'
import { wait } from './wait'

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
          await setRecognizerState(recognizer, state, () => recognizer.onPan?.(recognizer, view))
        }
        await setRecognizerState(recognizer, GestureState.Ended, () =>
          recognizer.onPan?.(recognizer, view),
        )
      } finally {
        recognizer.currentTranslation = { x: 0, y: 0 }
        recognizer.currentVelocity = { x: 0, y: 0 }
      }
    },
  })
}

function acceptsPan(recognizer: unknown): recognizer is FakePanGestureRecognizer {
  return (
    recognizer instanceof FakePanGestureRecognizer &&
    recognizer.minimumNumberOfTouches <= 1 &&
    recognizer.maximumNumberOfTouches >= 1
  )
}

function scale(point: Point, factor: number): Point {
  return { x: point.x * factor, y: point.y * factor }
}
