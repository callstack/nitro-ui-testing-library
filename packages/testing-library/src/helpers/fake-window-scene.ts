import type { WindowScene } from 'nitro-ui-renderer'

import { withMockNativeFallback } from './native-view'

type TestWindowScene = Pick<
  WindowScene,
  | 'windows'
  | 'initialURLs'
  | 'activationState'
  | 'addOnOpenURLListener'
  | 'addOnActivationStateChangedListener'
>

const noSubscription = { remove() {} }

/**
 * The scene `render()` provides, standing in for the one `registerApp()`
 * passes to a NitroUI root on a device, so `useWindowScene()` works. It's an
 * active foreground scene that opened with no URLs. Opening URLs and
 * activation state changes aren't simulated yet, so its listeners never run.
 * Like Nitro's native getters, its array properties return a new array on
 * each read, so one test can't change what the next one sees.
 */
export const testWindowScene: TestWindowScene = withMockNativeFallback(
  {
    get windows() {
      return []
    },
    get initialURLs() {
      return []
    },
    activationState: 'foreground-active',
    addOnOpenURLListener: () => noSubscription,
    addOnActivationStateChangedListener: () => noSubscription,
  } satisfies TestWindowScene,
  'WindowScene',
)
