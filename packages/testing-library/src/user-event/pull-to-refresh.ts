import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { ListRefreshEvents } from '../helpers/fake-list-view'
import { HOST_LIST_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'
import { scrollTo } from './scroll-to'

/**
 * Triggers the refresh control on a vertical `List`. Like a user, it first
 * scrolls a list that's scrolled down back to the top, then pulls.
 */
export async function pullToRefresh(element: TestInstance): Promise<void> {
  if (element?.type !== HOST_LIST_VIEW) {
    throw new Error(
      `pullToRefresh() works only with List elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const view = element.refValue as (ListRefreshEvents & ScrollEvents) | null
  if (element.parent == null || view == null || !('emitRefresh' in view)) {
    throw new Error('pullToRefresh() could not find a mounted native ListView.')
  }

  if (isTouchBlocked(element)) return

  if (element.props.horizontal !== true && view.testOnly_getScrollOffset().y > 0) {
    await scrollTo(element, { y: 0 })
    // A scroll handler can unmount the list or replace its native view.
    if (element.parent == null || element.refValue !== view) return
  }

  await act(() => view.emitRefresh())
}
