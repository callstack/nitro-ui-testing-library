import { Appearance } from 'nitro-ui-renderer'

import type { device as simulatedDevice, DeviceOptions } from '../device'
import { act } from './act'

/**
 * A real device decides its own size, insets and keyboard, so only the color
 * scheme can change, through the app's override.
 */
export const device: typeof simulatedDevice = {
  setColorScheme: (colorScheme) => act(() => Appearance.setColorScheme(colorScheme)),
  setKeyboardInset: () => rejectSimulation('device.setKeyboardInset()'),
  setSafeAreaInsets: () => rejectSimulation('device.setSafeAreaInsets()'),
  setSize: () => rejectSimulation('device.setSize()'),
}

/** Applies `render()`'s `device` option. */
export async function applyDeviceOptions({ colorScheme, ...simulated }: DeviceOptions) {
  for (const [name, value] of Object.entries(simulated)) {
    if (value !== undefined) await rejectSimulation(`render()'s device.${name} option`)
  }

  if (colorScheme !== undefined) await device.setColorScheme(colorScheme)
}

async function rejectSimulation(name: string): Promise<never> {
  throw new Error(`${name} needs a simulated device, and this test runs on a real one.`)
}
