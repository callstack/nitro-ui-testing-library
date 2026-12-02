import { createNativeStub } from './native-stub'

/**
 * A stand-in for a native view, for host elements other than `TextInput`.
 * Unlike a plain native stub, it keeps what's assigned to it and the
 * recognizers passed to `setGestureRecognizers()`, so `userEvent` sees
 * gestures attached through a ref. Anything else falls back to no-op stubs.
 */
export function createNativeView(name: string): object {
  const view: Record<string, unknown> = {
    setGestureRecognizers(recognizers?: unknown[]) {
      view.gestureRecognizers = recognizers
    },
  }
  return new Proxy(view, {
    get(target, prop, receiver) {
      if (prop in target || typeof prop === 'symbol' || prop === 'then') {
        return Reflect.get(target, prop, receiver)
      }
      return createNativeStub(`${name}.${prop}`)
    },
  })
}
