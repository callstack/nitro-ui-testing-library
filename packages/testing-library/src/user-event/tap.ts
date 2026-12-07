import type { TestInstance } from 'test-renderer'

import {
  FakeLongPressGestureRecognizer,
  FakeTapGestureRecognizer,
  GestureState,
} from '../helpers/gestures'
import { dispatchGesture, setRecognizerState } from './dispatch-gesture'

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
        await setRecognizerState(recognizer, GestureState.Ended, () =>
          recognizer.onTap?.(recognizer, view),
        )
      } else {
        await setRecognizerState(recognizer, GestureState.Began, () =>
          recognizer.onLongPress?.(recognizer, view),
        )
        await setRecognizerState(recognizer, GestureState.Ended, () =>
          recognizer.onLongPress?.(recognizer, view),
        )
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
  return (
    recognizer instanceof FakeLongPressGestureRecognizer &&
    recognizer.minimumPressDuration === 0 &&
    recognizer.numberOfTapsRequired === 0 &&
    recognizer.numberOfTouchesRequired === 1
  )
}
