import type { TestInstance } from 'test-renderer'

import { HOST_SCROLL_VIEW, HOST_SCROLL_VIEW_CONTENT } from './host-components'

/** Containers of the trees rendered with `render()` that are still mounted. */
const mountedContainers = new Set<TestInstance>()

/**
 * Throws the error a device throws when a native view gets a child it doesn't
 * accept. test-renderer appends any child, so this checks the mounted trees
 * after each `act()` instead of on every append.
 *
 * NitroUI's `ScrollView` accepts only `ScrollViewContent` children, on iOS and
 * Android. Like the device, it doesn't check how many there are.
 */
export function checkNativeChildren() {
  for (const container of mountedContainers) {
    for (const scrollView of container.queryAll(isScrollView)) {
      const child = scrollView.children.find((child) => !isScrollViewContent(child))
      if (child === undefined) continue
      // Report a tree once, so later updates in the test don't throw again.
      // `rerender()` tracks it again.
      mountedContainers.delete(container)
      throw new Error(formatScrollViewChildMessage(child))
    }
  }
}

export function trackMountedContainer(container: TestInstance) {
  mountedContainers.add(container)
}

export function untrackMountedContainer(container: TestInstance) {
  mountedContainers.delete(container)
}

function isScrollView(instance: TestInstance) {
  return instance.type === HOST_SCROLL_VIEW
}

function isScrollViewContent(child: TestInstance | string) {
  return typeof child !== 'string' && child.type === HOST_SCROLL_VIEW_CONTENT
}

function formatScrollViewChildMessage(child: TestInstance | string) {
  const type = typeof child === 'string' ? 'text' : `<${child.type}>`
  // The first sentence is the device's message (NitroUI's Android `ScrollView`).
  return (
    `ScrollView only accepts ScrollViewContent. Got ${type}.\n\n` +
    'Wrap the children of the ScrollView in a single ScrollViewContent.'
  )
}
