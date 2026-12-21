import type { TestInstance } from 'test-renderer'

import { FakeLongPressGestureRecognizer, FakeTapGestureRecognizer } from '../helpers/gestures'
import { collectTouch, runTouch, type TouchRecognizer, type TouchRole } from './touch-arbiter'

/**
 * Taps `element` once with one finger. It runs the recognizers a real tap
 * would, following NitroUI's rules for which gestures win (`runTouch`): a
 * `TapGestureRecognizer` needing one tap and one touch gets `Ended`, and a
 * `LongPressGestureRecognizer` with `minimumPressDuration = 0` (NitroUI's
 * pressable pattern) gets `Began` and then `Ended`. Without gesture
 * relations, the innermost one wins, except that a press begins on touch
 * down, before any tap recognizes.
 *
 * Does nothing when the recognizers are disabled, refuse to begin, lose to
 * another one, or are blocked by `isUserInteractionEnabled={false}`. Throws
 * when `element` and its ancestors have no recognizer a tap could trigger.
 */
export async function tap(element: TestInstance): Promise<void> {
  checkHostElement(element)
  const touch = collectTouch(element, roleInTap)
  if (!touch.canRun && !touch.blocked) {
    throw new Error(
      `tap() found no TapGestureRecognizer it could trigger on the "${element.type}" ` +
        'element or its ancestors.' +
        (touch.skippedDisposed ? ' Some were disposed, which detaches them.' : ''),
    )
  }

  await runTouch(touch, (recognizer, view) => {
    if (recognizer instanceof FakeTapGestureRecognizer) recognizer.onTap?.(recognizer, view)
    else if (recognizer instanceof FakeLongPressGestureRecognizer) {
      recognizer.onLongPress?.(recognizer, view)
    }
  })
}

function roleInTap(recognizer: TouchRecognizer): TouchRole {
  if (recognizer instanceof FakeTapGestureRecognizer) {
    if (recognizer.numberOfTouchesRequired !== 1) return 'fails-on-up'
    if (recognizer.numberOfTapsRequired === 1) return 'tap'
    return recognizer.numberOfTapsRequired > 1 ? 'fails-later' : 'fails-on-up'
  }

  // A quick tap begins and ends a long press that needs no hold.
  const isPress =
    recognizer instanceof FakeLongPressGestureRecognizer &&
    recognizer.minimumPressDuration === 0 &&
    recognizer.numberOfTapsRequired === 0 &&
    recognizer.numberOfTouchesRequired === 1
  return isPress ? 'press' : 'fails-on-up'
}

function checkHostElement(element: TestInstance) {
  if (element == null || typeof element !== 'object' || !('refValue' in element)) {
    throw new Error(`tap() needs an element returned by a query, got: ${String(element)}`)
  }
}
