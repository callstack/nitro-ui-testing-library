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
 */
export const testWindowScene: TestWindowScene = withMockNativeFallback(
  {
    windows: [],
    initialURLs: [],
    activationState: 'foreground-active',
    addOnOpenURLListener: () => noSubscription,
    addOnActivationStateChangedListener: () => noSubscription,
  } satisfies TestWindowScene,
  'WindowScene',
)
