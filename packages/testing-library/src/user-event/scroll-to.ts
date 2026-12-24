import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import { HOST_LIST_VIEW, HOST_SCROLL_VIEW } from '../helpers/host-components'
import type { ScrollEvents } from '../helpers/scroll-events'
import { isTouchBlocked } from './hit-test'
import { describeElement, isMounted } from './is-mounted'

export type ScrollToOptions = ({ x: number; y?: never } | { y: number; x?: never }) & {
  steps?: number
}

type ScrollMovement = {
  axis: 'x' | 'y'
  target: number
  steps?: number
  requiresTouch?: boolean
}

type ScrollPan = {
  isEnabled: boolean
  testOnly_isDisposed: boolean
  gestureRecognizerShouldBegin?: (recognizer: ScrollPan, view: unknown) => boolean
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

  if (element.type === HOST_LIST_VIEW) {
    const listAxis = element.props.horizontal === true ? 'x' : 'y'
    if (axis !== listAxis) throw new Error(`scrollTo() expects ${listAxis} for this List.`)
  }

  await moveScrollOffset(element, view, { axis, target, steps })
}

/** Moves a view toward an offset and reports whether the movement completed. */
export async function moveScrollOffset(
  element: TestInstance,
  view: ScrollEvents,
  { axis, target, steps = DEFAULT_SCROLL_STEPS, requiresTouch = true }: ScrollMovement,
): Promise<boolean> {
  if (!canMove() || (requiresTouch && !canBeginDrag(view))) return false

  const start = view.testOnly_getScrollOffset()[axis]
  if (start === target) return true

  for (let step = 1; step <= steps; step++) {
    const progress = step / steps
    const next = step === steps ? target : start * (1 - progress) + target * progress
    const offset = view.testOnly_getScrollOffset()
    if (offset[axis] === next) continue
    await act(() => view.testOnly_emitScroll({ contentOffset: { ...offset, [axis]: next } }))
    if (!canMove()) return false
  }

  return true

  function canMove(): boolean {
    return (
      isMounted(element) &&
      element.refValue === view &&
      (!requiresTouch || (!isTouchBlocked(element) && isDragEnabled(view)))
    )
  }
}

/**
 * A `ScrollView` scrolls by its `panGestureRecognizer`. While it's disabled or
 * disposed, drags don't scroll it, on iOS and Android alike. `ListView` has no
 * such recognizer.
 */
function isDragEnabled(view: ScrollEvents): boolean {
  const pan = getScrollPan(view)
  return pan == null || (pan.isEnabled && !pan.testOnly_isDisposed)
}

/** A drag starts only if the pan's `gestureRecognizerShouldBegin` allows it. */
function canBeginDrag(view: ScrollEvents): boolean {
  const pan = getScrollPan(view)
  return pan?.gestureRecognizerShouldBegin?.(pan, view) !== false
}

function getScrollPan(
  view: ScrollEvents & { panGestureRecognizer?: ScrollPan },
): ScrollPan | undefined {
  return 'panGestureRecognizer' in view ? view.panGestureRecognizer : undefined
}

function getScrollView(element: TestInstance): ScrollEvents {
  if (element?.type !== HOST_LIST_VIEW && element?.type !== HOST_SCROLL_VIEW) {
    throw new Error(
      `scrollTo() works only with List and ScrollView elements, got: ${describeElement(element)}`,
    )
  }

  const view = element.refValue
  if (!isMounted(element) || !hasScrollEvents(view)) {
    throw new Error('scrollTo() could not find a mounted native ListView or ScrollView.')
  }

  return view
}

function hasScrollEvents(view: object | null): view is ScrollEvents {
  return view != null && 'testOnly_emitScroll' in view
}
