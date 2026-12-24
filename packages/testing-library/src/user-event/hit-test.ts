// Where a touch on an element lands, roughly following native hit testing.
import type { TestInstance } from 'test-renderer'

import type { TouchRecognizer } from './touch-arbiter'

type GestureProps = { gestureRecognizers?: TouchRecognizer[] | null }
type GestureView = { testOnly_attachedGestureRecognizers?: TouchRecognizer[] }

/** Whether `isUserInteractionEnabled={false}` keeps touches from `element`. */
export function isTouchBlocked(element: TestInstance): boolean {
  return hostAncestorsOrSelf(element).some(isInteractionDisabled)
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
export function getGestureRecognizers(host: TestInstance): TouchRecognizer[] {
  const { gestureRecognizers }: GestureProps = host.props
  if (gestureRecognizers !== undefined) return gestureRecognizers ?? []
  const view: GestureView | null = host.refValue
  if (view == null || !('testOnly_attachedGestureRecognizers' in view)) return []
  return view.testOnly_attachedGestureRecognizers ?? []
}

export function isInteractionDisabled(host: TestInstance): boolean {
  if (host.props.isUserInteractionEnabled !== undefined) {
    return host.props.isUserInteractionEnabled === false
  }

  const view: { isUserInteractionEnabled?: boolean } | null = host.refValue
  return (
    view != null && 'isUserInteractionEnabled' in view && view.isUserInteractionEnabled === false
  )
}

export function findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index--) {
    // oxlint-disable-next-line typescript/no-non-null-assertion -- the loop keeps `index` in bounds
    if (predicate(items[index]!)) return index
  }

  return -1
}
