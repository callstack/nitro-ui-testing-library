// View controllers that report the simulated device. Loaded before NitroUI
// (by the fake navigation screens), so NitroUI is only imported for types.
import type { ViewController, ViewRef } from 'nitro-ui-renderer'

import { getDeviceState, type Size, subscribeToDevice } from './device-state'
import { withMockNativeFallback } from './native-view'

type Frame = { x: number; y: number; width: number; height: number }

export type DeviceViewController = Pick<
  ViewController,
  | 'keyboardInset'
  | 'addOnKeyboardInsetChangedListener'
  | 'addOnSafeAreaInsetsChangedListener'
  | 'addOnSizeChangedListener'
  | 'addOnKeyPressedListener'
> & { view: Pick<ViewRef, 'safeAreaInsets' | 'getFrame' | 'getFrameInWindow'> }

const noSubscription = { remove() {} }

/**
 * The view controller `render()` provides, standing in for the one hosting a
 * NitroUI root on a device. Hooks such as `useKeyboardInset()` and
 * `useSafeAreaInsets()` read it.
 */
export const testViewController = createDeviceViewController('ViewController')

/**
 * Creates a view controller that reports the simulated device's state
 * (`device`). Its view fills the window: `getFrame()` returns the device size,
 * and the same object while the size doesn't change. Members it doesn't model,
 * like `present()`, are no-ops.
 */
export function createDeviceViewController(name: string): DeviceViewController {
  const getFrame = createFrameGetter()
  const view: DeviceViewController['view'] = withMockNativeFallback(
    {
      get safeAreaInsets() {
        return getDeviceState().safeAreaInsets
      },
      getFrame,
      getFrameInWindow: getFrame,
    } satisfies DeviceViewController['view'],
    `${name}.view`,
  )

  return withMockNativeFallback(
    {
      view,
      get keyboardInset() {
        return getDeviceState().keyboardInset
      },
      addOnKeyboardInsetChangedListener: (listener) => subscribeToDevice('keyboardInset', listener),
      addOnSafeAreaInsetsChangedListener: (listener) =>
        subscribeToDevice('safeAreaInsets', listener),
      addOnSizeChangedListener: (listener) => subscribeToDevice('size', listener),
      // Hardware keyboard shortcuts aren't simulated yet.
      addOnKeyPressedListener: () => noSubscription,
    } satisfies DeviceViewController,
    name,
  )
}

/**
 * Returns the window's frame, keeping the same object while the size doesn't
 * change, so `useSyncExternalStore` snapshots built from it stay stable.
 */
function createFrameGetter(): () => Frame {
  let frame: Frame | undefined
  return () => {
    const { size } = getDeviceState()
    if (frame === undefined || !sameSize(frame, size)) frame = { x: 0, y: 0, ...size }
    return frame
  }
}

function sameSize(frame: Frame, size: Size): boolean {
  return frame.width === size.width && frame.height === size.height
}
