export type ColorSchemeName = 'light' | 'dark'
export type ColorSchemeOverride = ColorSchemeName | 'auto'
export type EdgeInsets = { top: number; right: number; bottom: number; left: number }
export type Size = { width: number; height: number }
export type Point = { x: number; y: number }
export type Frame = Point & Size

export type DeviceState = {
  keyboardInset: number
  safeAreaInsets: EdgeInsets
  size: Size
  colorScheme: ColorSchemeName
}

type Subscription = { remove(): void }
type Listeners = { [Key in keyof DeviceState]: Set<(value: DeviceState[Key]) => void> }

const PORTRAIT_IPHONE_17: DeviceState = {
  keyboardInset: 0,
  safeAreaInsets: { top: 62, right: 0, bottom: 34, left: 0 },
  size: { width: 402, height: 874 },
  colorScheme: 'light',
}

let state: DeviceState = { ...PORTRAIT_IPHONE_17 }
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

export function getWindowFrame(): Frame {
  return { x: 0, y: 0, ...state.size }
}

export function getWindowCenter(): Point {
  return { x: state.size.width / 2, y: state.size.height / 2 }
}

export function getColorScheme(): ColorSchemeName {
  return colorSchemeOverride === 'auto' ? state.colorScheme : colorSchemeOverride
}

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

export function resetDevice() {
  state = { ...PORTRAIT_IPHONE_17 }
  colorSchemeOverride = 'auto'
}

function emit<T>(set: Set<(value: T) => void>, value: T) {
  const currentListeners = [...set]
  for (const listener of currentListeners) listener(value)
}

function sameInsets(a: EdgeInsets, b: EdgeInsets): boolean {
  return a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left
}
