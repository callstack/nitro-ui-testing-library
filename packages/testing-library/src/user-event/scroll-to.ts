import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { HOST_SCROLL_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'

export type ScrollToOptions = ({ x: number; y?: never } | { y: number; x?: never }) & {
  steps?: number
}

const DEFAULT_SCROLL_STEPS = 3

/** Drags from the current offset to an absolute offset on one axis. */
export async function scrollTo(element: TestInstance, options: ScrollToOptions): Promise<void> {
  const view = getScrollView(element)
  const axis = options.x === undefined ? 'y' : 'x'
  const target = options[axis]
  if (
    target === undefined ||
    !Number.isFinite(target) ||
    (axis === 'x' && options.y !== undefined)
  ) {
    throw new Error('scrollTo() expects exactly one finite offset, x or y.')
  }

  const { steps = DEFAULT_SCROLL_STEPS } = options
  if (!Number.isSafeInteger(steps) || steps < 1) {
    throw new Error('scrollTo() expects steps to be a positive safe integer.')
  }

  if (isTouchBlocked(element)) return

  const start = view.testOnly_getScrollOffset()[axis]
  if (start === target) return

  for (let step = 1; step <= steps; step++) {
    if (element.parent == null || element.refValue !== view) return
    const progress = step / steps
    const next = step === steps ? target : start * (1 - progress) + target * progress
    const offset = view.testOnly_getScrollOffset()
    if (offset[axis] === next) continue
    await act(() => view.testOnly_emitScroll({ contentOffset: { ...offset, [axis]: next } }))
  }
}

function getScrollView(element: TestInstance): ScrollEvents {
  if (element?.type !== HOST_SCROLL_VIEW) {
    throw new Error(
      `scrollTo() works only with ScrollView elements, got: ${element?.type ?? String(element)}`,
    )
  }

  const view = element.refValue as ScrollEvents | null
  if (element.parent == null || view == null || !('testOnly_emitScroll' in view)) {
    throw new Error('scrollTo() could not find a mounted native ScrollView.')
  }

  return view
}
