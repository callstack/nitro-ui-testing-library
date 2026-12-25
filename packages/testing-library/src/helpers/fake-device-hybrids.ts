// Plain JS stand-ins for NitroUI's `Appearance`, `Keyboard` and
// `ViewSizeObserver` hybrid objects, backed by the simulated device. Loaded before NitroUI, so they
// must not import it.
import {
  type ColorSchemeName,
  type ColorSchemeOverride,
  getColorScheme,
  setColorSchemeOverride,
  type Size,
  subscribeToDevice,
  updateDevice,
} from './device-state'
import { getFocusedTextInput } from './mock-text-input-ref'

type KeyboardDismissOptions = { animated?: boolean; keepFocus?: boolean }

/** Mirrors `specs/Appearance.nitro.ts`. */
class Appearance {
  getColorScheme(): ColorSchemeName {
    return getColorScheme()
  }

  addOnColorSchemeChangedListener(listener: (colorScheme: ColorSchemeName) => void) {
    return subscribeToDevice('colorScheme', listener)
  }

  setColorScheme(colorScheme: ColorSchemeOverride) {
    setColorSchemeOverride(colorScheme)
  }
}

/** Mirrors `specs/Keyboard.nitro.ts`. */
class Keyboard {
  /** Hides the keyboard and, unless `keepFocus` is set, blurs the focused input. */
  static async dismiss({ keepFocus = false }: KeyboardDismissOptions = {}): Promise<void> {
    if (!keepFocus) getFocusedTextInput()?.blur()
    updateDevice({ keyboardInset: 0 })
  }
}

/** Mirrors `specs/ViewSizeObserver.nitro.ts`. Every view fills the window, so it resizes with it. */
class ViewSizeObserver {
  static subscribe(_view: unknown, listener: (size: Size) => void) {
    return subscribeToDevice('size', listener)
  }
}

/** Hybrid class names from nitro-ui-renderer's generated bindings. */
export const fakeDeviceClasses: Record<string, unknown> = {
  'renderer.Appearance': Appearance,
  'renderer.Keyboard': Keyboard,
  'renderer.ViewSizeObserver': ViewSizeObserver,
}
