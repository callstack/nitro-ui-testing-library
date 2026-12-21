import type { TestInstance } from 'test-renderer'

import { act } from '../act'
import type { TabSelectionEvents } from '../helpers/fake-navigation-hybrids'
import { getNavigatorScreens, isOnFocusedScreen } from '../helpers/focused-screen'
import { HOST_NAVIGATION_TABS } from '../helpers/host-components'
import { matches, type TextMatch, type TextMatchOptions } from '../matches'
import { getRenderResult } from '../screen'

type Tab = { tabs: TestInstance; index: number; title: string | undefined }

/**
 * Taps the tab titled `title` in a native tab bar, like a user. The title is
 * the screen's `options.title`, or its route name, matched like a `*ByText`
 * query. Only tab bars on the focused path count.
 *
 * Selecting the tab that's already selected does what the navigator does
 * (React Navigation's `jumpTo`). Throws when no visible tab matches, listing
 * the visible titles, and when several do. When matching tabs sit in tab bars
 * nested in one another, the innermost tab bar wins, like `goBack()`'s stack.
 */
export async function selectTab(title: TextMatch, options?: TextMatchOptions): Promise<void> {
  const visibleTabs = getVisibleTabs()
  const matching = keepInnermostTabBar(
    visibleTabs.filter((tab) => matches(title, tab.title, options)),
  )
  if (matching.length === 0) {
    throw new Error(
      `selectTab() found no tab with title: ${String(title)}\n\n` +
        (visibleTabs.length === 0
          ? 'No tab bar is visible.'
          : `Visible tabs: ${formatTitles(visibleTabs)}`),
    )
  }

  if (matching.length > 1) {
    throw new Error(
      `selectTab() found multiple tabs with title: ${String(title)}\n\n` +
        `Matching tabs: ${formatTitles(matching)}`,
    )
  }

  const [{ tabs, index }] = matching as [Tab]
  const events = getTabSelectionEvents(tabs)
  await act(() => events.testOnly_emitTabSelected(index))
}

/** The tabs of every `NavigationTabs` host on the focused path, in tree order. */
function getVisibleTabs(): Tab[] {
  const container = getRenderResult()?.container
  const tabBars =
    container?.queryAll((node) => node.type === HOST_NAVIGATION_TABS && isOnFocusedScreen(node)) ??
    []
  return tabBars.flatMap((tabs) =>
    getNavigatorScreens(tabs).map((screen, index) => ({ tabs, index, title: screen.props.title })),
  )
}

/**
 * When the matching tabs span tab bars that are nested in one another, keeps
 * only those of the innermost one. Tab bars side by side stay ambiguous.
 */
function keepInnermostTabBar(matching: Tab[]): Tab[] {
  const innermost = matching.reduce<Tab | undefined>(
    (deepest, tab) =>
      deepest === undefined || getDepth(tab.tabs) > getDepth(deepest.tabs) ? tab : deepest,
    undefined,
  )
  if (innermost === undefined) return matching

  const nested = matching.every(
    (tab) => tab.tabs === innermost.tabs || isAncestor(tab.tabs, innermost.tabs),
  )
  return nested ? matching.filter((tab) => tab.tabs === innermost.tabs) : matching
}

function getTabSelectionEvents(tabs: TestInstance): TabSelectionEvents {
  const fake: Partial<TabSelectionEvents> | null | undefined = tabs.props.tabs
  if (fake?.testOnly_emitTabSelected === undefined) {
    throw new Error('selectTab() could not find the native NavigationTabs.')
  }

  return fake as TabSelectionEvents
}

function formatTitles(tabs: Tab[]): string {
  return tabs.map((tab) => JSON.stringify(tab.title ?? '')).join(', ')
}

function isAncestor(ancestor: TestInstance, element: TestInstance): boolean {
  for (let node = element.parent; node != null; node = node.parent) {
    if (node === ancestor) return true
  }

  return false
}

function getDepth(element: TestInstance): number {
  let depth = 0
  for (let node = element.parent; node != null; node = node.parent) depth++
  return depth
}
