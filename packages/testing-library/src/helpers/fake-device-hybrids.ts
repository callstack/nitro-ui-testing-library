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

// oxlint-disable-next-line unicorn/no-static-only-class -- NitroUI's `Keyboard` is a class with only a static method
class Keyboard {
  static async dismiss({ keepFocus = false }: KeyboardDismissOptions = {}): Promise<void> {
    if (!keepFocus) getFocusedTextInput()?.blur()
    updateDevice({ keyboardInset: 0 })
  }
}

export const fakeDeviceClasses: Record<string, unknown> = {
  'renderer.Appearance': Appearance,
  'renderer.Keyboard': Keyboard,
}
