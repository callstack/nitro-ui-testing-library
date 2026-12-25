import { getViewFrame } from './device-state'
import { FakePanGestureRecognizer } from './gestures'
import { HOST_SCROLL_VIEW } from './host-components'
import { createNativeStub } from './native-stub'
import { createScrollEvents } from './scroll-events'

/** Each `ScrollView`'s own `panGestureRecognizer`, which no other view can take. */
const scrollPanRecognizers = new WeakSet()

/**
 * A stand-in for a native view with shared gesture handling.
 * Unlike a plain native stub, it keeps what's assigned to it and the
 * recognizers passed to `setGestureRecognizers()`, so `userEvent` sees
 * gestures attached through a ref. Its frame fills the window.
 * Anything else falls back to no-op stubs.
 */
export function createMockViewRef(type: string): object {
  return withMockNativeFallback(createViewTarget(), `View(${type})`)
}

/**
 * A native view that also tracks its scroll offset and callback. Its
 * `panGestureRecognizer` is one recognizer for the view's lifetime, so apps
 * can compare it with `===` in gesture relations. Disabling it stops
 * `scrollTo()`, as it stops drags on a device.
 */
export function createMockScrollViewRef(): object {
  const panGestureRecognizer = new FakePanGestureRecognizer()
  scrollPanRecognizers.add(panGestureRecognizer)
  const view = Object.assign(createViewTarget(), createScrollEvents(), { panGestureRecognizer })
  return withMockNativeFallback(view, `View(${HOST_SCROLL_VIEW})`)
}

function createViewTarget(): Record<string, unknown> {
  const view: Record<string, unknown> = {
    getFrame: getViewFrame,
    getFrameInWindow: getViewFrame,
    setGestureRecognizers(recognizers?: unknown[]) {
      checkAttachableRecognizers(recognizers)
      view.testOnly_attachedGestureRecognizers = recognizers
    },
  }

  return view
}

/**
 * Throws when `recognizers` holds a scroll view's `panGestureRecognizer`, as
 * `setGestureRecognizers()` does on both platforms, since attaching it would
 * take scrolling away from the scroll view. The `gestureRecognizers` prop
 * isn't checked: test-renderer never runs NitroUI's prop setters.
 */
export function checkAttachableRecognizers(recognizers: unknown[] | undefined): void {
  if (recognizers?.some(isScrollPanRecognizer)) {
    throw new Error("A scroll view's panGestureRecognizer cannot be attached to a view.")
  }
}

function isScrollPanRecognizer(recognizer: unknown): boolean {
  return (
    typeof recognizer === 'object' && recognizer !== null && scrollPanRecognizers.has(recognizer)
  )
}

/**
 * Wraps `target` so members it doesn't define return no-op native stubs,
 * letting a partial fake stand in for a whole native object.
 */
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
