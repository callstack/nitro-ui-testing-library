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

export const testWindowScene: TestWindowScene = withMockNativeFallback(
  {
    // External fact: Nitro's native getters return a new array on each read.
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
