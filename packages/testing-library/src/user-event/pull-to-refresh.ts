import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { ListRefreshEvents } from '../helpers/fake-list-view'
import { HOST_LIST_VIEW } from '../helpers/host-components'
import { isTouchBlocked } from './hit-test'

/** Triggers the refresh control on a vertical `List`. */
export async function pullToRefresh(element: TestInstance): Promise<void> {
  if (element?.type !== HOST_LIST_VIEW) {
    throw new Error(
      `pullToRefresh() works only with List elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const view = element.refValue as ListRefreshEvents | null
  if (element.parent == null || view == null || !('emitRefresh' in view)) {
    throw new Error('pullToRefresh() could not find a mounted native ListView.')
  }

  if (isTouchBlocked(element)) return

  await act(() => view.emitRefresh())
}
