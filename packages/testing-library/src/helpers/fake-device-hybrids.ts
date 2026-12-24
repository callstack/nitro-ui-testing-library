import {
  type ColorSchemeName,
  type ColorSchemeOverride,
  getColorScheme,
  setColorSchemeOverride,
  subscribeToDevice,
  updateDevice,
} from './device-state'
import { getFocusedTextInput } from './mock-text-input-ref'

type KeyboardDismissOptions = { animated?: boolean; keepFocus?: boolean }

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

class Keyboard {
  static async dismiss({ keepFocus = false }: KeyboardDismissOptions = {}): Promise<void> {
    if (!keepFocus) getFocusedTextInput()?.blur()
    updateDevice({ keyboardInset: 0 })
  }
}

/** Hybrid class names from nitro-ui-renderer's generated bindings. */
export const fakeDeviceClasses: Record<string, unknown> = {
  'renderer.Appearance': Appearance,
  'renderer.Keyboard': Keyboard,
}
