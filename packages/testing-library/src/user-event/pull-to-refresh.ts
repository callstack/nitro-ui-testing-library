import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { ListRefreshEvents } from '../helpers/fake-list-view'
import { HOST_LIST_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'
import { scrollTo } from './scroll-to'

export type PullToRefreshOptions = {
  /**
   * How far past the top the user pulls, in points. `0` skips the overscroll
   * and only calls the refresh handler.
   */
  distance?: number
  /** How many scroll events each movement takes, like `scrollTo()`. */
  steps?: number
}

type RefreshableList = ListRefreshEvents & ScrollEvents

/**
 * Roughly how far a user pulls a `UIRefreshControl` before it triggers. Not
 * UIKit's exact threshold, which isn't documented and varies by iOS version.
 */
const DEFAULT_PULL_DISTANCE = 120

/**
 * Pulls a vertical `List` down past its top and releases it, like a user.
 * A list that's scrolled down first scrolls back to the top. The pull then
 * overscrolls to `-distance`, the refresh handler runs, and the list springs
 * back to the top.
 */
export async function pullToRefresh(
  element: TestInstance,
  options: PullToRefreshOptions = {},
): Promise<void> {
  const view = getRefreshableList(element)
  const { distance = DEFAULT_PULL_DISTANCE, steps } = options
  if (!Number.isFinite(distance) || distance < 0) {
    throw new Error('pullToRefresh() expects distance to be a finite number of 0 or more.')
  }

  if (steps !== undefined && (!Number.isSafeInteger(steps) || steps < 1)) {
    throw new Error('pullToRefresh() expects steps to be a positive safe integer.')
  }

  if (isTouchBlocked(element) || element.props.horizontal === true) return

  if (view.testOnly_getScrollOffset().y > 0) {
    await scrollTo(element, { y: 0, steps })
    if (!isStillMounted(element, view)) return
  }

  if (distance > 0) {
    await scrollTo(element, { y: -distance, steps })
    if (!isStillMounted(element, view)) return
  }

  await act(() => view.testOnly_emitRefresh())
  if (distance > 0 && isStillMounted(element, view)) {
    await scrollTo(element, { y: 0, steps })
  }
}

function getRefreshableList(element: TestInstance): RefreshableList {
  if (element?.type !== HOST_LIST_VIEW) {
    throw new Error(
      `pullToRefresh() works only with List elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const view = element.refValue as RefreshableList | null
  if (element.parent == null || view == null || !('testOnly_emitRefresh' in view)) {
    throw new Error('pullToRefresh() could not find a mounted native ListView.')
  }

  return view
}

/** Whether a scroll or refresh handler left the list mounted on the same native view. */
function isStillMounted(element: TestInstance, view: RefreshableList): boolean {
  return element.parent != null && element.refValue === view
}
