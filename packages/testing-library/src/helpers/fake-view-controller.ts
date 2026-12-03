import type { ViewController, ViewRef } from 'nitro-ui-renderer'

import { getDeviceState, subscribeToDevice } from './device-state'
import { withNativeStubFallback } from './native-view'

type DeviceViewController = Pick<
  ViewController,
  | 'keyboardInset'
  | 'addOnKeyboardInsetChangedListener'
  | 'addOnSafeAreaInsetsChangedListener'
  | 'addOnSizeChangedListener'
  | 'addOnKeyPressedListener'
> & { view: Pick<ViewRef, 'safeAreaInsets' | 'getFrame' | 'getFrameInWindow'> }

const noSubscription = { remove() {} }

const rootView: DeviceViewController['view'] = withNativeStubFallback(
  {
    get safeAreaInsets() {
      return getDeviceState().safeAreaInsets
    },
    getFrame: () => getRootFrame(),
    getFrameInWindow: () => getRootFrame(),
  } satisfies DeviceViewController['view'],
  'ViewController.view',
)

/**
 * The view controller `render()` provides, standing in for the one hosting a
 * NitroUI root on a device. Hooks such as `useKeyboardInset()` and
 * `useSafeAreaInsets()` read it. It reports the simulated device's state
 * (`device`), and members it doesn't model, like `present()`, are no-ops.
 */
export const testViewController: DeviceViewController = withNativeStubFallback(
  {
    view: rootView,
    get keyboardInset() {
      return getDeviceState().keyboardInset
    },
    addOnKeyboardInsetChangedListener: (listener) => subscribeToDevice('keyboardInset', listener),
    addOnSafeAreaInsetsChangedListener: (listener) => subscribeToDevice('safeAreaInsets', listener),
    addOnSizeChangedListener: (listener) => subscribeToDevice('size', listener),
    // Hardware keyboard shortcuts aren't simulated yet.
    addOnKeyPressedListener: () => noSubscription,
  } satisfies DeviceViewController,
  'ViewController',
)

/** The root view fills the window. */
function getRootFrame() {
  return { x: 0, y: 0, ...getDeviceState().size }
}
