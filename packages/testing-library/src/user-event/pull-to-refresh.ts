import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { ListRefreshEvents } from '../helpers/fake-list-view'
import { HOST_LIST_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'
import { describeElement, isMounted } from './is-mounted'
import { moveScrollOffset } from './scroll-to'

export type PullToRefreshOptions = {
  /**
   * How far past the top the user pulls, in points. Defaults to 120.
   * `0` skips the overscroll: the handler runs once the list is at the top.
   */
  distance?: number
  /** How many scroll events each movement takes, like `scrollTo()`. */
  steps?: number
}

type RefreshableList = ListRefreshEvents & ScrollEvents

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
  checkPullOptions(distance, steps)
  if (isTouchBlocked(element) || element.props.horizontal === true) return

  if (view.testOnly_getScrollOffset().y > 0) {
    const reachedTop = await moveScrollOffset(element, view, { axis: 'y', target: 0, steps })
    if (!reachedTop) return
  }

  const finishedPull =
    distance === 0 ||
    (await moveScrollOffset(element, view, { axis: 'y', target: -distance, steps }))
  if (finishedPull && isMounted(element) && element.refValue === view && !isTouchBlocked(element)) {
    await act(() => view.testOnly_emitRefresh())
  }

  if (distance > 0) {
    await moveScrollOffset(element, view, { axis: 'y', target: 0, steps, requiresTouch: false })
  }
}

function checkPullOptions(distance: number, steps: number | undefined) {
  if (!Number.isFinite(distance) || distance < 0) {
    throw new Error('pullToRefresh() expects distance to be a finite number of 0 or more.')
  }

  if (steps !== undefined && (!Number.isSafeInteger(steps) || steps < 1)) {
    throw new Error('pullToRefresh() expects steps to be a positive safe integer.')
  }
}

function getRefreshableList(element: TestInstance): RefreshableList {
  if (element?.type !== HOST_LIST_VIEW) {
    throw new Error(
      `pullToRefresh() works only with List elements, got: ${describeElement(element)}`,
    )
  }

  const view = element.refValue
  if (!isMounted(element) || !isRefreshableList(view)) {
    throw new Error('pullToRefresh() could not find a mounted native ListView.')
  }

  return view
}

function isRefreshableList(view: object | null): view is RefreshableList {
  return view != null && 'testOnly_emitRefresh' in view
}
