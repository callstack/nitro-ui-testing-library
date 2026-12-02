import type { TestInstance } from 'test-renderer'

import { FakeGestureRecognizer, GestureState } from '../helpers/gestures'

export type GestureDispatch<R> = {
  /** The calling function, for error messages, e.g. `tap()`. */
  caller: string
  /** The recognizer class to name in errors. */
  recognizerName: string
  /** Whether a recognizer handles this gesture at all. */
  accepts: (recognizer: unknown) => recognizer is R
  /** Whether this particular gesture can begin it, e.g. a long enough hold. */
  canBegin?: (recognizer: R) => boolean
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
 *   up. Disabled ones are skipped, and so are ones `canBegin` rejects or
 *   whose `gestureRecognizerShouldBegin` returns `false`. The first one left
 *   runs.
 *
 * Throws when no view in the chain has a recognizer `accepts` takes, enabled
 * or not, since that's almost always a mistake in the test.
 */
export async function dispatchGesture<R extends Recognizer>(
  element: TestInstance,
  { caller, recognizerName, accepts, canBegin, run }: GestureDispatch<R>,
): Promise<void> {
  checkHostElement(element, caller)

  const chain = hostAncestorsOrSelf(element)
  const blockedAt = findLastIndex(chain, isInteractionDisabled)
  const reachable = chain.slice(blockedAt + 1)

  let found = false
  for (const host of reachable) {
    for (const recognizer of getGestureRecognizers(host)) {
      if (!accepts(recognizer)) continue
      found = true
      if (!recognizer.isEnabled || canBegin?.(recognizer) === false) continue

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
        'element or its ancestors.',
    )
  }
}

/** Whether `isUserInteractionEnabled={false}` keeps touches from `element`. */
export function isTouchBlocked(element: TestInstance): boolean {
  return hostAncestorsOrSelf(element).some(isInteractionDisabled)
}

function checkHostElement(element: TestInstance, caller: string) {
  if (element == null || typeof element !== 'object' || !('refValue' in element)) {
    throw new Error(`${caller} needs an element returned by a query, got: ${String(element)}`)
  }
}

/** `element` and its host ancestors, deepest first, without the root container. */
function hostAncestorsOrSelf(element: TestInstance): TestInstance[] {
  const chain: TestInstance[] = []
  for (
    let node: TestInstance | null = element;
    node != null && node.type !== '';
    node = node.parent
  ) {
    chain.push(node)
  }
  return chain
}

/** Recognizers from the `gestureRecognizers` prop, or attached through the ref. */
function getGestureRecognizers(host: TestInstance): unknown[] {
  if (host.props.gestureRecognizers !== undefined) return host.props.gestureRecognizers ?? []
  const view = host.refValue as { gestureRecognizers?: unknown[] } | null
  return (view != null && 'gestureRecognizers' in view && view.gestureRecognizers) || []
}

function isInteractionDisabled(host: TestInstance): boolean {
  if (host.props.isUserInteractionEnabled !== undefined) {
    return host.props.isUserInteractionEnabled === false
  }
  const view = host.refValue as { isUserInteractionEnabled?: boolean } | null
  return (
    view != null && 'isUserInteractionEnabled' in view && view.isUserInteractionEnabled === false
  )
}

function findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index--) {
    if (predicate(items[index]!)) return index
  }
  return -1
}
