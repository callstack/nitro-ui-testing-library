import type { ScrollEvent } from 'nitro-ui-renderer'
import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { HOST_LIST_VIEW, HOST_SCROLL_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'

type ScrollOptions = { offset: ScrollEvent['contentOffset'] }

/** Sends one native `onScroll` event to a `List` or `ScrollView` at `offset`. */
export async function scroll(
  element: TestInstance,
  { offset: { x, y } }: ScrollOptions,
): Promise<void> {
  if (element?.type !== HOST_LIST_VIEW && element?.type !== HOST_SCROLL_VIEW) {
    throw new Error(
      `scroll() works only with List and ScrollView elements, got: ${element?.type ?? String(element)}`,
    )
  }
  const view = element.refValue as ScrollEvents | null
  if (element.parent == null || view == null || !('testOnly_emitScroll' in view)) {
    throw new Error('scroll() could not find a mounted native ListView or ScrollView.')
  }
  if (isTouchBlocked(element)) return

  await act(() => view.testOnly_emitScroll({ contentOffset: { x, y } }))
}
