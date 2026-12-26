import type { ViewController, ViewRef } from 'nitro-ui-renderer'

import { getDeviceState, subscribeToDevice } from './device-state'
import { withMockNativeFallback } from './native-view'

type DeviceViewController = Pick<
  ViewController,
  | 'keyboardInset'
  | 'addOnKeyboardInsetChangedListener'
  | 'addOnSafeAreaInsetsChangedListener'
  | 'addOnSizeChangedListener'
  | 'addOnKeyPressedListener'
> & { view: Pick<ViewRef, 'safeAreaInsets' | 'getFrame' | 'getFrameInWindow'> }

const noSubscription = { remove() {} }

const rootView: DeviceViewController['view'] = withMockNativeFallback(
  {
    get safeAreaInsets() {
      return getDeviceState().safeAreaInsets
    },
    getFrame: () => getWindowFrame(),
    getFrameInWindow: () => getWindowFrame(),
  } satisfies DeviceViewController['view'],
  'ViewController.view',
)

export const testViewController: DeviceViewController = withMockNativeFallback(
  {
    view: rootView,
    get keyboardInset() {
      return getDeviceState().keyboardInset
    },
    addOnKeyboardInsetChangedListener: (listener) => subscribeToDevice('keyboardInset', listener),
    addOnSafeAreaInsetsChangedListener: (listener) => subscribeToDevice('safeAreaInsets', listener),
    addOnSizeChangedListener: (listener) => subscribeToDevice('size', listener),
    addOnKeyPressedListener: () => noSubscription,
  } satisfies DeviceViewController,
  'ViewController',
)

function getWindowFrame() {
  return { x: 0, y: 0, ...getDeviceState().size }
}
