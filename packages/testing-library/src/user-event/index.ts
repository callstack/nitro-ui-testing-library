import { tap } from './tap'
import { type } from './type'

/**
 * Simulates what a user does on a device. Gestures run the recognizers a real
 * touch would reach, and typing goes through the native `TextInput`, so app
 * code gets the same callbacks it gets on a device.
 */
export const userEvent = {
  tap,
  type,
}
