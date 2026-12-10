// Which navigation screens are focused, read from the host tree. A stack
// keeps every route mounted and tabs keep visited tabs mounted, but a user
// sees only the focused path, so queries and `userEvent` see only that too.
import type { TestInstance } from 'test-renderer'

import {
  HOST_NAVIGATION_SCREEN,
  HOST_NAVIGATION_STACK,
  HOST_NAVIGATION_TABS,
} from './host-components'

/**
 * Whether `element` is on the focused path: every `NavigationScreen` host it
 * is or is inside is focused in its navigator. Elements outside navigators
 * are always on it.
 */
export function isOnFocusedScreen(element: TestInstance): boolean {
  for (let node: TestInstance | null = element; node != null; node = node.parent) {
    if (node.type === HOST_NAVIGATION_SCREEN && !isScreenFocused(node)) return false
  }

  return true
}

/**
 * Whether a `NavigationScreen` host is the one its navigator shows: the last
 * screen of a stack, whatever its presentation, or the selected tab. A screen
 * with no parent was removed, e.g. popped, so it isn't focused. Screens of
 * other navigators, like the split navigator, count as focused.
 */
export function isScreenFocused(screen: TestInstance): boolean {
  const navigator = screen.parent
  if (navigator == null) return false

  if (navigator.type === HOST_NAVIGATION_STACK) {
    return getNavigatorScreens(navigator).at(-1) === screen
  }

  if (navigator.type === HOST_NAVIGATION_TABS) {
    return getNavigatorScreens(navigator)[navigator.props.selectedIndex] === screen
  }

  return true
}

/** A navigator host's `NavigationScreen` children, in route order. */
export function getNavigatorScreens(navigator: TestInstance): TestInstance[] {
  return navigator.children.filter(
    (child): child is TestInstance =>
      typeof child !== 'string' && child.type === HOST_NAVIGATION_SCREEN,
  )
}
