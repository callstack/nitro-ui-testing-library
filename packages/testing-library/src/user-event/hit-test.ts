// Where a touch on an element lands, roughly following native hit testing.
import type { TestInstance } from 'test-renderer'

import { isOnFocusedScreen } from '../helpers/focused-screen'
import { isMounted } from './is-mounted'

/** Whether `isUserInteractionEnabled={false}` keeps touches from `element`. */
export function isTouchBlocked(element: TestInstance): boolean {
  return hostAncestorsOrSelf(element).some(isInteractionDisabled)
}

/**
 * Throws when `element` is on a navigation screen that isn't focused, or was
 * removed with its screen. No touch can reach it, and using it is almost always a stale reference kept from
 * before navigating.
 */
export function checkOnFocusedScreen(element: TestInstance, caller: string) {
  if (isOnFocusedScreen(element)) return
  if (!isMounted(element)) {
    throw new Error(
      `${caller} can't reach the "${element.type}" element: it's no longer mounted, e.g. its screen was popped. ` +
        'Query it again.',
    )
  }

  throw new Error(
    `${caller} can't reach the "${element.type}" element: it's on a screen that isn't focused. ` +
      'Was it queried before navigating? Query it again on the focused screen.',
  )
}

/** `element` and its host ancestors, deepest first, without the root container. */
export function hostAncestorsOrSelf(element: TestInstance): TestInstance[] {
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
export function getGestureRecognizers(host: TestInstance): unknown[] {
  if (host.props.gestureRecognizers !== undefined) return host.props.gestureRecognizers ?? []
  const view = host.refValue as { testOnly_attachedGestureRecognizers?: unknown[] } | null
  if (view == null || !('testOnly_attachedGestureRecognizers' in view)) return []
  return view.testOnly_attachedGestureRecognizers ?? []
}

export function isInteractionDisabled(host: TestInstance): boolean {
  if (host.props.isUserInteractionEnabled !== undefined) {
    return host.props.isUserInteractionEnabled === false
  }

  const view = host.refValue as { isUserInteractionEnabled?: boolean } | null
  return (
    view != null && 'isUserInteractionEnabled' in view && view.isUserInteractionEnabled === false
  )
}

export function findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index--) {
    if (predicate(items[index]!)) return index
  }

  return -1
}
