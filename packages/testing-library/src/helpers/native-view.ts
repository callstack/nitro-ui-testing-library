import { HOST_SCROLL_VIEW } from './host-components'
import { createNativeStub } from './native-stub'
import { createScrollEvents } from './scroll-events'

/**
 * A stand-in for a native view, for host elements other than `TextInput`.
 * Unlike a plain native stub, it keeps what's assigned to it and the
 * recognizers passed to `setGestureRecognizers()`, so `userEvent` sees
 * gestures attached through a ref. `ScrollView` also keeps its scroll callback.
 * Anything else falls back to no-op stubs.
 */
export function createNativeView(type: string): object {
  const view: Record<string, unknown> = {
    setGestureRecognizers(recognizers?: unknown[]) {
      view.gestureRecognizers = recognizers
    },
  }

  if (type === HOST_SCROLL_VIEW) Object.assign(view, createScrollEvents())
  return withNativeStubFallback(view, `View(${type})`)
}

/**
 * Wraps `target` so members it doesn't define return no-op native stubs,
 * letting a partial fake stand in for a whole native object.
 */
export function withNativeStubFallback<T extends object>(target: T, name: string): T {
  return new Proxy(target, {
    get(target, prop, receiver) {
      if (prop in target || typeof prop === 'symbol' || prop === 'then') {
        return Reflect.get(target, prop, receiver)
      }

      return createNativeStub(`${name}.${prop}`)
    },
  })
}
