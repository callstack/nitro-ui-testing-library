import type { ElementValidationInfo } from 'test-renderer'

import { HOST_SCROLL_VIEW, HOST_SCROLL_VIEW_CONTENT } from './host-components'

export function validateElement(element: ElementValidationInfo) {
  checkScrollViewChild(element)
  checkScrollViewContentParent(element)
}

function checkScrollViewChild({ type, parent }: ElementValidationInfo) {
  if (!isScrollView(parent) || type === HOST_SCROLL_VIEW_CONTENT) return
  // External fact: the first sentence is the error of NitroUI's Android `ScrollView`.
  throw new Error(
    `ScrollView only accepts ScrollViewContent. Got <${type}>.\n\n` +
      `Move <${type}> into the ScrollView's single ScrollViewContent, and add one if it has none.`,
  )
}

// External fact: only iOS throws this error, with this exact message. Android accepts `ScrollViewContent` anywhere, but apps
// have to work on both.
function checkScrollViewContentParent({ type, parent }: ElementValidationInfo) {
  if (type !== HOST_SCROLL_VIEW_CONTENT || isScrollView(parent)) return
  throw new Error('<ScrollViewContent> must be the direct and only child of <ScrollView>!')
}

function isScrollView(parent: ElementValidationInfo['parent']) {
  return parent?.kind === 'element' && parent.type === HOST_SCROLL_VIEW
}
