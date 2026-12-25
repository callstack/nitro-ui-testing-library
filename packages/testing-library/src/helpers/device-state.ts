// The simulated device's state: what `device` changes and the fake view
// controller, `Appearance` and `Keyboard` report. Loaded before NitroUI (by
// the fake hybrid classes), so it must not import it.

export type ColorSchemeName = 'light' | 'dark'
export type ColorSchemeOverride = ColorSchemeName | 'auto'
export type EdgeInsets = { top: number; right: number; bottom: number; left: number }
export type Size = { width: number; height: number }
export type Point = { x: number; y: number }
export type Frame = Point & Size

export type DeviceState = {
  /** The docked keyboard's height above the safe area, in points. */
  keyboardInset: number
  safeAreaInsets: EdgeInsets
  /** The window's size, in points. */
  size: Size
  /** The system color scheme. The app can override it with `Appearance.setColorScheme()`. */
  colorScheme: ColorSchemeName
}

type Subscription = { remove(): void }
type Listeners = { [Key in keyof DeviceState]: Set<(value: DeviceState[Key]) => void> }

/**
 * A portrait iPhone 17 (402 × 874 points), with its Dynamic Island and home indicator
 * insets, no keyboard and a light system theme.
 */
const DEFAULT_STATE: DeviceState = {
  keyboardInset: 0,
  safeAreaInsets: { top: 62, right: 0, bottom: 34, left: 0 },
  size: { width: 402, height: 874 },
  colorScheme: 'light',
}

let state: DeviceState = { ...DEFAULT_STATE }
let colorSchemeOverride: ColorSchemeOverride = 'auto'

const listeners: Listeners = {
  keyboardInset: new Set(),
  safeAreaInsets: new Set(),
  size: new Set(),
  colorScheme: new Set(),
}

export function getDeviceState(): Readonly<DeviceState> {
  return state
}

/**
 * The frame every view reports. No layout runs under test, so each view fills
 * the window: its size is a real number, and follows `device.setSize()`.
 */
export function getViewFrame(): Frame {
  return { x: 0, y: 0, ...state.size }
}

/** Where every simulated touch is: the center of the window, so inside every view. */
export function getTouchLocation(): Point {
  return { x: state.size.width / 2, y: state.size.height / 2 }
}

/** The scheme the app uses: its override, or the system scheme with `'auto'`. */
export function getColorScheme(): ColorSchemeName {
  return colorSchemeOverride === 'auto' ? state.colorScheme : colorSchemeOverride
}

/**
 * Applies `changes` and notifies the listeners of each value that changed, as
 * the native side does. Values equal to the current ones notify nobody.
 */
export function updateDevice(changes: Partial<DeviceState>) {
  const colorSchemeBefore = getColorScheme()
  const previous = state
  state = { ...state, ...changes }

  if (state.keyboardInset !== previous.keyboardInset) {
    emit(listeners.keyboardInset, state.keyboardInset)
  }

  if (!sameInsets(state.safeAreaInsets, previous.safeAreaInsets)) {
    emit(listeners.safeAreaInsets, state.safeAreaInsets)
  }

  if (state.size.width !== previous.size.width || state.size.height !== previous.size.height) {
    emit(listeners.size, state.size)
  }

  if (getColorScheme() !== colorSchemeBefore) emit(listeners.colorScheme, getColorScheme())
}

/** What `Appearance.setColorScheme()` does: forces a scheme, or follows the system with `'auto'`. */
export function setColorSchemeOverride(override: ColorSchemeOverride) {
  const before = getColorScheme()
  colorSchemeOverride = override
  if (getColorScheme() !== before) emit(listeners.colorScheme, getColorScheme())
}

export function subscribeToDevice<Key extends keyof DeviceState>(
  key: Key,
  listener: (value: DeviceState[Key]) => void,
): Subscription {
  const set = listeners[key] as Set<(value: DeviceState[Key]) => void>
  set.add(listener)
  return { remove: () => void set.delete(listener) }
}

/** Restores the defaults without notifying anyone, between tests. */
export function resetDevice() {
  state = { ...DEFAULT_STATE }
  colorSchemeOverride = 'auto'
}

function emit<T>(set: Set<(value: T) => void>, value: T) {
  const currentListeners = [...set]
  for (const listener of currentListeners) listener(value)
}

function sameInsets(a: EdgeInsets, b: EdgeInsets): boolean {
  return a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left
}
