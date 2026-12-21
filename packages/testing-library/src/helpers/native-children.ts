import type { TestInstance } from 'test-renderer'

import { HOST_SCROLL_VIEW, HOST_SCROLL_VIEW_CONTENT } from './host-components'

/**
 * Throws the error a device throws when a native view gets a child it doesn't
 * accept. test-renderer appends any child, so `render()` and `rerender()`
 * check the tree once they finish instead.
 *
 * NitroUI's `ScrollView` accepts only `ScrollViewContent` children, on iOS and
 * Android. Like the device, it doesn't check how many there are.
 */
export function checkNativeChildren(container: TestInstance) {
  for (const scrollView of container.queryAll(isScrollView)) {
    const child = scrollView.children.find((child) => !isScrollViewContent(child))
    if (child !== undefined) throw new Error(formatScrollViewChildMessage(child))
  }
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
