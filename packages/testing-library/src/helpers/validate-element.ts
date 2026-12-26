import type { ElementValidationInfo } from 'test-renderer'

import { HOST_SCROLL_VIEW, HOST_SCROLL_VIEW_CONTENT } from './host-components'

/**
 * Throws the error a device throws when a native view can't go where it's
 * rendered. test-renderer calls it before it creates or updates an element, so
 * it also catches elements that appear after a state change, and error
 * boundaries see the error. On iOS they don't see a misplaced
 * `ScrollViewContent`, which iOS throws when it applies the
 * layout, as an uncaught native error.
 */
export function validateElement(element: ElementValidationInfo) {
  checkScrollViewChild(element)
  checkScrollViewContentParent(element)
}

function checkScrollViewChild({ type, parent }: ElementValidationInfo) {
  if (!isScrollView(parent) || type === HOST_SCROLL_VIEW_CONTENT) return
  const androidMessage = `ScrollView only accepts ScrollViewContent. Got <${type}>.`
  throw new Error(
    `${androidMessage}\n\n` +
      `Move <${type}> into the ScrollView's single ScrollViewContent, and add one if it has none.`,
  )
}

/** Android accepts `ScrollViewContent` anywhere, but apps have to work on both platforms. */
function checkScrollViewContentParent({ type, parent }: ElementValidationInfo) {
  if (type !== HOST_SCROLL_VIEW_CONTENT || isScrollView(parent)) return
  const iosMessage = '<ScrollViewContent> must be the direct and only child of <ScrollView>!'
  throw new Error(iosMessage)
}

function isScrollView(parent: ElementValidationInfo['parent']) {
  return parent?.kind === 'element' && parent.type === HOST_SCROLL_VIEW
}
