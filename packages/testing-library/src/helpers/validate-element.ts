import type { ElementValidationInfo } from 'test-renderer'

import { HOST_SCROLL_VIEW, HOST_SCROLL_VIEW_CONTENT } from './host-components'

/**
 * Throws the error a device throws when a native view can't go where it's
 * rendered. test-renderer calls it before it creates or updates an element, so
 * it also catches elements that appear after a state change, and error
 * boundaries see the error. On iOS they don't see a misplaced
 * `ScrollViewContent`, see `checkScrollViewContentParent`.
 */
export function validateElement(element: ElementValidationInfo) {
  checkScrollViewChild(element)
  checkScrollViewContentParent(element)
}

/**
 * NitroUI's `ScrollView` accepts only `ScrollViewContent` children, on iOS and
 * Android. Like the device, this doesn't check how many there are.
 */
function checkScrollViewChild({ type, parent }: ElementValidationInfo) {
  if (!isScrollView(parent) || type === HOST_SCROLL_VIEW_CONTENT) return
  // The first sentence is the device's message (NitroUI's Android `ScrollView`).
  throw new Error(
    `ScrollView only accepts ScrollViewContent. Got <${type}>.\n\n` +
      `Move <${type}> into the ScrollView's single ScrollViewContent, and add one if it has none.`,
  )
}

/**
 * On iOS, `ScrollViewContent` throws this message when its parent isn't a
 * `ScrollView`. Android accepts it anywhere, but apps have to work on both.
 * iOS throws it when it applies the layout, so it's reported as an uncaught
 * native error and never reaches React's error boundaries. Here it does.
 */
function checkScrollViewContentParent({ type, parent }: ElementValidationInfo) {
  if (type !== HOST_SCROLL_VIEW_CONTENT || isScrollView(parent)) return
  throw new Error('<ScrollViewContent> must be the direct and only child of <ScrollView>!')
}

function isScrollView(parent: ElementValidationInfo['parent']) {
  return parent?.kind === 'element' && parent.type === HOST_SCROLL_VIEW
}
