import { scroll } from './scroll'
import { scrollTo } from './scroll-to'
import { tap } from './tap'
import { type } from './type'

export type { ScrollToOptions } from './scroll-to'

/**
 * Simulates what a user does on a device. Gestures run the recognizers a real
 * touch would reach. Typing and scrolling go through native view callbacks.
 */
export const userEvent = {
  tap,
  type,
  scroll,
  scrollTo,
}
