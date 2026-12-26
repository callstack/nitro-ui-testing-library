import { act } from './act'
import {
  type ColorSchemeName,
  type DeviceState,
  type EdgeInsets,
  type Size,
  updateDevice,
} from './helpers/device-state'

/** The device a test starts on, for `render(element, { device })`. Unset values keep their defaults. */
export type DeviceOptions = {
  /** The docked keyboard's height above the safe area, in points. Defaults to 0. */
  keyboardInset?: number
  /**
   * Safe-area insets, in points. Defaults to a portrait iPhone 17's: 62 at the
   * top, 34 at the bottom. Replaces the defaults: unset edges are 0.
   */
  safeAreaInsets?: Partial<EdgeInsets>
  /** The system color scheme. Defaults to `'light'`. */
  colorScheme?: ColorSchemeName
  /** The window's size, in points. Defaults to 402 × 874, a portrait iPhone 17. */
  size?: Size
}

export type Device = {
  /** Shows the keyboard at `inset` points above the safe area, or hides it with 0. */
  setKeyboardInset: (inset: number) => Promise<void>
  /** Sets the safe-area insets. Unset edges are 0, e.g. `{}` for a device with none. */
  setSafeAreaInsets: (insets: Partial<EdgeInsets>) => Promise<void>
  /** Sets the system color scheme. An app override from `Appearance.setColorScheme()` still wins. */
  setColorScheme: (colorScheme: ColorSchemeName) => Promise<void>
  /** Resizes the window, e.g. for rotation or split view. */
  setSize: (size: Size) => Promise<void>
}

/**
 * Simulates changes around the app: the keyboard, safe areas, the system color
 * scheme and the window size. Each setter updates what NitroUI reports
 * (`useKeyboardInset()`, `useSafeAreaInsets()`, `useColorScheme()`, the view
 * controller's listeners) and runs the listeners inside `act()`.
 *
 * The device resets to its defaults after each test.
 */
export const device: Device = {
  setKeyboardInset: async (inset) => change({ keyboardInset: checkPoints('inset', inset) }),
  setSafeAreaInsets: async (insets) => change({ safeAreaInsets: toInsets(insets) }),
  setColorScheme: async (colorScheme) => change({ colorScheme }),
  setSize: async (size) => change({ size: toSize(size) }),
}

/** Applies `render()`'s `device` option before the first render. */
export async function applyDeviceOptions(options: DeviceOptions) {
  const changes: Partial<DeviceState> = {}
  if (options.keyboardInset !== undefined) {
    changes.keyboardInset = checkPoints('keyboardInset', options.keyboardInset)
  }

  if (options.safeAreaInsets !== undefined)
    changes.safeAreaInsets = toInsets(options.safeAreaInsets)
  if (options.colorScheme !== undefined) changes.colorScheme = options.colorScheme
  if (options.size !== undefined) changes.size = toSize(options.size)
  await change(changes)
}

async function change(changes: Partial<DeviceState>) {
  await act(() => updateDevice(changes))
}

function toInsets({ top = 0, right = 0, bottom = 0, left = 0 }: Partial<EdgeInsets>): EdgeInsets {
  return {
    top: checkPoints('top', top),
    right: checkPoints('right', right),
    bottom: checkPoints('bottom', bottom),
    left: checkPoints('left', left),
  }
}

function toSize({ width, height }: Size): Size {
  return { width: checkPoints('width', width), height: checkPoints('height', height) }
}

function checkPoints(name: string, value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative number of points, got: ${value}`)
  }

  return value
}
