import { getWindowFrame } from './device-state'
import { FakePanGestureRecognizer } from './gestures'
import { HOST_SCROLL_VIEW } from './host-components'
import { createNativeStub } from './native-stub'
import { createScrollEvents } from './scroll-events'

const recognizersOwnedByScrollViews = new WeakSet()

export function createMockViewRef(type: string): object {
  return withMockNativeFallback(createViewTarget(), `View(${type})`)
}

export function createMockScrollViewRef(): object {
  const panGestureRecognizer = new FakePanGestureRecognizer()
  recognizersOwnedByScrollViews.add(panGestureRecognizer)
  const view = Object.assign(createViewTarget(), createScrollEvents(), { panGestureRecognizer })
  return withMockNativeFallback(view, `View(${HOST_SCROLL_VIEW})`)
}

function createViewTarget(): Record<string, unknown> {
  const view: Record<string, unknown> = {
    getFrame: getWindowFrame,
    getFrameInWindow: getWindowFrame,
    setGestureRecognizers(recognizers?: unknown[]) {
      checkAttachableRecognizers(recognizers)
      view.testOnly_attachedGestureRecognizers = recognizers
    },
  }

  return view
}

// External fact: `setGestureRecognizers()` throws for this recognizer on iOS and Android, because
// it would take scrolling away from the scroll view.
export function checkAttachableRecognizers(recognizers: unknown[] | undefined): void {
  if (recognizers?.some(isScrollPanRecognizer)) {
    throw new Error("A scroll view's panGestureRecognizer cannot be attached to a view.")
  }
}

function isScrollPanRecognizer(recognizer: unknown): boolean {
  return (
    typeof recognizer === 'object' &&
    recognizer !== null &&
    recognizersOwnedByScrollViews.has(recognizer)
  )
}

export function withMockNativeFallback<T extends object>(target: T, name: string): T {
  return new Proxy(target, {
    get(target, prop, receiver) {
      if (prop in target || typeof prop === 'symbol' || prop === 'then') {
        // oxlint-disable-next-line quality/no-reflect-get -- a proxy forwards any member unchanged
        return Reflect.get(target, prop, receiver)
      }

      return createNativeStub(`${name}.${prop}`)
    },
  })
}
