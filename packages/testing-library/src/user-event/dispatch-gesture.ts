import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { FakeGestureRecognizer, GestureState } from '../helpers/gestures'
import {
  checkOnFocusedScreen,
  findLastIndex,
  getGestureRecognizers,
  hostAncestorsOrSelf,
  isInteractionDisabled,
} from './hit-test'

export type GestureDispatch<R> = {
  /** The calling function, for error messages, e.g. `tap()`. */
  caller: string
  /** The recognizer class to name in errors. */
  recognizerName: string
  /** Whether a recognizer handles this gesture at all. */
  accepts: (recognizer: unknown) => recognizer is R
  /** Runs the gesture on the chosen recognizer. */
  run: (recognizer: R, view: unknown) => Promise<void>
}

type Recognizer = InstanceType<typeof FakeGestureRecognizer> & {
  gestureRecognizerShouldBegin?: (recognizer: never, view: unknown) => boolean
}

/**
 * Runs one gesture the way a touch on `element` would reach it, roughly
 * following native hit testing:
 *
 * - The touch lands on `element`, unless it or an ancestor has
 *   `isUserInteractionEnabled={false}`: then it lands on the parent of the
 *   highest such view, so only recognizers above it can see it.
 * - Recognizers that `accepts` the gesture are tried from the deepest view
 *   up. Disposed ones are detached on a device, so they're ignored. Disabled
 *   ones are skipped, and so are ones whose
 *   `gestureRecognizerShouldBegin` returns `false`. The first one left
 *   runs.
 *
 * Throws when no view in the chain has a recognizer `accepts` takes, enabled
 * or not, or when `element` is on a screen that isn't focused, since that's
 * almost always a mistake in the test.
 */
export async function dispatchGesture<R extends Recognizer>(
  element: TestInstance,
  { caller, recognizerName, accepts, run }: GestureDispatch<R>,
): Promise<void> {
  checkHostElement(element, caller)
  checkOnFocusedScreen(element, caller)

  const chain = hostAncestorsOrSelf(element)
  const blockedAt = findLastIndex(chain, isInteractionDisabled)
  const reachable = chain.slice(blockedAt + 1)

  let found = false
  let foundDisposed = false
  for (const host of reachable) {
    for (const recognizer of getGestureRecognizers(host)) {
      if (!accepts(recognizer)) continue
      if (recognizer.testOnly_isDisposed) {
        foundDisposed = true
        continue
      }

      found = true
      if (!recognizer.isEnabled) continue

      const view = host.refValue
      if (recognizer.gestureRecognizerShouldBegin?.(recognizer as never, view) === false) continue

      recognizer.numberOfTouches = 1
      try {
        await run(recognizer, view)
      } finally {
        recognizer.state = GestureState.Possible
        recognizer.numberOfTouches = 0
      }

      return
    }
  }

  if (!found && blockedAt === -1) {
    throw new Error(
      `${caller} found no ${recognizerName} it could trigger on the "${element.type}" ` +
        'element or its ancestors.' +
        (foundDisposed ? ' Some were disposed, which detaches them.' : ''),
    )
  }
}

/** Moves `recognizer` to `state` and runs its handler inside `act()`. */
export async function setRecognizerState(
  recognizer: { state: number },
  state: number,
  handler: () => void,
): Promise<void> {
  recognizer.state = state
  // Native code ignores what handlers return. Passing a returned promise to
  // `act()` would wait for it, deadlocking when it settles only after the
  // gesture, e.g. an async submit the test resolves later.
  await act(() => {
    handler()
  })
}

function checkHostElement(element: TestInstance, caller: string) {
  if (element == null || typeof element !== 'object' || !('refValue' in element)) {
    throw new Error(`${caller} needs an element returned by a query, got: ${String(element)}`)
  }
}
