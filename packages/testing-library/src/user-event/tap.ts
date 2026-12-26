import type { TestInstance } from 'test-renderer'

import { FakeLongPressGestureRecognizer, FakeTapGestureRecognizer } from '../helpers/gestures'
import { collectTouch, runTouch, type TouchRecognizer, type TouchRole } from './touch-arbiter'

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

  const isPressWithoutHold =
    recognizer instanceof FakeLongPressGestureRecognizer &&
    recognizer.minimumPressDuration === 0 &&
    recognizer.numberOfTapsRequired === 0 &&
    recognizer.numberOfTouchesRequired === 1
  return isPressWithoutHold ? 'press' : 'fails-on-up'
}

function checkHostElement(element: TestInstance) {
  if (element == null || typeof element !== 'object' || !('refValue' in element)) {
    throw new Error(`tap() needs an element returned by a query, got: ${String(element)}`)
  }
}
