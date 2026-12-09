import { pullToRefresh } from './pull-to-refresh'
import { scrollTo } from './scroll-to'
import { tap } from './tap'
import { type } from './type'

export type { PullToRefreshOptions } from './pull-to-refresh'
export type { ScrollToOptions } from './scroll-to'

/**
 * Simulates what a user does on a device. Gestures run the recognizers a real
 * touch would reach. Typing, scrolling and pull-to-refresh simulate native view callbacks.
 */
export const userEvent = {
  tap,
  type,
  scrollTo,
  pullToRefresh,
}
